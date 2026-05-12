import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { BalanceAuditTrail, TimeOffRequest, TimeOffBalance } from '@database/entities';
import { CreateTimeOffRequestDTO, ApproveRequestDTO } from '@shared/dtos';
import { REQUEST_STATUS, CHANGE_REASONS, SOURCE_SYSTEMS } from '@shared/constants';
import { HcmIntegrationService } from '@modules/hcm/hcm-integration.service';

@Injectable()
export class RequestService {
  private readonly logger = new Logger(RequestService.name);

  constructor(
    @InjectRepository(TimeOffRequest)
    private requestRepository: Repository<TimeOffRequest>,
    @InjectRepository(TimeOffBalance)
    private balanceRepository: Repository<TimeOffBalance>,
    private dataSource: DataSource,
    private readonly hcmIntegrationService: HcmIntegrationService,
  ) {}

  /**
   * Create a new time-off request
   */
  async createRequest(dto: CreateTimeOffRequestDTO): Promise<TimeOffRequest> {
    // Validate dates
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);

    if (startDate > endDate) {
      throw new Error('Start date must be before or equal to end date');
    }

    const daysRequested = this.calculateBusinessDays(startDate, endDate);

    const request = this.requestRepository.create({
      ...dto,
      status: REQUEST_STATUS.DRAFT,
      daysRequested,
    });

