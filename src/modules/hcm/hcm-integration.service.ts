import axios from 'axios';
import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom, timeout } from 'rxjs';
import { BalanceConflict, TimeOffBalance, SyncLog } from '@database/entities';
import { hcmConfig } from '@config/hcm.config';
import { BalanceService } from '@modules/balance/balance.service';
import {
  CACHE_KEYS,
  CHANGE_REASONS,
  SOURCE_SYSTEMS,
  STALE_CACHE_THRESHOLD,
} from '@shared/constants';

type HcmBalanceSnapshot = {
  amount: number;
  fetchedAt: Date;
  isCached: boolean;
};

@Injectable()
export class HcmIntegrationService {
  private readonly logger = new Logger(HcmIntegrationService.name);
  private readonly hcmConfig = hcmConfig();
  private readonly balanceCache = new Map<string, { amount: number; fetchedAt: number }>();

  constructor(
    @InjectRepository(TimeOffBalance)
    private balanceRepository: Repository<TimeOffBalance>,
    @InjectRepository(SyncLog)
    private syncLogRepository: Repository<SyncLog>,
    @InjectRepository(BalanceConflict)
    private balanceConflictRepository: Repository<BalanceConflict>,
    private readonly httpService: HttpService,
    private readonly balanceService: BalanceService,
  ) {}

