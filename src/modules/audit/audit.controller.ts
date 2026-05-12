import { Controller, Get, Logger, Param, Query } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BalanceAuditTrail, SyncLog } from '@database/entities';

@Controller('api/v1/audit')
@ApiTags('audit')
@ApiBearerAuth()
export class AuditController {
  private readonly logger = new Logger(AuditController.name);

  constructor(
    @InjectRepository(BalanceAuditTrail)
    private readonly auditTrailRepository: Repository<BalanceAuditTrail>,
    @InjectRepository(SyncLog)
    private readonly syncLogRepository: Repository<SyncLog>,
  ) {}

  @Get('balance-history/:balanceId')
  @ApiOperation({ summary: 'Get audit history for a balance' })
  @ApiResponse({ status: 200, description: 'Balance audit history retrieved' })
  async getBalanceHistory(@Param('balanceId') balanceId: string) {
    this.logger.debug(`Fetching audit history for balance: ${balanceId}`);

    const history = await this.auditTrailRepository.find({
      where: { balanceId },
      order: { createdAt: 'DESC' },
    });

    return {
      history: history.map((entry) => ({
        id: entry.id,
        balanceId: entry.balanceId,
        timestamp: entry.createdAt,
        previousAmount: Number(entry.previousAmount),
        newAmount: Number(entry.newAmount),
        changeAmount: Number(entry.changeAmount),
        changeReason: entry.changeReason,
        sourceSystem: entry.sourceSystem,
        actor: entry.actorId,
        metadata: entry.metadata,
        relatedRequestId: entry.relatedRequestId,
      })),
    };
  }

  @Get('sync-logs')
  @ApiOperation({ summary: 'Get HCM sync logs' })
  @ApiResponse({ status: 200, description: 'Sync logs retrieved' })
  async getSyncLogs(@Query('skip') skip = '0', @Query('take') take = '20') {
    const normalizedSkip = Number(skip);
    const normalizedTake = Number(take);

    this.logger.debug(
      `Fetching sync logs with skip=${normalizedSkip} and take=${normalizedTake}`,
    );

    const [logs, total] = await this.syncLogRepository.findAndCount({
      order: { startedAt: 'DESC' },
      skip: normalizedSkip,
      take: normalizedTake,
    });

    return {
      logs: logs.map((log) => ({
        id: log.id,
        syncType: log.syncType,
        employeeId: log.employeeId,
        status: log.status,
        errorMessage: log.errorMessage,
        recordsProcessed: log.recordsProcessed,
        recordsFailed: log.recordsFailed,
        failedRecords: log.failedRecords,
        durationMs: log.durationMs,
        startedAt: log.startedAt,
        completedAt: log.completedAt,
        metadata: log.metadata,
      })),
      pagination: {
        skip: normalizedSkip,
        take: normalizedTake,
        total,
      },
    };
  }
}