import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsString,
  ValidateNested,
} from 'class-validator';

export class BalanceDTO {
  employeeId!: string;
  locationId!: string;
  balanceType!: string;
  amount!: number;
  lastSyncedAt!: Date;
  lastSyncSource!: 'HCM' | 'LOCAL';
  isCached?: boolean;
}

export class BalancesResponseDTO {
  employeeId!: string;
  balances!: BalanceDTO[];
  meta!: {
    fetchedAt: Date;
    source: 'HCM' | 'CACHE';
  };
}

export class CreateTimeOffRequestDTO {
  employeeId!: string;
  startDate!: string; // ISO 8601: YYYY-MM-DD
  endDate!: string;
  balanceType!: string;
  locationId?: string;
  notes?: string;
}

export class ApproveRequestDTO {
  managerId!: string;
  notes?: string;
}

export class RejectRequestDTO {
  managerId!: string;
  reason!: string;
}

export class RealTimeBalanceSyncDTO {
  @ApiProperty({ example: 'EMP001' })
  @IsString()
  @IsNotEmpty()
  employeeId!: string;

  @ApiProperty({ example: 'NYC' })
  @IsString()
  @IsNotEmpty()
  locationId!: string;

  @ApiProperty({ example: 'vacation' })
  @IsString()
  @IsNotEmpty()
  balanceType!: string;

  @ApiProperty({ example: 15 })
  @IsNumber()
  amount!: number;

  @ApiProperty({
    enum: ['anniversary', 'year_start', 'adjustment', 'other'],
    example: 'year_start',
  })
  @IsIn(['anniversary', 'year_start', 'adjustment', 'other'])
  source!: 'anniversary' | 'year_start' | 'adjustment' | 'other';
}

export class BatchBalanceSyncItemDTO {
  @ApiProperty({ example: 'EMP001' })
  @IsString()
  @IsNotEmpty()
  employeeId!: string;

  @ApiProperty({ example: 'NYC' })
  @IsString()
  @IsNotEmpty()
  locationId!: string;

  @ApiProperty({ example: 'vacation' })
  @IsString()
  @IsNotEmpty()
  balanceType!: string;

  @ApiProperty({ example: 15 })
  @IsNumber()
  amount!: number;
}

export class BatchBalanceSyncDTO {
  @ApiProperty({ type: () => [BatchBalanceSyncItemDTO] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => BatchBalanceSyncItemDTO)
  balances!: BatchBalanceSyncItemDTO[];
}

export class RealTimeSyncResponseDTO {
  success!: boolean;
  balanceId!: string;
  newBalance!: number;
  conflicts?: {
    reason: string;
    localAmount: number;
    hcmAmount: number;
  };
  message?: string;
  errorCode?: string;
}

export class BatchSyncResponseDTO {
  processed!: number;
  failed!: number;
  errors!: Array<{
    index: number;
    error: string;
    employeeId?: string;
  }>;
}

export class AuditTrailDTO {
  timestamp!: Date;
  previousAmount!: number;
  newAmount!: number;
  changeAmount!: number;
  changeReason!: string;
  sourceSystem!: string;
  actor!: string;
  metadata?: any;
}

export class SyncStatusDTO {
  lastSyncTime!: Date;
  pendingUpdates!: number;
  failedUpdates!: number;
  conflicts!: number;
  nextScheduledSync?: Date;
}
