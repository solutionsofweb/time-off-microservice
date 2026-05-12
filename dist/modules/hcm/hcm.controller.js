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
var HcmController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.HcmController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const hcm_integration_service_1 = require("./hcm-integration.service");
const dtos_1 = require("../../shared/dtos");
let HcmController = HcmController_1 = class HcmController {
    constructor(hcmIntegrationService) {
        this.hcmIntegrationService = hcmIntegrationService;
        this.logger = new common_1.Logger(HcmController_1.name);
    }
    async syncRealTimeBalance(dto) {
        this.logger.debug(`Real-time sync request for ${dto.employeeId}`);
        try {
            const result = await this.hcmIntegrationService.syncRealTimeBalance(dto.employeeId, dto.locationId, dto.balanceType, dto.amount, dto.source);
            return {
                success: true,
                balanceId: result.balanceId,
                newBalance: result.newBalance,
                message: 'Balance synced successfully',
            };
        }
        catch (error) {
            const errorMsg = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Real-time sync failed: ${errorMsg}`);
            throw error;
        }
    }
    async syncBatchBalances(dto) {
        this.logger.debug(`Batch sync request for ${dto.balances.length} balances`);
        try {
            const result = await this.hcmIntegrationService.syncBatchBalances(dto.balances);
            return {
                processed: result.processed,
                failed: result.failed,
                errors: result.errors,
            };
        }
        catch (error) {
            const errorMsg = error instanceof Error ? error.message : 'Unknown error';
            this.logger.error(`Batch sync failed: ${errorMsg}`);
            throw error;
        }
    }
    async getSyncStatus() {
        this.logger.debug('Fetching sync status');
        return this.hcmIntegrationService.getSyncStatus();
    }
};
exports.HcmController = HcmController;
__decorate([
    (0, common_1.Post)('sync/real-time'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Real-time balance sync from HCM' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Balance synced' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dtos_1.RealTimeBalanceSyncDTO]),
    __metadata("design:returntype", Promise)
], HcmController.prototype, "syncRealTimeBalance", null);
__decorate([
    (0, common_1.Post)('sync/batch'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Batch balance sync from HCM' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Batch sync completed' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dtos_1.BatchBalanceSyncDTO]),
    __metadata("design:returntype", Promise)
], HcmController.prototype, "syncBatchBalances", null);
__decorate([
    (0, common_1.Get)('sync/status'),
    (0, swagger_1.ApiOperation)({ summary: 'Get HCM sync status' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Sync status' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HcmController.prototype, "getSyncStatus", null);
exports.HcmController = HcmController = HcmController_1 = __decorate([
    (0, common_1.Controller)('api/v1/hcm'),
    (0, swagger_1.ApiTags)('hcm'),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [hcm_integration_service_1.HcmIntegrationService])
], HcmController);
//# sourceMappingURL=hcm.controller.js.map