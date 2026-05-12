"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hcmConfig = void 0;
const hcmConfig = () => ({
    apiBaseUrl: process.env.HCM_API_BASE_URL || 'http://localhost:3001',
    apiTimeout: parseInt(process.env.HCM_API_TIMEOUT || '5000', 10),
    realTimeEndpoint: process.env.HCM_REAL_TIME_ENDPOINT || '/api/v1/balances/sync',
    batchEndpoint: process.env.HCM_BATCH_ENDPOINT || '/api/v1/balances/batch',
    apiKey: process.env.HCM_API_KEY || 'default-api-key',
    maxRetries: 3,
    retryDelayMs: 1000,
});
exports.hcmConfig = hcmConfig;
exports.default = exports.hcmConfig;
//# sourceMappingURL=hcm.config.js.map