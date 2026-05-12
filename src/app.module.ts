import { Controller, Get, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import {
  TimeOffBalance,
  TimeOffRequest,
  BalanceAuditTrail,
  BalanceConflict,
  SyncLog,
} from '@database/entities';
import { databaseConfig } from '@config/database.config';
import { ModulesModule } from '@modules/index';

@Controller()
class RootController {
  @Get()
  root() {
    return {
      service: 'Time-Off Microservice',
      status: 'running',
      version: '1.0.0',
      documentation: '/api/docs',
    };
  }
}

@Module({
  controllers: [RootController],
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    TypeOrmModule.forRoot(databaseConfig()),
    TypeOrmModule.forFeature([
      TimeOffBalance,
      TimeOffRequest,
      BalanceAuditTrail,
      BalanceConflict,
      SyncLog,
    ]),
    ScheduleModule.forRoot(),
    ModulesModule,
  ],
})
export class AppModule {}
