export interface HcmConfig {
    apiBaseUrl: string;
    apiTimeout: number;
    realTimeEndpoint: string;
    batchEndpoint: string;
    apiKey: string;
    maxRetries: number;
    retryDelayMs: number;
}
export declare const hcmConfig: () => HcmConfig;
export default hcmConfig;
//# sourceMappingURL=hcm.config.d.ts.map