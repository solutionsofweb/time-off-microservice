import { Repository } from 'typeorm';
import { BalanceAuditTrail, SyncLog } from '@database/entities';
export declare class AuditController {
    private readonly auditTrailRepository;
    private readonly syncLogRepository;
    private readonly logger;
    constructor(auditTrailRepository: Repository<BalanceAuditTrail>, syncLogRepository: Repository<SyncLog>);
    getBalanceHistory(balanceId: string): Promise<{
        history: {
            id: string;
            balanceId: string;
            timestamp: Date;
            previousAmount: number;
            newAmount: number;
            changeAmount: number;
            changeReason: "request_approval" | "request_rejection" | "hcm_sync" | "manual_adjustment" | "conflict_resolution";
            sourceSystem: "ExampleHR" | "HCM";
            actor: string;
            metadata: string;
            relatedRequestId: string;
        }[];
    }>;
    getSyncLogs(skip?: string, take?: string): Promise<{
        logs: {
            id: string;
            syncType: "real_time" | "batch";
            employeeId: string;
            status: "success" | "partial_failure" | "failure";
            errorMessage: string;
            recordsProcessed: number;
            recordsFailed: number;
            failedRecords: string;
            durationMs: number;
            startedAt: Date;
            completedAt: Date;
            metadata: string;
        }[];
        pagination: {
            skip: number;
            take: number;
            total: number;
        };
    }>;
}
//# sourceMappingURL=audit.controller.d.ts.map