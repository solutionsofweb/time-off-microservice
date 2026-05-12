import { Express } from 'express';
/**
 * Mock HCM Server
 * Simulates an HCM API with balance management endpoints
 * Used for testing and development
 */
export declare class MockHcmServer {
    private app;
    private balances;
    private port;
    private server?;
    constructor(port?: number);
    private setupMiddleware;
    private setupRoutes;
    private seedBalances;
    start(): void;
    stop(): Promise<void>;
    getApp(): Express;
    getBalances(): Map<string, any>;
}
export default MockHcmServer;
//# sourceMappingURL=mock-hcm.server.d.ts.map