import { BalanceAuditTrail } from './balance-audit-trail.entity';
import { BalanceConflict } from './balance-conflict.entity';
export declare class TimeOffBalance {
    id: string;
    employeeId: string;
    locationId: string;
    balanceType: string;
    amount: number;
    lastSyncedAt: Date;
    lastSyncSource: 'HCM' | 'LOCAL';
    version: number;
    createdAt: Date;
    updatedAt: Date;
    auditTrail: BalanceAuditTrail[];
    conflicts: BalanceConflict[];
}
//# sourceMappingURL=time-off-balance.entity.d.ts.map