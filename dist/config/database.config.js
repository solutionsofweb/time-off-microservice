"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.databaseConfig = void 0;
const entities_1 = require("../database/entities");
const databaseConfig = () => {
    const isDevelopment = (process.env.NODE_ENV || 'development') !== 'production';
    return {
        type: 'sqlite',
        database: process.env.DB_PATH || './data/time-off.db',
        entities: [entities_1.TimeOffBalance, entities_1.TimeOffRequest, entities_1.BalanceAuditTrail, entities_1.BalanceConflict, entities_1.SyncLog],
        // Default to schema sync for local development because the repo does not ship migrations yet.
        synchronize: process.env.DB_SYNCHRONIZE !== undefined
            ? process.env.DB_SYNCHRONIZE === 'true'
            : isDevelopment,
        logging: process.env.DB_LOGGING === 'true',
        migrations: ['dist/database/migrations/*.js'],
        migrationsRun: process.env.DB_MIGRATIONS_RUN !== undefined
            ? process.env.DB_MIGRATIONS_RUN === 'true'
            : false,
    };
};
exports.databaseConfig = databaseConfig;
exports.default = exports.databaseConfig;
//# sourceMappingURL=database.config.js.map