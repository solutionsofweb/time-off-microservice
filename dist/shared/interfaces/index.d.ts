export interface IUser {
    id: string;
    email: string;
    role: 'employee' | 'manager' | 'admin';
    locationId?: string;
}
export interface IHcmBalanceResponse {
    employeeId: string;
    locationId: string;
    balanceType: string;
    amount: number;
    timestamp: string;
}
export interface IHcmErrorResponse {
    errorCode: string;
    message: string;
    details?: any;
}
export interface IBalanceSyncJob {
    id: string;
    employeeId?: string;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    createdAt: Date;
    completedAt?: Date;
    error?: string;
}
export interface IConflictResolution {
    conflictId: string;
    method: 'use_local' | 'use_hcm' | 'manual_override';
    notes: string;
    resolvedBy: string;
}
//# sourceMappingURL=index.d.ts.map