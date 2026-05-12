"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var RequestService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequestService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const constants_1 = require("../../shared/constants");
const hcm_integration_service_1 = require("../hcm/hcm-integration.service");
let RequestService = RequestService_1 = class RequestService {
    constructor(requestRepository, balanceRepository, dataSource, hcmIntegrationService) {
        this.requestRepository = requestRepository;
        this.balanceRepository = balanceRepository;
        this.dataSource = dataSource;
        this.hcmIntegrationService = hcmIntegrationService;
        this.logger = new common_1.Logger(RequestService_1.name);
    }
    /**
     * Create a new time-off request
     */
    async createRequest(dto) {
        // Validate dates
        const startDate = new Date(dto.startDate);
        const endDate = new Date(dto.endDate);
        if (startDate > endDate) {
            throw new Error('Start date must be before or equal to end date');
        }
        const daysRequested = this.calculateBusinessDays(startDate, endDate);
        const request = this.requestRepository.create({
            ...dto,
            status: constants_1.REQUEST_STATUS.DRAFT,
            daysRequested,
        });
        return this.requestRepository.save(request);
    }
    /**
     * Submit request for approval (validates balance)
     */
    async submitRequest(requestId) {
        const request = await this.requestRepository.findOne({
            where: { id: requestId },
        });
        if (!request) {
            throw new Error(`Request not found: ${requestId}`);
        }
        if (request.status !== constants_1.REQUEST_STATUS.DRAFT) {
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
            throw new Error(`No balance found for ${request.employeeId}/${request.locationId}/${request.balanceType}`);
        }
        if (balance.amount < request.daysRequested) {
            throw new Error(`Insufficient balance. Available: ${balance.amount}, Requested: ${request.daysRequested}`);
        }
        await this.hcmIntegrationService.validateBalanceForRequest(request.employeeId, request.locationId, request.balanceType, Number(request.daysRequested));
        request.status = constants_1.REQUEST_STATUS.PENDING_APPROVAL;
        return this.requestRepository.save(request);
    }
    /**
     * Approve a time-off request
     */
    async approveRequest(requestId, dto) {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        let hcmDeduction;
        try {
            const request = await queryRunner.manager.findOne(entities_1.TimeOffRequest, {
                where: { id: requestId },
            });
            if (!request) {
                throw new Error(`Request not found: ${requestId}`);
            }
            if (request.status !== constants_1.REQUEST_STATUS.PENDING_APPROVAL) {
                throw new Error(`Cannot approve request with status: ${request.status}`);
            }
            // Verify balance one more time (for concurrency safety)
            const balance = await queryRunner.manager.findOne(entities_1.TimeOffBalance, {
                where: {
                    employeeId: request.employeeId,
                    locationId: request.locationId,
                    balanceType: request.balanceType,
                },
            });
            if (!balance || balance.amount < request.daysRequested) {
                throw new Error('Insufficient balance at approval time');
            }
            const hcmResult = await this.hcmIntegrationService.confirmRequestDeduction(request.employeeId, request.locationId, request.balanceType, Number(request.daysRequested));
            hcmDeduction = {
                employeeId: request.employeeId,
                locationId: request.locationId,
                balanceType: request.balanceType,
                previousAmount: hcmResult.previousAmount,
                newAmount: hcmResult.newAmount,
            };
            // Deduct balance
            const previousAmount = Number(balance.amount);
            balance.amount -= request.daysRequested;
            balance.version += 1;
            balance.lastSyncedAt = new Date();
            balance.lastSyncSource = 'LOCAL';
            await queryRunner.manager.save(balance);
            const auditEntry = queryRunner.manager.create(entities_1.BalanceAuditTrail, {
                balanceId: balance.id,
                employeeId: request.employeeId,
                locationId: request.locationId,
                previousAmount,
                newAmount: Number(balance.amount),
                changeAmount: Number(request.daysRequested),
                changeReason: constants_1.CHANGE_REASONS.REQUEST_APPROVAL,
                sourceSystem: constants_1.SOURCE_SYSTEMS.EXAMPLE_HR,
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
            request.status = constants_1.REQUEST_STATUS.APPROVED;
            request.approvedBy = dto.managerId;
            request.approvalNotes = dto.notes || '';
            request.isHcmApproved = true;
            request.hcmRequestId = `${request.employeeId}:${request.locationId}:${request.balanceType}:${Date.now()}`;
            const savedRequest = await queryRunner.manager.save(request);
            await queryRunner.commitTransaction();
            this.logger.debug(`Request approved: ${requestId}`);
            return savedRequest;
        }
        catch (error) {
            await queryRunner.rollbackTransaction();
            if (hcmDeduction) {
                try {
                    await this.hcmIntegrationService.restoreHcmBalance(hcmDeduction.employeeId, hcmDeduction.locationId, hcmDeduction.balanceType, hcmDeduction.previousAmount);
                }
                catch (restoreError) {
                    const restoreMessage = restoreError instanceof Error ? restoreError.message : 'Unknown error';
                    this.logger.error(`Failed to restore HCM balance after approval rollback: ${restoreMessage}`);
                }
            }
            const errorMsg = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Failed to approve request: ${errorMsg}`);
            throw error;
        }
        finally {
            await queryRunner.release();
        }
    }
    /**
     * Reject a time-off request
     */
    async rejectRequest(requestId, managerId, reason) {
        const request = await this.requestRepository.findOne({
            where: { id: requestId },
        });
        if (!request) {
            throw new Error(`Request not found: ${requestId}`);
        }
        if (![constants_1.REQUEST_STATUS.DRAFT, constants_1.REQUEST_STATUS.PENDING_APPROVAL].includes(request.status)) {
            throw new Error(`Cannot reject request with status: ${request.status}`);
        }
        request.status = constants_1.REQUEST_STATUS.REJECTED;
        request.approvedBy = managerId;
        request.rejectionReason = reason;
        return this.requestRepository.save(request);
    }
    /**
     * Get requests by employee
     */
    async getRequestsByEmployee(employeeId, status, skip = 0, take = 20) {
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
    async getPendingRequestsForManager(managerId, skip = 0, take = 20) {
        // This is simplified - in production, would need manager-employee relationship
        const query = this.requestRepository.createQueryBuilder('req').where('req.status = :status', {
            status: constants_1.REQUEST_STATUS.PENDING_APPROVAL,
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
    calculateBusinessDays(startDate, endDate) {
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
};
exports.RequestService = RequestService;
exports.RequestService = RequestService = RequestService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.TimeOffRequest)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.TimeOffBalance)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource,
        hcm_integration_service_1.HcmIntegrationService])
], RequestService);
//# sourceMappingURL=request.service.js.map