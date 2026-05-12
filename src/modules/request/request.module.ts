import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TimeOffRequest, TimeOffBalance } from '@database/entities';
import { BalanceModule } from '@modules/balance/balance.module';
import { HcmModule } from '@modules/hcm/hcm.module';
import { RequestService } from './request.service';
import { RequestController } from './request.controller';

@Module({
  imports: [TypeOrmModule.forFeature([TimeOffRequest, TimeOffBalance]), BalanceModule, HcmModule],
  controllers: [RequestController],
  providers: [RequestService],
  exports: [RequestService],
})
export class RequestModule {}
