import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { BalanceService } from './balance.service';
import { BalancesResponseDTO } from '@shared/dtos';

@Controller('api/v1/balances')
@ApiTags('balances')
@ApiBearerAuth()
export class BalanceController {
  private readonly logger = new Logger(BalanceController.name);

  constructor(private readonly balanceService: BalanceService) {}

  @Get(':employeeId')
  @ApiOperation({ summary: 'Get all balances for an employee' })
  @ApiResponse({ status: 200, description: 'Balances retrieved' })
  async getEmployeeBalances(@Param('employeeId') employeeId: string): Promise<BalancesResponseDTO> {
    this.logger.debug(`Fetching balances for employee: ${employeeId}`);

    const balances = await this.balanceService.getEmployeeBalances(employeeId);

    return {
      employeeId,
      balances: balances.map((b) => ({
        employeeId: b.employeeId,
        locationId: b.locationId,
        balanceType: b.balanceType,
        amount: Number(b.amount),
        lastSyncedAt: b.lastSyncedAt,
        lastSyncSource: b.lastSyncSource,
      })),
      meta: {
        fetchedAt: new Date(),
        source: 'HCM',
      },
    };
  }

  @Get(':employeeId/:locationId')
  @ApiOperation({ summary: 'Get balances for employee at specific location' })
  @ApiResponse({ status: 200, description: 'Balances retrieved' })
  async getLocationBalances(
    @Param('employeeId') employeeId: string,
    @Param('locationId') locationId: string,
  ): Promise<BalancesResponseDTO> {
    this.logger.debug(`Fetching balances for ${employeeId} at ${locationId}`);

    const balances = await this.balanceService.getEmployeeBalances(employeeId);
    const locationBalances = balances.filter((b) => b.locationId === locationId);

    return {
      employeeId,
      balances: locationBalances.map((b) => ({
        employeeId: b.employeeId,
        locationId: b.locationId,
        balanceType: b.balanceType,
        amount: Number(b.amount),
        lastSyncedAt: b.lastSyncedAt,
        lastSyncSource: b.lastSyncSource,
      })),
      meta: {
        fetchedAt: new Date(),
        source: 'HCM',
      },
    };
  }
}
