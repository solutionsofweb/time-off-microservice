import { TimeOffBalance } from './time-off-balance.entity';
export declare class BalanceConflict {
    id: string;
    balanceId: string;
    balance: TimeOffBalance;
    employeeId: string;
    locationId: string;
    localAmount: number;
    hcmAmount: number;
    balanceType: string;
    status: 'pending_review' | 'resolved' | 'ignored';
    resolutionNotes: string;
    resolutionMethod: 'use_local' | 'use_hcm' | 'manual_override' | null;
    resolvedBy: string;
    conflictDetectedAt: Date;
    resolvedAt: Date;
}
//# sourceMappingURL=balance-conflict.entity.d.ts.map