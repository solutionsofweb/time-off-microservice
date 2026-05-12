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
Object.defineProperty(exports, "__esModule", { value: true });
exports.SyncStatusDTO = exports.AuditTrailDTO = exports.BatchSyncResponseDTO = exports.RealTimeSyncResponseDTO = exports.BatchBalanceSyncDTO = exports.BatchBalanceSyncItemDTO = exports.RealTimeBalanceSyncDTO = exports.RejectRequestDTO = exports.ApproveRequestDTO = exports.CreateTimeOffRequestDTO = exports.BalancesResponseDTO = exports.BalanceDTO = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
class BalanceDTO {
}
exports.BalanceDTO = BalanceDTO;
class BalancesResponseDTO {
}
exports.BalancesResponseDTO = BalancesResponseDTO;
class CreateTimeOffRequestDTO {
}
exports.CreateTimeOffRequestDTO = CreateTimeOffRequestDTO;
class ApproveRequestDTO {
}
exports.ApproveRequestDTO = ApproveRequestDTO;
class RejectRequestDTO {
}
exports.RejectRequestDTO = RejectRequestDTO;
class RealTimeBalanceSyncDTO {
}
exports.RealTimeBalanceSyncDTO = RealTimeBalanceSyncDTO;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'EMP001' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], RealTimeBalanceSyncDTO.prototype, "employeeId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'NYC' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], RealTimeBalanceSyncDTO.prototype, "locationId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'vacation' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], RealTimeBalanceSyncDTO.prototype, "balanceType", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 15 }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], RealTimeBalanceSyncDTO.prototype, "amount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        enum: ['anniversary', 'year_start', 'adjustment', 'other'],
        example: 'year_start',
    }),
    (0, class_validator_1.IsIn)(['anniversary', 'year_start', 'adjustment', 'other']),
    __metadata("design:type", String)
], RealTimeBalanceSyncDTO.prototype, "source", void 0);
class BatchBalanceSyncItemDTO {
}
exports.BatchBalanceSyncItemDTO = BatchBalanceSyncItemDTO;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'EMP001' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], BatchBalanceSyncItemDTO.prototype, "employeeId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'NYC' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], BatchBalanceSyncItemDTO.prototype, "locationId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'vacation' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], BatchBalanceSyncItemDTO.prototype, "balanceType", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 15 }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], BatchBalanceSyncItemDTO.prototype, "amount", void 0);
class BatchBalanceSyncDTO {
}
exports.BatchBalanceSyncDTO = BatchBalanceSyncDTO;
__decorate([
    (0, swagger_1.ApiProperty)({ type: () => [BatchBalanceSyncItemDTO] }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => BatchBalanceSyncItemDTO),
    __metadata("design:type", Array)
], BatchBalanceSyncDTO.prototype, "balances", void 0);
class RealTimeSyncResponseDTO {
}
exports.RealTimeSyncResponseDTO = RealTimeSyncResponseDTO;
class BatchSyncResponseDTO {
}
exports.BatchSyncResponseDTO = BatchSyncResponseDTO;
class AuditTrailDTO {
}
exports.AuditTrailDTO = AuditTrailDTO;
class SyncStatusDTO {
}
exports.SyncStatusDTO = SyncStatusDTO;
//# sourceMappingURL=index.js.map