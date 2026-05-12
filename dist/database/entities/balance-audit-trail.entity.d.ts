import { TimeOffBalance } from './time-off-balance.entity';
export declare class BalanceAuditTrail {
    id: string;
    balanceId: string;
    balance: TimeOffBalance;
    employeeId: string;
    locationId: string;
    previousAmount: number;
    newAmount: number;
    changeAmount: number;
    changeReason: 'request_approval' | 'request_rejection' | 'hcm_sync' | 'manual_adjustment' | 'conflict_resolution';
    sourceSystem: 'ExampleHR' | 'HCM';
    actorId: string;
    metadata: string;
    relatedRequestId: string;
    createdAt: Date;
}
//# sourceMappingURL=balance-audit-trail.entity.d.ts.map