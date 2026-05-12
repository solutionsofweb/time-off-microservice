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
var BalanceController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.BalanceController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const balance_service_1 = require("./balance.service");
let BalanceController = BalanceController_1 = class BalanceController {
    constructor(balanceService) {
        this.balanceService = balanceService;
        this.logger = new common_1.Logger(BalanceController_1.name);
    }
    async getEmployeeBalances(employeeId) {
        this.logger.debug(`Fetching balances for employee: ${employeeId}`);
        const balances = await this.balanceService.getEmployeeBalances(employeeId);
        return {
            employeeId,
            balances: balances.map((b) => ({
                employeeId: b.employeeId,
                locationId: b.locationId,
                balanceType: b.balanceType,
                amount: Number(b.amount),
                lastSyncedAt: b.lastSyncedAt,
                lastSyncSource: b.lastSyncSource,
            })),
            meta: {
                fetchedAt: new Date(),
                source: 'HCM',
            },
        };
    }
    async getLocationBalances(employeeId, locationId) {
        this.logger.debug(`Fetching balances for ${employeeId} at ${locationId}`);
        const balances = await this.balanceService.getEmployeeBalances(employeeId);
        const locationBalances = balances.filter((b) => b.locationId === locationId);
        return {
            employeeId,
            balances: locationBalances.map((b) => ({
                employeeId: b.employeeId,
                locationId: b.locationId,
                balanceType: b.balanceType,
                amount: Number(b.amount),
                lastSyncedAt: b.lastSyncedAt,
                lastSyncSource: b.lastSyncSource,
            })),
            meta: {
                fetchedAt: new Date(),
                source: 'HCM',
            },
        };
    }
};
exports.BalanceController = BalanceController;
__decorate([
    (0, common_1.Get)(':employeeId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all balances for an employee' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Balances retrieved' }),
    __param(0, (0, common_1.Param)('employeeId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], BalanceController.prototype, "getEmployeeBalances", null);
__decorate([
    (0, common_1.Get)(':employeeId/:locationId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get balances for employee at specific location' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Balances retrieved' }),
    __param(0, (0, common_1.Param)('employeeId')),
    __param(1, (0, common_1.Param)('locationId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], BalanceController.prototype, "getLocationBalances", null);
exports.BalanceController = BalanceController = BalanceController_1 = __decorate([
    (0, common_1.Controller)('api/v1/balances'),
    (0, swagger_1.ApiTags)('balances'),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [balance_service_1.BalanceService])
], BalanceController);
//# sourceMappingURL=balance.controller.js.map