export interface HcmConfig {
  apiBaseUrl: string;
  apiTimeout: number;
  realTimeEndpoint: string;
  batchEndpoint: string;
  apiKey: string;
  maxRetries: number;
  retryDelayMs: number;
}

export const hcmConfig = (): HcmConfig => ({
  apiBaseUrl: process.env.HCM_API_BASE_URL || 'http://localhost:3001',
  apiTimeout: parseInt(process.env.HCM_API_TIMEOUT || '5000', 10),
  realTimeEndpoint: process.env.HCM_REAL_TIME_ENDPOINT || '/api/v1/balances/sync',
  batchEndpoint: process.env.HCM_BATCH_ENDPOINT || '/api/v1/balances/batch',
  apiKey: process.env.HCM_API_KEY || 'default-api-key',
  maxRetries: 3,
  retryDelayMs: 1000,
});

export default hcmConfig;
