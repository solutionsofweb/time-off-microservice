import { Module } from '@nestjs/common';
import { AuditModule } from './audit/audit.module';
import { BalanceModule } from './balance/balance.module';
import { RequestModule } from './request/request.module';
import { HcmModule } from './hcm/hcm.module';

@Module({
  imports: [AuditModule, BalanceModule, RequestModule, HcmModule],
})
export class ModulesModule {}