  async validateBalanceForRequest(
    employeeId: string,
    locationId: string,
    balanceType: string,
    requestedAmount: number,
    allowCached = true,
  ): Promise<{ availableAmount: number; remainingAmount: number; isCached: boolean }> {
    const snapshot = await this.getHcmBalance(employeeId, locationId, balanceType, allowCached);

    if (snapshot.amount < requestedAmount) {
      throw new HttpException(
        {
          message: `Insufficient HCM balance. Available: ${snapshot.amount}, Requested: ${requestedAmount}`,
          errorCode: 'INSUFFICIENT_HCM_BALANCE',
          isCached: snapshot.isCached,
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    return {
      availableAmount: snapshot.amount,
      remainingAmount: snapshot.amount - requestedAmount,
      isCached: snapshot.isCached,
    };
  }

  async confirmRequestDeduction(
    employeeId: string,
    locationId: string,
    balanceType: string,
    requestedAmount: number,
  ): Promise<{ previousAmount: number; newAmount: number }> {
    const validation = await this.validateBalanceForRequest(
      employeeId,
      locationId,
      balanceType,
      requestedAmount,
      false,
    );

    await this.pushBalanceToHcm(
      employeeId,
      locationId,
      balanceType,
      validation.remainingAmount,
      'adjustment',
    );

    return {
      previousAmount: validation.availableAmount,
      newAmount: validation.remainingAmount,
    };
  }

  async restoreHcmBalance(
    employeeId: string,
    locationId: string,
    balanceType: string,
    amount: number,
  ): Promise<void> {
    await this.pushBalanceToHcm(employeeId, locationId, balanceType, amount, 'adjustment');
  }

  /**
   * Sync a single balance update to/from HCM (real-time)
   */
  async syncRealTimeBalance(
    employeeId: string,
    locationId: string,
    balanceType: string,
    amount: number,
    source: 'anniversary' | 'year_start' | 'adjustment' | 'other' = 'other',
  ): Promise<{ success: boolean; balanceId: string; newBalance: number }> {
    const syncLog = this.syncLogRepository.create({
      syncType: 'real_time',
      employeeId,
      status: 'success',
      recordsProcessed: 1,
      startedAt: new Date(),
    });

    try {
      const startTime = Date.now();

      // Call HCM API to verify balance
      const hcmResponse = await this.callHcmApi('POST', this.hcmConfig.realTimeEndpoint, {
        employeeId,
        locationId,
        balanceType,
        amount,
        source,
      });

      if (!hcmResponse.success) {
        throw new HttpException(
          {
            message: hcmResponse.message || 'HCM sync failed',
            errorCode: hcmResponse.errorCode || 'HCM_ERROR',
            details: hcmResponse,
          },
          HttpStatus.BAD_REQUEST,
        );
      }

      const localBalance = await this.balanceRepository.findOne({
        where: { employeeId, locationId, balanceType },
      });

      if (localBalance && Number(localBalance.amount) !== amount) {
        await this.recordConflict(localBalance, amount);
      }

      const balance = await this.balanceService.upsertBalance(
        employeeId,
        locationId,
        balanceType,
        amount,
        SOURCE_SYSTEMS.HCM,
        CHANGE_REASONS.HCM_SYNC,
        'hcm-sync',
      );

      this.cacheBalance(employeeId, locationId, balanceType, amount);

      syncLog.completedAt = new Date();
      syncLog.durationMs = Date.now() - startTime;
      await this.syncLogRepository.save(syncLog);

      this.logger.debug(`Real-time sync completed for ${employeeId}/${locationId}/${balanceType}`);

      return {
        success: true,
        balanceId: balance.id,
        newBalance: balance.amount,
      };
    } catch (error: unknown) {
      syncLog.status = 'failure';
      syncLog.errorMessage = error instanceof Error ? error.message : 'Unknown error';
      syncLog.recordsFailed = 1;
      syncLog.completedAt = new Date();
      await this.syncLogRepository.save(syncLog);

      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Real-time HCM sync failed: ${errorMsg}`);
      throw error;
    }
  }

  /**
   * Batch sync multiple balances (from HCM)
   */
  async syncBatchBalances(
    balances: Array<{
      employeeId: string;
      locationId: string;
      balanceType: string;
      amount: number;
    }>,
  ): Promise<{ processed: number; failed: number; errors: any[] }> {
    const syncLog = this.syncLogRepository.create({
      syncType: 'batch',
      status: 'success',
      recordsProcessed: balances.length,
      startedAt: new Date(),
    });

    const results: {
      processed: number;
      failed: number;
      errors: Array<{ index: number; error: string; employeeId?: string }>;
    } = { processed: 0, failed: 0, errors: [] };

    try {
      const startTime = Date.now();

      // Call HCM API with batch data
      const hcmResponse = await this.callHcmApi('POST', this.hcmConfig.batchEndpoint, {
        balances,
      });

      if (hcmResponse.errors && hcmResponse.errors.length > 0) {
        results.failed = hcmResponse.errors.length;
        results.errors = hcmResponse.errors;
      }

      const failedIndexes = new Set<number>(results.errors.map((entry) => entry.index));

      // Update local balances
      for (const [index, balance] of balances.entries()) {
        if (failedIndexes.has(index)) {
          continue;
        }

        try {
          let localBalance = await this.balanceRepository.findOne({
            where: {
              employeeId: balance.employeeId,
              locationId: balance.locationId,
              balanceType: balance.balanceType,
            },
          });

          if (localBalance && Number(localBalance.amount) !== balance.amount) {
            await this.recordConflict(localBalance, balance.amount);
          }

          await this.balanceService.upsertBalance(
            balance.employeeId,
            balance.locationId,
            balance.balanceType,
            balance.amount,
            SOURCE_SYSTEMS.HCM,
            CHANGE_REASONS.HCM_SYNC,
            'hcm-batch-sync',
          );

          this.cacheBalance(
            balance.employeeId,
            balance.locationId,
            balance.balanceType,
            balance.amount,
          );
          results.processed += 1;
        } catch (error: unknown) {
          results.failed += 1;
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          results.errors.push({
            index,
            error: errorMsg,
            employeeId: balance.employeeId,
          });
        }
      }

      syncLog.completedAt = new Date();
      syncLog.durationMs = Date.now() - startTime;
      syncLog.recordsProcessed = results.processed;
      syncLog.recordsFailed = results.failed;

      if (results.failed > 0) {
        syncLog.status = 'partial_failure';
        syncLog.failedRecords = JSON.stringify(results.errors);
      }

      await this.syncLogRepository.save(syncLog);

      this.logger.debug(
        `Batch sync completed: ${results.processed} processed, ${results.failed} failed`,
      );

      return results;
    } catch (error: unknown) {
      syncLog.status = 'failure';
      syncLog.errorMessage = error instanceof Error ? error.message : 'Unknown error';
      syncLog.recordsFailed = balances.length;
      syncLog.completedAt = new Date();
      await this.syncLogRepository.save(syncLog);

      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Batch HCM sync failed: ${errorMsg}`);
      throw error;
    }
  }

  /**
   * Internal method to call HCM API with retry logic
   */
  private async callHcmApi(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    endpoint: string,
    data?: any,
  ): Promise<any> {
    const url = `${this.hcmConfig.apiBaseUrl}${endpoint}`;
    const headers = {
      Authorization: `Bearer ${this.hcmConfig.apiKey}`,
      'Content-Type': 'application/json',
    };

    let lastError: unknown;

    for (let attempt = 0; attempt <= this.hcmConfig.maxRetries; attempt++) {
      try {
        let request;

        switch (method) {
          case 'GET':
            request = this.httpService.get(url, { headers });
            break;
          case 'DELETE':
            request = this.httpService.delete(url, { headers });
            break;
          case 'PUT':
            request = this.httpService.put(url, data, { headers });
            break;
          case 'POST':
          default:
            request = this.httpService.post(url, data, { headers });
            break;
        }

        const response = (await firstValueFrom(
          request.pipe(timeout(this.hcmConfig.apiTimeout)),
        )) as any;
        return response.data;
      } catch (error: unknown) {
        lastError = error;
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        this.logger.warn(`HCM API call failed (attempt ${attempt + 1}): ${errorMsg}`);

        if (axios.isAxiosError(error) && error.response?.status) {
          const status = error.response.status;
          const responseData = error.response.data as
            | { message?: string; errorCode?: string }
            | undefined;

          if (status >= 400 && status < 500) {
            throw new HttpException(
              {
                message: responseData?.message || 'HCM request validation failed',
                errorCode: responseData?.errorCode || 'HCM_BAD_REQUEST',
                lastError: error.message,
              },
              status,
            );
          }
        }

        if (attempt < this.hcmConfig.maxRetries) {
          const delay = this.hcmConfig.retryDelayMs * Math.pow(2, attempt);
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    }

    throw new HttpException(
      {
        message: 'Failed to reach HCM API after retries',
        errorCode: 'HCM_UNREACHABLE',
        lastError: lastError instanceof Error ? lastError.message : 'Unknown error',
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }

  /**
   * Get sync status
   */
  async getSyncStatus(): Promise<{
    lastSyncTime: Date;
    pendingUpdates: number;
    failedUpdates: number;
    conflicts: number;
  }> {
    const lastSync = await this.syncLogRepository.findOne({
      where: { status: 'success' },
      order: { completedAt: 'DESC' },
    });

    const failedSyncs = await this.syncLogRepository.countBy({ status: 'failure' });
    const pendingUpdates = await this.syncLogRepository.count({
      where: [{ status: 'failure' }, { status: 'partial_failure' }],
    });
    const openConflicts = await this.balanceConflictRepository.countBy({ status: 'pending_review' });

    return {
      lastSyncTime: lastSync?.completedAt || new Date(),
      pendingUpdates,
      failedUpdates: failedSyncs,
      conflicts: openConflicts,
    };
  }

  private async getHcmBalance(
    employeeId: string,
    locationId: string,
    balanceType: string,
    allowCached = false,
  ): Promise<HcmBalanceSnapshot> {
    try {
      const response = await this.callHcmApi(
        'GET',
        `/api/v1/balances/${employeeId}/${locationId}/${balanceType}`,
      );
      const amount = Number(response.amount || 0);
      const fetchedAt = new Date();

      this.cacheBalance(employeeId, locationId, balanceType, amount);

      return {
        amount,
        fetchedAt,
        isCached: false,
      };
    } catch (error) {
      if (allowCached) {
        const cached = this.getCachedBalance(employeeId, locationId, balanceType);

        if (cached) {
          this.logger.warn(
            `Using cached HCM balance for ${employeeId}/${locationId}/${balanceType}`,
          );
          return cached;
        }
      }

      throw error;
    }
  }

  private async pushBalanceToHcm(
    employeeId: string,
    locationId: string,
    balanceType: string,
    amount: number,
    source: 'anniversary' | 'year_start' | 'adjustment' | 'other',
  ): Promise<void> {
    const response = await this.callHcmApi('POST', this.hcmConfig.realTimeEndpoint, {
      employeeId,
      locationId,
      balanceType,
      amount,
      source,
    });

    if (!response.success) {
      throw new HttpException(
        {
          message: response.message || 'HCM balance update failed',
          errorCode: response.errorCode || 'HCM_UPDATE_FAILED',
          details: response,
        },
        HttpStatus.BAD_REQUEST,
      );
    }

    this.cacheBalance(employeeId, locationId, balanceType, amount);
  }

  private async recordConflict(balance: TimeOffBalance, hcmAmount: number): Promise<void> {
    const conflict = this.balanceConflictRepository.create({
      balanceId: balance.id,
      balance,
      employeeId: balance.employeeId,
      locationId: balance.locationId,
      localAmount: Number(balance.amount),
      hcmAmount,
      balanceType: balance.balanceType,
      status: 'pending_review',
      resolutionNotes: 'Local balance differed from HCM-provided amount during sync.',
      resolutionMethod: null,
      resolvedBy: null as unknown as string,
      resolvedAt: null as unknown as Date,
    });

    await this.balanceConflictRepository.save(conflict);
  }

  private cacheBalance(
    employeeId: string,
    locationId: string,
    balanceType: string,
    amount: number,
  ): void {
    this.balanceCache.set(this.getBalanceCacheKey(employeeId, locationId, balanceType), {
      amount,
      fetchedAt: Date.now(),
    });
  }

  private getCachedBalance(
    employeeId: string,
    locationId: string,
    balanceType: string,
  ): HcmBalanceSnapshot | null {
    const cached = this.balanceCache.get(this.getBalanceCacheKey(employeeId, locationId, balanceType));

    if (!cached) {
      return null;
    }

    const ageMs = Date.now() - cached.fetchedAt;
    if (ageMs > STALE_CACHE_THRESHOLD * 1000) {
      this.balanceCache.delete(this.getBalanceCacheKey(employeeId, locationId, balanceType));
      return null;
    }

    return {
      amount: cached.amount,
      fetchedAt: new Date(cached.fetchedAt),
      isCached: true,
    };
  }

  private getBalanceCacheKey(employeeId: string, locationId: string, balanceType: string): string {
    return `${CACHE_KEYS.BALANCE(employeeId, locationId)}:${balanceType}`;
  }
}
