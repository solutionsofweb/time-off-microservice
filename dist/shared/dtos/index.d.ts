export declare class BalanceDTO {
    employeeId: string;
    locationId: string;
    balanceType: string;
    amount: number;
    lastSyncedAt: Date;
    lastSyncSource: 'HCM' | 'LOCAL';
    isCached?: boolean;
}
export declare class BalancesResponseDTO {
    employeeId: string;
    balances: BalanceDTO[];
    meta: {
        fetchedAt: Date;
        source: 'HCM' | 'CACHE';
    };
}
export declare class CreateTimeOffRequestDTO {
    employeeId: string;
    startDate: string;
    endDate: string;
    balanceType: string;
    locationId?: string;
    notes?: string;
}
export declare class ApproveRequestDTO {
    managerId: string;
    notes?: string;
}
export declare class RejectRequestDTO {
    managerId: string;
    reason: string;
}
export declare class RealTimeBalanceSyncDTO {
    employeeId: string;
    locationId: string;
    balanceType: string;
    amount: number;
    source: 'anniversary' | 'year_start' | 'adjustment' | 'other';
}
export declare class BatchBalanceSyncItemDTO {
    employeeId: string;
    locationId: string;
    balanceType: string;
    amount: number;
}
export declare class BatchBalanceSyncDTO {
    balances: BatchBalanceSyncItemDTO[];
}
export declare class RealTimeSyncResponseDTO {
    success: boolean;
    balanceId: string;
    newBalance: number;
    conflicts?: {
        reason: string;
        localAmount: number;
        hcmAmount: number;
    };
    message?: string;
    errorCode?: string;
}
export declare class BatchSyncResponseDTO {
    processed: number;
    failed: number;
    errors: Array<{
        index: number;
        error: string;
        employeeId?: string;
    }>;
}
export declare class AuditTrailDTO {
    timestamp: Date;
    previousAmount: number;
    newAmount: number;
    changeAmount: number;
    changeReason: string;
    sourceSystem: string;
    actor: string;
    metadata?: any;
}
export declare class SyncStatusDTO {
    lastSyncTime: Date;
    pendingUpdates: number;
    failedUpdates: number;
    conflicts: number;
    nextScheduledSync?: Date;
}
//# sourceMappingURL=index.d.ts.map