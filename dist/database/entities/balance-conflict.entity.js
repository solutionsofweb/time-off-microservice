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
exports.BalanceConflict = void 0;
const typeorm_1 = require("typeorm");
const time_off_balance_entity_1 = require("./time-off-balance.entity");
let BalanceConflict = class BalanceConflict {
};
exports.BalanceConflict = BalanceConflict;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], BalanceConflict.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], BalanceConflict.prototype, "balanceId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => time_off_balance_entity_1.TimeOffBalance, (balance) => balance.conflicts, {
        onDelete: 'CASCADE',
    }),
    __metadata("design:type", time_off_balance_entity_1.TimeOffBalance)
], BalanceConflict.prototype, "balance", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 50 }),
    __metadata("design:type", String)
], BalanceConflict.prototype, "employeeId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 50 }),
    __metadata("design:type", String)
], BalanceConflict.prototype, "locationId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 10, scale: 2 }),
    __metadata("design:type", Number)
], BalanceConflict.prototype, "localAmount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 10, scale: 2 }),
    __metadata("design:type", Number)
], BalanceConflict.prototype, "hcmAmount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 50 }),
    __metadata("design:type", String)
], BalanceConflict.prototype, "balanceType", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'varchar',
        length: 20,
        default: 'pending_review',
    }),
    __metadata("design:type", String)
], BalanceConflict.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], BalanceConflict.prototype, "resolutionNotes", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'varchar',
        length: 20,
        nullable: true,
    }),
    __metadata("design:type", Object)
], BalanceConflict.prototype, "resolutionMethod", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 50, nullable: true }),
    __metadata("design:type", String)
], BalanceConflict.prototype, "resolvedBy", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], BalanceConflict.prototype, "conflictDetectedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'datetime', nullable: true }),
    __metadata("design:type", Date)
], BalanceConflict.prototype, "resolvedAt", void 0);
exports.BalanceConflict = BalanceConflict = __decorate([
    (0, typeorm_1.Entity)('balance_conflicts'),
    (0, typeorm_1.Index)(['balanceId', 'status']),
    (0, typeorm_1.Index)(['conflictDetectedAt'])
], BalanceConflict);
//# sourceMappingURL=balance-conflict.entity.js.map