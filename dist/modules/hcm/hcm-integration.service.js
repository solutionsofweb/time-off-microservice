"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var HcmIntegrationService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.HcmIntegrationService = void 0;
const axios_1 = __importDefault(require("axios"));
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const axios_2 = require("@nestjs/axios");
const rxjs_1 = require("rxjs");
const entities_1 = require("../../database/entities");
const hcm_config_1 = require("../../config/hcm.config");
const balance_service_1 = require("../balance/balance.service");
const constants_1 = require("../../shared/constants");
let HcmIntegrationService = HcmIntegrationService_1 = class HcmIntegrationService {
    constructor(balanceRepository, syncLogRepository, balanceConflictRepository, httpService, balanceService) {
        this.balanceRepository = balanceRepository;
        this.syncLogRepository = syncLogRepository;
        this.balanceConflictRepository = balanceConflictRepository;
        this.httpService = httpService;
        this.balanceService = balanceService;
        this.logger = new common_1.Logger(HcmIntegrationService_1.name);
        this.hcmConfig = (0, hcm_config_1.hcmConfig)();
        this.balanceCache = new Map();
    }
    async validateBalanceForRequest(employeeId, locationId, balanceType, requestedAmount, allowCached = true) {
        const snapshot = await this.getHcmBalance(employeeId, locationId, balanceType, allowCached);
        if (snapshot.amount < requestedAmount) {
            throw new common_1.HttpException({
                message: `Insufficient HCM balance. Available: ${snapshot.amount}, Requested: ${requestedAmount}`,
                errorCode: 'INSUFFICIENT_HCM_BALANCE',
                isCached: snapshot.isCached,
            }, common_1.HttpStatus.BAD_REQUEST);
        }
        return {
            availableAmount: snapshot.amount,
            remainingAmount: snapshot.amount - requestedAmount,
            isCached: snapshot.isCached,
        };
    }
    async confirmRequestDeduction(employeeId, locationId, balanceType, requestedAmount) {
        const validation = await this.validateBalanceForRequest(employeeId, locationId, balanceType, requestedAmount, false);
        await this.pushBalanceToHcm(employeeId, locationId, balanceType, validation.remainingAmount, 'adjustment');
        return {
            previousAmount: validation.availableAmount,
            newAmount: validation.remainingAmount,
        };
    }
    async restoreHcmBalance(employeeId, locationId, balanceType, amount) {
        await this.pushBalanceToHcm(employeeId, locationId, balanceType, amount, 'adjustment');
    }
    /**
     * Sync a single balance update to/from HCM (real-time)
     */
    async syncRealTimeBalance(employeeId, locationId, balanceType, amount, source = 'other') {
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
                throw new common_1.HttpException({
                    message: hcmResponse.message || 'HCM sync failed',
                    errorCode: hcmResponse.errorCode || 'HCM_ERROR',
                    details: hcmResponse,
                }, common_1.HttpStatus.BAD_REQUEST);
            }
            const localBalance = await this.balanceRepository.findOne({
                where: { employeeId, locationId, balanceType },
            });
            if (localBalance && Number(localBalance.amount) !== amount) {
                await this.recordConflict(localBalance, amount);
            }
            const balance = await this.balanceService.upsertBalance(employeeId, locationId, balanceType, amount, constants_1.SOURCE_SYSTEMS.HCM, constants_1.CHANGE_REASONS.HCM_SYNC, 'hcm-sync');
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
        }
        catch (error) {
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
    async syncBatchBalances(balances) {
        const syncLog = this.syncLogRepository.create({
            syncType: 'batch',
            status: 'success',
            recordsProcessed: balances.length,
            startedAt: new Date(),
        });
        const results = { processed: 0, failed: 0, errors: [] };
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
            const failedIndexes = new Set(results.errors.map((entry) => entry.index));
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
                    await this.balanceService.upsertBalance(balance.employeeId, balance.locationId, balance.balanceType, balance.amount, constants_1.SOURCE_SYSTEMS.HCM, constants_1.CHANGE_REASONS.HCM_SYNC, 'hcm-batch-sync');
                    this.cacheBalance(balance.employeeId, balance.locationId, balance.balanceType, balance.amount);
                    results.processed += 1;
                }
                catch (error) {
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
            this.logger.debug(`Batch sync completed: ${results.processed} processed, ${results.failed} failed`);
            return results;
        }
        catch (error) {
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
    async callHcmApi(method, endpoint, data) {
        const url = `${this.hcmConfig.apiBaseUrl}${endpoint}`;
        const headers = {
            Authorization: `Bearer ${this.hcmConfig.apiKey}`,
            'Content-Type': 'application/json',
        };
        let lastError;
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
                const response = (await (0, rxjs_1.firstValueFrom)(request.pipe((0, rxjs_1.timeout)(this.hcmConfig.apiTimeout))));
                return response.data;
            }
            catch (error) {
                lastError = error;
                const errorMsg = error instanceof Error ? error.message : 'Unknown error';
                this.logger.warn(`HCM API call failed (attempt ${attempt + 1}): ${errorMsg}`);
                if (axios_1.default.isAxiosError(error) && error.response?.status) {
                    const status = error.response.status;
                    const responseData = error.response.data;
                    if (status >= 400 && status < 500) {
                        throw new common_1.HttpException({
                            message: responseData?.message || 'HCM request validation failed',
                            errorCode: responseData?.errorCode || 'HCM_BAD_REQUEST',
                            lastError: error.message,
                        }, status);
                    }
                }
                if (attempt < this.hcmConfig.maxRetries) {
                    const delay = this.hcmConfig.retryDelayMs * Math.pow(2, attempt);
                    await new Promise((resolve) => setTimeout(resolve, delay));
                }
            }
        }
        throw new common_1.HttpException({
            message: 'Failed to reach HCM API after retries',
            errorCode: 'HCM_UNREACHABLE',
            lastError: lastError instanceof Error ? lastError.message : 'Unknown error',
        }, common_1.HttpStatus.SERVICE_UNAVAILABLE);
    }
    /**
     * Get sync status
     */
    async getSyncStatus() {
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
    async getHcmBalance(employeeId, locationId, balanceType, allowCached = false) {
        try {
            const response = await this.callHcmApi('GET', `/api/v1/balances/${employeeId}/${locationId}/${balanceType}`);
            const amount = Number(response.amount || 0);
            const fetchedAt = new Date();
            this.cacheBalance(employeeId, locationId, balanceType, amount);
            return {
                amount,
                fetchedAt,
                isCached: false,
            };
        }
        catch (error) {
            if (allowCached) {
                const cached = this.getCachedBalance(employeeId, locationId, balanceType);
                if (cached) {
                    this.logger.warn(`Using cached HCM balance for ${employeeId}/${locationId}/${balanceType}`);
                    return cached;
                }
            }
            throw error;
        }
    }
    async pushBalanceToHcm(employeeId, locationId, balanceType, amount, source) {
        const response = await this.callHcmApi('POST', this.hcmConfig.realTimeEndpoint, {
            employeeId,
            locationId,
            balanceType,
            amount,
            source,
        });
        if (!response.success) {
            throw new common_1.HttpException({
                message: response.message || 'HCM balance update failed',
                errorCode: response.errorCode || 'HCM_UPDATE_FAILED',
                details: response,
            }, common_1.HttpStatus.BAD_REQUEST);
        }
        this.cacheBalance(employeeId, locationId, balanceType, amount);
    }
    async recordConflict(balance, hcmAmount) {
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
            resolvedBy: null,
            resolvedAt: null,
        });
        await this.balanceConflictRepository.save(conflict);
    }
    cacheBalance(employeeId, locationId, balanceType, amount) {
        this.balanceCache.set(this.getBalanceCacheKey(employeeId, locationId, balanceType), {
            amount,
            fetchedAt: Date.now(),
        });
    }
    getCachedBalance(employeeId, locationId, balanceType) {
        const cached = this.balanceCache.get(this.getBalanceCacheKey(employeeId, locationId, balanceType));
        if (!cached) {
            return null;
        }
        const ageMs = Date.now() - cached.fetchedAt;
        if (ageMs > constants_1.STALE_CACHE_THRESHOLD * 1000) {
            this.balanceCache.delete(this.getBalanceCacheKey(employeeId, locationId, balanceType));
            return null;
        }
        return {
            amount: cached.amount,
            fetchedAt: new Date(cached.fetchedAt),
            isCached: true,
        };
    }
    getBalanceCacheKey(employeeId, locationId, balanceType) {
        return `${constants_1.CACHE_KEYS.BALANCE(employeeId, locationId)}:${balanceType}`;
    }
};
exports.HcmIntegrationService = HcmIntegrationService;
exports.HcmIntegrationService = HcmIntegrationService = HcmIntegrationService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.TimeOffBalance)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.SyncLog)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.BalanceConflict)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        axios_2.HttpService,
        balance_service_1.BalanceService])
], HcmIntegrationService);
//# sourceMappingURL=hcm-integration.service.js.map