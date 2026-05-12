import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { TimeOffBalance, BalanceAuditTrail } from '@database/entities';
import { BALANCE_TYPES, SOURCE_SYSTEMS, CHANGE_REASONS } from '@shared/constants';

@Injectable()
export class BalanceService {
  private readonly logger = new Logger(BalanceService.name);

  constructor(
    @InjectRepository(TimeOffBalance)
    private balanceRepository: Repository<TimeOffBalance>,
    @InjectRepository(BalanceAuditTrail)
    private auditTrailRepository: Repository<BalanceAuditTrail>,
    private dataSource: DataSource,
  ) {}

  /**
   * Get balance for a specific employee, location, and balance type
   */
  async getBalance(
    employeeId: string,
    locationId: string,
    balanceType: string,
  ): Promise<TimeOffBalance | null> {
    return this.balanceRepository.findOne({
      where: { employeeId, locationId, balanceType },
    });
  }

  /**
   * Get all balances for an employee
   */
  async getEmployeeBalances(employeeId: string): Promise<TimeOffBalance[]> {
    return this.balanceRepository.find({
      where: { employeeId },
      order: { locationId: 'ASC', balanceType: 'ASC' },
    });
  }

  /**
   * Get all balances for a location
   */
  async getLocationBalances(locationId: string): Promise<TimeOffBalance[]> {
    return this.balanceRepository.find({
      where: { locationId },
    });
  }

  /**
   * Create or update balance with audit trail
   */
  async upsertBalance(
    employeeId: string,
    locationId: string,
    balanceType: string,
    amount: number,
    source: 'ExampleHR' | 'HCM' = 'ExampleHR',
    reason: string = CHANGE_REASONS.HCM_SYNC,
    actorId?: string,
  ): Promise<TimeOffBalance> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      let balance = await queryRunner.manager.findOne(TimeOffBalance, {
        where: { employeeId, locationId, balanceType },
      });

      const previousAmount = balance?.amount || 0;
      const changeAmount = previousAmount - amount;

      if (!balance) {
        balance = queryRunner.manager.create(TimeOffBalance, {
          employeeId,
          locationId,
          balanceType,
          amount,
          lastSyncedAt: new Date(),
          lastSyncSource: source === 'HCM' ? 'HCM' : 'LOCAL',
          version: 0,
        });
      } else {
        balance.amount = amount;
        balance.lastSyncedAt = new Date();
        balance.lastSyncSource = source === 'HCM' ? 'HCM' : 'LOCAL';
        balance.version += 1;
      }

      balance = await queryRunner.manager.save(balance);

      // Create audit trail entry
      const auditEntry = queryRunner.manager.create(BalanceAuditTrail, {
        balanceId: balance.id,
        employeeId,
        locationId,
        previousAmount,
        newAmount: amount,
        changeAmount,
        changeReason: reason as BalanceAuditTrail['changeReason'],
        sourceSystem: source,
        actorId,
        metadata: JSON.stringify({
          timestamp: new Date().toISOString(),
          comment: `Balance updated via ${source}`,
        }),
      });

      await queryRunner.manager.save(auditEntry);
      await queryRunner.commitTransaction();

      this.logger.debug(
        `Balance upserted for ${employeeId}/${locationId}/${balanceType}: ${amount}`,
      );
      return balance;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      const err = error as Error;
      this.logger.error(`Failed to upsert balance: ${err.message}`, err.stack);
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Deduct balance from an employee (used when request is approved)
   */
  async deductBalance(
    employeeId: string,
    locationId: string,
    balanceType: string,
    amount: number,
    reason: string = CHANGE_REASONS.REQUEST_APPROVAL,
    actorId?: string,
    requestId?: string,
  ): Promise<TimeOffBalance> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const balance = await queryRunner.manager.findOne(TimeOffBalance, {
        where: { employeeId, locationId, balanceType },
      });

      if (!balance) {
        throw new Error(`Balance not found for ${employeeId}/${locationId}/${balanceType}`);
      }

      if (balance.amount < amount) {
        throw new Error(`Insufficient balance. Available: ${balance.amount}, Requested: ${amount}`);
      }

      const previousAmount = balance.amount;
      balance.amount -= amount;
      balance.version += 1;

      const updatedBalance = await queryRunner.manager.save(balance);

      // Create audit trail
      const auditEntry = queryRunner.manager.create(BalanceAuditTrail, {
        balanceId: balance.id,
        employeeId,
        locationId,
        previousAmount,
        newAmount: balance.amount,
        changeAmount: amount,
        changeReason: reason as BalanceAuditTrail['changeReason'],
        sourceSystem: SOURCE_SYSTEMS.EXAMPLE_HR,
        actorId,
        relatedRequestId: requestId,
        metadata: JSON.stringify({
          timestamp: new Date().toISOString(),
          deductionType: reason,
          requestId,
        }),
      });

      await queryRunner.manager.save(auditEntry);
      await queryRunner.commitTransaction();

      this.logger.debug(`Balance deducted for ${employeeId}: ${amount} days (${balanceType})`);
      return updatedBalance;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      const err = error as Error;
      this.logger.error(`Failed to deduct balance: ${err.message}`, err.stack);
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Restore balance (e.g., when request is rejected)
   */
  async restoreBalance(
    employeeId: string,
    locationId: string,
    balanceType: string,
    amount: number,
    reason: string = CHANGE_REASONS.REQUEST_REJECTION,
    actorId?: string,
    requestId?: string,
  ): Promise<TimeOffBalance> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const balance = await queryRunner.manager.findOne(TimeOffBalance, {
        where: { employeeId, locationId, balanceType },
      });

      if (!balance) {
        throw new Error(`Balance not found for ${employeeId}/${locationId}/${balanceType}`);
      }

      const previousAmount = balance.amount;
      balance.amount += amount;
      balance.version += 1;

      const updatedBalance = await queryRunner.manager.save(balance);

      // Create audit trail
      const auditEntry = queryRunner.manager.create(BalanceAuditTrail, {
        balanceId: balance.id,
        employeeId,
        locationId,
        previousAmount,
        newAmount: balance.amount,
        changeAmount: -amount,
        changeReason: reason as BalanceAuditTrail['changeReason'],
        sourceSystem: SOURCE_SYSTEMS.EXAMPLE_HR,
        actorId,
        relatedRequestId: requestId,
        metadata: JSON.stringify({
          timestamp: new Date().toISOString(),
          restorationReason: reason,
          requestId,
        }),
      });

      await queryRunner.manager.save(auditEntry);
      await queryRunner.commitTransaction();

      this.logger.debug(`Balance restored for ${employeeId}: ${amount} days (${balanceType})`);
      return updatedBalance;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      const err = error as Error;
      this.logger.error(`Failed to restore balance: ${err.message}`, err.stack);
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Get audit trail for a balance
   */
  async getAuditTrail(
    employeeId: string,
    locationId?: string,
    startDate?: Date,
    endDate?: Date,
  ): Promise<BalanceAuditTrail[]> {
    const query = this.auditTrailRepository
      .createQueryBuilder('audit')
      .where('audit.employeeId = :employeeId', { employeeId });

    if (locationId) {
      query.andWhere('audit.locationId = :locationId', { locationId });
    }

    if (startDate) {
      query.andWhere('audit.createdAt >= :startDate', { startDate });
    }

    if (endDate) {
      query.andWhere('audit.createdAt <= :endDate', { endDate });
    }

    return query.orderBy('audit.createdAt', 'DESC').getMany();
  }
}