    return this.requestRepository.save(request);
  }

  /**
   * Submit request for approval (validates balance)
   */
  async submitRequest(requestId: string): Promise<TimeOffRequest> {
    const request = await this.requestRepository.findOne({
      where: { id: requestId },
    });

    if (!request) {
      throw new Error(`Request not found: ${requestId}`);
    }

    if (request.status !== REQUEST_STATUS.DRAFT) {
      throw new Error(`Cannot submit request with status: ${request.status}`);
    }

    // Validate balance
    const balance = await this.balanceRepository.findOne({
      where: {
        employeeId: request.employeeId,
        locationId: request.locationId,
        balanceType: request.balanceType,
      },
    });

    if (!balance) {
      throw new Error(
        `No balance found for ${request.employeeId}/${request.locationId}/${request.balanceType}`,
      );
    }

    if (balance.amount < request.daysRequested!) {
      throw new Error(
        `Insufficient balance. Available: ${balance.amount}, Requested: ${request.daysRequested}`,
      );
    }

    await this.hcmIntegrationService.validateBalanceForRequest(
      request.employeeId,
      request.locationId,
      request.balanceType,
      Number(request.daysRequested),
    );

    request.status = REQUEST_STATUS.PENDING_APPROVAL;
    return this.requestRepository.save(request);
  }

  /**
   * Approve a time-off request
   */
  async approveRequest(requestId: string, dto: ApproveRequestDTO): Promise<TimeOffRequest> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    let hcmDeduction:
      | {
          employeeId: string;
          locationId: string;
          balanceType: string;
          previousAmount: number;
          newAmount: number;
        }
      | undefined;

    try {
      const request = await queryRunner.manager.findOne(TimeOffRequest, {
        where: { id: requestId },
      });

      if (!request) {
        throw new Error(`Request not found: ${requestId}`);
      }

      if (request.status !== REQUEST_STATUS.PENDING_APPROVAL) {
        throw new Error(`Cannot approve request with status: ${request.status}`);
      }

      // Verify balance one more time (for concurrency safety)
      const balance = await queryRunner.manager.findOne(TimeOffBalance, {
        where: {
          employeeId: request.employeeId,
          locationId: request.locationId,
          balanceType: request.balanceType,
        },
      });

      if (!balance || balance.amount < request.daysRequested!) {
        throw new Error('Insufficient balance at approval time');
      }

      const hcmResult = await this.hcmIntegrationService.confirmRequestDeduction(
        request.employeeId,
        request.locationId,
        request.balanceType,
        Number(request.daysRequested),
      );

      hcmDeduction = {
        employeeId: request.employeeId,
        locationId: request.locationId,
        balanceType: request.balanceType,
        previousAmount: hcmResult.previousAmount,
        newAmount: hcmResult.newAmount,
      };

      // Deduct balance
      const previousAmount = Number(balance.amount);
      balance.amount -= request.daysRequested!;
      balance.version += 1;
      balance.lastSyncedAt = new Date();
      balance.lastSyncSource = 'LOCAL';
      await queryRunner.manager.save(balance);

      const auditEntry = queryRunner.manager.create(BalanceAuditTrail, {
        balanceId: balance.id,
        employeeId: request.employeeId,
        locationId: request.locationId,
        previousAmount,
        newAmount: Number(balance.amount),
        changeAmount: Number(request.daysRequested),
        changeReason: CHANGE_REASONS.REQUEST_APPROVAL as BalanceAuditTrail['changeReason'],
        sourceSystem: SOURCE_SYSTEMS.EXAMPLE_HR,
        actorId: dto.managerId,
        relatedRequestId: request.id,
        metadata: JSON.stringify({
          timestamp: new Date().toISOString(),
          hcmPreviousAmount: hcmResult.previousAmount,
          hcmNewAmount: hcmResult.newAmount,
          notes: dto.notes || '',
        }),
      });

      await queryRunner.manager.save(auditEntry);

      // Update request
      request.status = REQUEST_STATUS.APPROVED;
      request.approvedBy = dto.managerId;
      request.approvalNotes = dto.notes || '';
      request.isHcmApproved = true;
      request.hcmRequestId = `${request.employeeId}:${request.locationId}:${request.balanceType}:${Date.now()}`;

      const savedRequest = await queryRunner.manager.save(request);
      await queryRunner.commitTransaction();

      this.logger.debug(`Request approved: ${requestId}`);
      return savedRequest;
    } catch (error: unknown) {
      await queryRunner.rollbackTransaction();

      if (hcmDeduction) {
        try {
          await this.hcmIntegrationService.restoreHcmBalance(
            hcmDeduction.employeeId,
            hcmDeduction.locationId,
            hcmDeduction.balanceType,
            hcmDeduction.previousAmount,
          );
        } catch (restoreError: unknown) {
          const restoreMessage =
            restoreError instanceof Error ? restoreError.message : 'Unknown error';
          this.logger.error(`Failed to restore HCM balance after approval rollback: ${restoreMessage}`);
        }
      }

      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to approve request: ${errorMsg}`);
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Reject a time-off request
   */
  async rejectRequest(
    requestId: string,
    managerId: string,
    reason: string,
  ): Promise<TimeOffRequest> {
    const request = await this.requestRepository.findOne({
      where: { id: requestId },
    });

    if (!request) {
      throw new Error(`Request not found: ${requestId}`);
    }

    if (![REQUEST_STATUS.DRAFT, REQUEST_STATUS.PENDING_APPROVAL].includes(request.status as any)) {
      throw new Error(`Cannot reject request with status: ${request.status}`);
    }

    request.status = REQUEST_STATUS.REJECTED;
    request.approvedBy = managerId;
    request.rejectionReason = reason;

    return this.requestRepository.save(request);
  }

  /**
   * Get requests by employee
   */
  async getRequestsByEmployee(
    employeeId: string,
    status?: string,
    skip = 0,
    take = 20,
  ): Promise<{ data: TimeOffRequest[]; total: number }> {
    const query = this.requestRepository
      .createQueryBuilder('req')
      .where('req.employeeId = :employeeId', {
        employeeId,
      });

    if (status) {
      query.andWhere('req.status = :status', { status });
    }

    const [data, total] = await query
      .orderBy('req.createdAt', 'DESC')
      .skip(skip)
      .take(take)
      .getManyAndCount();

    return { data, total };
  }

  /**
   * Get pending requests for manager
   */
  async getPendingRequestsForManager(
    managerId: string,
    skip = 0,
    take = 20,
  ): Promise<{ data: TimeOffRequest[]; total: number }> {
    // This is simplified - in production, would need manager-employee relationship
    const query = this.requestRepository.createQueryBuilder('req').where('req.status = :status', {
      status: REQUEST_STATUS.PENDING_APPROVAL,
    });

    const [data, total] = await query
      .orderBy('req.createdAt', 'ASC')
      .skip(skip)
      .take(take)
      .getManyAndCount();

    return { data, total };
  }

  /**
   * Calculate business days between two dates
   */
  private calculateBusinessDays(startDate: Date, endDate: Date): number {
    let count = 0;
    const current = new Date(startDate);

    while (current <= endDate) {
      const dayOfWeek = current.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        // Not Saturday or Sunday
        count++;
      }
      current.setDate(current.getDate() + 1);
    }

    return count;
  }
}
