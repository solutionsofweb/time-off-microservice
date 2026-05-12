import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import {
  TimeOffBalance,
  TimeOffRequest,
  BalanceAuditTrail,
  BalanceConflict,
  SyncLog,
} from '@database/entities';

export const databaseConfig = (): TypeOrmModuleOptions => {
  const isDevelopment = (process.env.NODE_ENV || 'development') !== 'production';

  return {
    type: 'sqlite',
    database: process.env.DB_PATH || './data/time-off.db',
    entities: [TimeOffBalance, TimeOffRequest, BalanceAuditTrail, BalanceConflict, SyncLog],
    // Default to schema sync for local development because the repo does not ship migrations yet.
    synchronize:
      process.env.DB_SYNCHRONIZE !== undefined
        ? process.env.DB_SYNCHRONIZE === 'true'
        : isDevelopment,
    logging: process.env.DB_LOGGING === 'true',
    migrations: ['dist/database/migrations/*.js'],
    migrationsRun:
      process.env.DB_MIGRATIONS_RUN !== undefined
        ? process.env.DB_MIGRATIONS_RUN === 'true'
        : false,
  };
};

export default databaseConfig;
