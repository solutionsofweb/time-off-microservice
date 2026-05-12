export declare class SyncLog {
    id: string;
    syncType: 'real_time' | 'batch';
    employeeId: string;
    status: 'success' | 'partial_failure' | 'failure';
    errorMessage: string;
    recordsProcessed: number;
    recordsFailed: number;
    failedRecords: string;
    durationMs: number;
    startedAt: Date;
    completedAt: Date;
    metadata: string;
}
//# sourceMappingURL=sync-log.entity.d.ts.map