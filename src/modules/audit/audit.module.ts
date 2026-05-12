import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BalanceAuditTrail, SyncLog } from '@database/entities';
import { AuditController } from './audit.controller';

@Module({
  imports: [TypeOrmModule.forFeature([BalanceAuditTrail, SyncLog])],
  controllers: [AuditController],
})
export class AuditModule {}