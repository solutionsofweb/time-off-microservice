import { Controller, Get, Post, Body, Logger, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { HcmIntegrationService } from './hcm-integration.service';
import {
  RealTimeBalanceSyncDTO,
  BatchBalanceSyncDTO,
  RealTimeSyncResponseDTO,
  BatchSyncResponseDTO,
  SyncStatusDTO,
} from '@shared/dtos';

@Controller('api/v1/hcm')
@ApiTags('hcm')
@ApiBearerAuth()
export class HcmController {
  private readonly logger = new Logger(HcmController.name);

  constructor(private readonly hcmIntegrationService: HcmIntegrationService) {}

  @Post('sync/real-time')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Real-time balance sync from HCM' })
  @ApiResponse({ status: 200, description: 'Balance synced' })
  async syncRealTimeBalance(@Body() dto: RealTimeBalanceSyncDTO): Promise<RealTimeSyncResponseDTO> {
    this.logger.debug(`Real-time sync request for ${dto.employeeId}`);

    try {
      const result = await this.hcmIntegrationService.syncRealTimeBalance(
        dto.employeeId,
        dto.locationId,
        dto.balanceType,
        dto.amount,
        dto.source,
      );

      return {
        success: true,
        balanceId: result.balanceId,
        newBalance: result.newBalance,
        message: 'Balance synced successfully',
      };
    } catch (error: unknown) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Real-time sync failed: ${errorMsg}`);
      throw error;
    }
  }

  @Post('sync/batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Batch balance sync from HCM' })
  @ApiResponse({ status: 200, description: 'Batch sync completed' })
  async syncBatchBalances(@Body() dto: BatchBalanceSyncDTO): Promise<BatchSyncResponseDTO> {
    this.logger.debug(`Batch sync request for ${dto.balances.length} balances`);

    try {
      const result = await this.hcmIntegrationService.syncBatchBalances(dto.balances);

      return {
        processed: result.processed,
        failed: result.failed,
        errors: result.errors,
      };
    } catch (error: unknown) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Batch sync failed: ${errorMsg}`);
      throw error;
    }
  }

  @Get('sync/status')
  @ApiOperation({ summary: 'Get HCM sync status' })
  @ApiResponse({ status: 200, description: 'Sync status' })
  async getSyncStatus(): Promise<SyncStatusDTO> {
    this.logger.debug('Fetching sync status');
    return this.hcmIntegrationService.getSyncStatus();
  }
}
