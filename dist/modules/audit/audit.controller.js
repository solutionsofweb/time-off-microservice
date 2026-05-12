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
var AuditController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditController = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const swagger_1 = require("@nestjs/swagger");
const entities_1 = require("../../database/entities");
let AuditController = AuditController_1 = class AuditController {
    constructor(auditTrailRepository, syncLogRepository) {
        this.auditTrailRepository = auditTrailRepository;
        this.syncLogRepository = syncLogRepository;
        this.logger = new common_1.Logger(AuditController_1.name);
    }
    async getBalanceHistory(balanceId) {
        this.logger.debug(`Fetching audit history for balance: ${balanceId}`);
        const history = await this.auditTrailRepository.find({
            where: { balanceId },
            order: { createdAt: 'DESC' },
        });
        return {
            history: history.map((entry) => ({
                id: entry.id,
                balanceId: entry.balanceId,
                timestamp: entry.createdAt,
                previousAmount: Number(entry.previousAmount),
                newAmount: Number(entry.newAmount),
                changeAmount: Number(entry.changeAmount),
                changeReason: entry.changeReason,
                sourceSystem: entry.sourceSystem,
                actor: entry.actorId,
                metadata: entry.metadata,
                relatedRequestId: entry.relatedRequestId,
            })),
        };
    }
    async getSyncLogs(skip = '0', take = '20') {
        const normalizedSkip = Number(skip);
        const normalizedTake = Number(take);
        this.logger.debug(`Fetching sync logs with skip=${normalizedSkip} and take=${normalizedTake}`);
        const [logs, total] = await this.syncLogRepository.findAndCount({
            order: { startedAt: 'DESC' },
            skip: normalizedSkip,
            take: normalizedTake,
        });
        return {
            logs: logs.map((log) => ({
                id: log.id,
                syncType: log.syncType,
                employeeId: log.employeeId,
                status: log.status,
                errorMessage: log.errorMessage,
                recordsProcessed: log.recordsProcessed,
                recordsFailed: log.recordsFailed,
                failedRecords: log.failedRecords,
                durationMs: log.durationMs,
                startedAt: log.startedAt,
                completedAt: log.completedAt,
                metadata: log.metadata,
            })),
            pagination: {
                skip: normalizedSkip,
                take: normalizedTake,
                total,
            },
        };
    }
};
exports.AuditController = AuditController;
__decorate([
    (0, common_1.Get)('balance-history/:balanceId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get audit history for a balance' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Balance audit history retrieved' }),
    __param(0, (0, common_1.Param)('balanceId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AuditController.prototype, "getBalanceHistory", null);
__decorate([
    (0, common_1.Get)('sync-logs'),
    (0, swagger_1.ApiOperation)({ summary: 'Get HCM sync logs' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Sync logs retrieved' }),
    __param(0, (0, common_1.Query)('skip')),
    __param(1, (0, common_1.Query)('take')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuditController.prototype, "getSyncLogs", null);
exports.AuditController = AuditController = AuditController_1 = __decorate([
    (0, common_1.Controller)('api/v1/audit'),
    (0, swagger_1.ApiTags)('audit'),
    (0, swagger_1.ApiBearerAuth)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.BalanceAuditTrail)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.SyncLog)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], AuditController);
//# sourceMappingURL=audit.controller.js.map