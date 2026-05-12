import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TimeOffBalance, SyncLog, BalanceConflict } from '@database/entities';
import { BalanceModule } from '@modules/balance/balance.module';
import { HcmIntegrationService } from './hcm-integration.service';
import { HcmController } from './hcm.controller';

@Module({
  imports: [
    BalanceModule,
    HttpModule.register({
      timeout: 10000,
      maxRedirects: 5,
    }),
    TypeOrmModule.forFeature([TimeOffBalance, SyncLog, BalanceConflict]),
  ],
  controllers: [HcmController],
  providers: [HcmIntegrationService],
  exports: [HcmIntegrationService],
})
export class HcmModule {}
