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
var BalanceService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.BalanceService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const constants_1 = require("../../shared/constants");
let BalanceService = BalanceService_1 = class BalanceService {
    constructor(balanceRepository, auditTrailRepository, dataSource) {
        this.balanceRepository = balanceRepository;
        this.auditTrailRepository = auditTrailRepository;
        this.dataSource = dataSource;
        this.logger = new common_1.Logger(BalanceService_1.name);
    }
    /**
     * Get balance for a specific employee, location, and balance type
     */
    async getBalance(employeeId, locationId, balanceType) {
        return this.balanceRepository.findOne({
            where: { employeeId, locationId, balanceType },
        });
    }
    /**
     * Get all balances for an employee
     */
    async getEmployeeBalances(employeeId) {
        return this.balanceRepository.find({
            where: { employeeId },
            order: { locationId: 'ASC', balanceType: 'ASC' },
        });
    }
    /**
     * Get all balances for a location
     */
    async getLocationBalances(locationId) {
        return this.balanceRepository.find({
            where: { locationId },
        });
    }
    /**
     * Create or update balance with audit trail
     */
    async upsertBalance(employeeId, locationId, balanceType, amount, source = 'ExampleHR', reason = constants_1.CHANGE_REASONS.HCM_SYNC, actorId) {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {
            let balance = await queryRunner.manager.findOne(entities_1.TimeOffBalance, {
                where: { employeeId, locationId, balanceType },
            });
            const previousAmount = balance?.amount || 0;
            const changeAmount = previousAmount - amount;
            if (!balance) {
                balance = queryRunner.manager.create(entities_1.TimeOffBalance, {
                    employeeId,
                    locationId,
                    balanceType,
                    amount,
                    lastSyncedAt: new Date(),
                    lastSyncSource: source === 'HCM' ? 'HCM' : 'LOCAL',
                    version: 0,
                });
            }
            else {
                balance.amount = amount;
                balance.lastSyncedAt = new Date();
                balance.lastSyncSource = source === 'HCM' ? 'HCM' : 'LOCAL';
                balance.version += 1;
            }
            balance = await queryRunner.manager.save(balance);
            // Create audit trail entry
            const auditEntry = queryRunner.manager.create(entities_1.BalanceAuditTrail, {
                balanceId: balance.id,
                employeeId,
                locationId,
                previousAmount,
                newAmount: amount,
                changeAmount,
                changeReason: reason,
                sourceSystem: source,
                actorId,
                metadata: JSON.stringify({
                    timestamp: new Date().toISOString(),
                    comment: `Balance updated via ${source}`,
                }),
            });
            await queryRunner.manager.save(auditEntry);
            await queryRunner.commitTransaction();
            this.logger.debug(`Balance upserted for ${employeeId}/${locationId}/${balanceType}: ${amount}`);
            return balance;
        }
        catch (error) {
            await queryRunner.rollbackTransaction();
            const err = error;
            this.logger.error(`Failed to upsert balance: ${err.message}`, err.stack);
            throw error;
        }
        finally {
            await queryRunner.release();
        }
    }
    /**
     * Deduct balance from an employee (used when request is approved)
     */
    async deductBalance(employeeId, locationId, balanceType, amount, reason = constants_1.CHANGE_REASONS.REQUEST_APPROVAL, actorId, requestId) {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {
            const balance = await queryRunner.manager.findOne(entities_1.TimeOffBalance, {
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
            const auditEntry = queryRunner.manager.create(entities_1.BalanceAuditTrail, {
                balanceId: balance.id,
                employeeId,
                locationId,
                previousAmount,
                newAmount: balance.amount,
                changeAmount: amount,
                changeReason: reason,
                sourceSystem: constants_1.SOURCE_SYSTEMS.EXAMPLE_HR,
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
        }
        catch (error) {
            await queryRunner.rollbackTransaction();
            const err = error;
            this.logger.error(`Failed to deduct balance: ${err.message}`, err.stack);
            throw error;
        }
        finally {
            await queryRunner.release();
        }
    }
    /**
     * Restore balance (e.g., when request is rejected)
     */
    async restoreBalance(employeeId, locationId, balanceType, amount, reason = constants_1.CHANGE_REASONS.REQUEST_REJECTION, actorId, requestId) {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {
            const balance = await queryRunner.manager.findOne(entities_1.TimeOffBalance, {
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
            const auditEntry = queryRunner.manager.create(entities_1.BalanceAuditTrail, {
                balanceId: balance.id,
                employeeId,
                locationId,
                previousAmount,
                newAmount: balance.amount,
                changeAmount: -amount,
                changeReason: reason,
                sourceSystem: constants_1.SOURCE_SYSTEMS.EXAMPLE_HR,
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
        }
        catch (error) {
            await queryRunner.rollbackTransaction();
            const err = error;
            this.logger.error(`Failed to restore balance: ${err.message}`, err.stack);
            throw error;
        }
        finally {
            await queryRunner.release();
        }
    }
    /**
     * Get audit trail for a balance
     */
    async getAuditTrail(employeeId, locationId, startDate, endDate) {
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
};
exports.BalanceService = BalanceService;
exports.BalanceService = BalanceService = BalanceService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.TimeOffBalance)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.BalanceAuditTrail)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource])
], BalanceService);
//# sourceMappingURL=balance.service.js.map