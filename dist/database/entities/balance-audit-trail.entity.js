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
exports.BalanceAuditTrail = void 0;
const typeorm_1 = require("typeorm");
const time_off_balance_entity_1 = require("./time-off-balance.entity");
let BalanceAuditTrail = class BalanceAuditTrail {
};
exports.BalanceAuditTrail = BalanceAuditTrail;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], BalanceAuditTrail.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], BalanceAuditTrail.prototype, "balanceId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => time_off_balance_entity_1.TimeOffBalance, (balance) => balance.auditTrail, {
        onDelete: 'CASCADE',
    }),
    __metadata("design:type", time_off_balance_entity_1.TimeOffBalance)
], BalanceAuditTrail.prototype, "balance", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 50 }),
    __metadata("design:type", String)
], BalanceAuditTrail.prototype, "employeeId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 50 }),
    __metadata("design:type", String)
], BalanceAuditTrail.prototype, "locationId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 10, scale: 2 }),
    __metadata("design:type", Number)
], BalanceAuditTrail.prototype, "previousAmount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 10, scale: 2 }),
    __metadata("design:type", Number)
], BalanceAuditTrail.prototype, "newAmount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 10, scale: 2 }),
    __metadata("design:type", Number)
], BalanceAuditTrail.prototype, "changeAmount", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'varchar',
        length: 50,
    }),
    __metadata("design:type", String)
], BalanceAuditTrail.prototype, "changeReason", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20 }),
    __metadata("design:type", String)
], BalanceAuditTrail.prototype, "sourceSystem", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 50, nullable: true }),
    __metadata("design:type", String)
], BalanceAuditTrail.prototype, "actorId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], BalanceAuditTrail.prototype, "metadata", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", String)
], BalanceAuditTrail.prototype, "relatedRequestId", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], BalanceAuditTrail.prototype, "createdAt", void 0);
exports.BalanceAuditTrail = BalanceAuditTrail = __decorate([
    (0, typeorm_1.Entity)('balance_audit_trails'),
    (0, typeorm_1.Index)(['balanceId', 'createdAt']),
    (0, typeorm_1.Index)(['employeeId', 'createdAt'])
], BalanceAuditTrail);
//# sourceMappingURL=balance-audit-trail.entity.js.map