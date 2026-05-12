import { HcmIntegrationService } from './hcm-integration.service';
import { RealTimeBalanceSyncDTO, BatchBalanceSyncDTO, RealTimeSyncResponseDTO, BatchSyncResponseDTO, SyncStatusDTO } from '@shared/dtos';
export declare class HcmController {
    private readonly hcmIntegrationService;
    private readonly logger;
    constructor(hcmIntegrationService: HcmIntegrationService);
    syncRealTimeBalance(dto: RealTimeBalanceSyncDTO): Promise<RealTimeSyncResponseDTO>;
    syncBatchBalances(dto: BatchBalanceSyncDTO): Promise<BatchSyncResponseDTO>;
    getSyncStatus(): Promise<SyncStatusDTO>;
}
//# sourceMappingURL=hcm.controller.d.ts.map