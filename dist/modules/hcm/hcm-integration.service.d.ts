import { Repository } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { BalanceConflict, TimeOffBalance, SyncLog } from '@database/entities';
import { BalanceService } from '@modules/balance/balance.service';
export declare class HcmIntegrationService {
    private balanceRepository;
    private syncLogRepository;
    private balanceConflictRepository;
    private readonly httpService;
    private readonly balanceService;
    private readonly logger;
    private readonly hcmConfig;
    private readonly balanceCache;
    constructor(balanceRepository: Repository<TimeOffBalance>, syncLogRepository: Repository<SyncLog>, balanceConflictRepository: Repository<BalanceConflict>, httpService: HttpService, balanceService: BalanceService);
    validateBalanceForRequest(employeeId: string, locationId: string, balanceType: string, requestedAmount: number, allowCached?: boolean): Promise<{
        availableAmount: number;
        remainingAmount: number;
        isCached: boolean;
    }>;
    confirmRequestDeduction(employeeId: string, locationId: string, balanceType: string, requestedAmount: number): Promise<{
        previousAmount: number;
        newAmount: number;
    }>;
    restoreHcmBalance(employeeId: string, locationId: string, balanceType: string, amount: number): Promise<void>;
    /**
     * Sync a single balance update to/from HCM (real-time)
     */
    syncRealTimeBalance(employeeId: string, locationId: string, balanceType: string, amount: number, source?: 'anniversary' | 'year_start' | 'adjustment' | 'other'): Promise<{
        success: boolean;
        balanceId: string;
        newBalance: number;
    }>;
    /**
     * Batch sync multiple balances (from HCM)
     */
    syncBatchBalances(balances: Array<{
        employeeId: string;
        locationId: string;
        balanceType: string;
        amount: number;
    }>): Promise<{
        processed: number;
        failed: number;
        errors: any[];
    }>;
    /**
     * Internal method to call HCM API with retry logic
     */
    private callHcmApi;
    /**
     * Get sync status
     */
    getSyncStatus(): Promise<{
        lastSyncTime: Date;
        pendingUpdates: number;
        failedUpdates: number;
        conflicts: number;
    }>;
    private getHcmBalance;
    private pushBalanceToHcm;
    private recordConflict;
    private cacheBalance;
    private getCachedBalance;
    private getBalanceCacheKey;
}
//# sourceMappingURL=hcm-integration.service.d.ts.map