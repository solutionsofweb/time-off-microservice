"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.MockHcmServer = void 0;
const express_1 = __importStar(require("express"));
/**
 * Mock HCM Server
 * Simulates an HCM API with balance management endpoints
 * Used for testing and development
 */
class MockHcmServer {
    constructor(port = 3001) {
        this.balances = new Map();
        this.port = port;
        this.app = (0, express_1.default)();
        this.setupMiddleware();
        this.setupRoutes();
        this.seedBalances();
    }
    setupMiddleware() {
        this.app.use((0, express_1.json)());
        this.app.use((req, res, next) => {
            console.log(`[HCM Mock] ${req.method} ${req.path}`);
            next();
        });
    }
    setupRoutes() {
        // Real-time balance sync endpoint
        this.app.post('/api/v1/balances/sync', (req, res) => {
            const { employeeId, locationId, balanceType, amount, source } = req.body;
            // Validate input
            if (!employeeId || !locationId || !balanceType || amount === undefined) {
                return res.status(400).json({
                    success: false,
                    errorCode: 'INVALID_INPUT',
                    message: 'Missing required fields',
                });
            }
            // Check for insufficient balance simulation
            const key = `${employeeId}:${locationId}:${balanceType}`;
            const currentBalance = this.balances.get(key) || 0;
            if (amount < 0) {
                return res.status(400).json({
                    success: false,
                    errorCode: 'INVALID_AMOUNT',
                    message: 'Amount must be positive',
                });
            }
            // Store updated balance
            this.balances.set(key, amount);
            console.log(`[HCM Mock] Balance updated: ${employeeId}/${locationId}/${balanceType} = ${amount}`);
            res.json({
                success: true,
                employeeId,
                locationId,
                balanceType,
                amount,
                timestamp: new Date().toISOString(),
            });
        });
        // Batch balance sync endpoint
        this.app.post('/api/v1/balances/batch', (req, res) => {
            const { balances } = req.body;
            if (!Array.isArray(balances)) {
                return res.status(400).json({
                    success: false,
                    errorCode: 'INVALID_INPUT',
                    message: 'Balances must be an array',
                });
            }
            const results = [];
            const errors = [];
            balances.forEach((balance, index) => {
                try {
                    const { employeeId, locationId, balanceType, amount } = balance;
                    if (!employeeId || !locationId || !balanceType || amount === undefined) {
                        errors.push({
                            index,
                            error: 'Missing required fields',
                            employeeId,
                        });
                        return;
                    }
                    if (amount < 0) {
                        errors.push({
                            index,
                            error: 'Amount must be positive',
                            employeeId,
                        });
                        return;
                    }
                    const key = `${employeeId}:${locationId}:${balanceType}`;
                    this.balances.set(key, amount);
                    results.push({ index, success: true });
                }
                catch (error) {
                    errors.push({
                        index,
                        error: error.message,
                    });
                }
            });
            console.log(`[HCM Mock] Batch sync: ${results.length} processed, ${errors.length} failed`);
            res.json({
                success: errors.length === 0,
                processed: results.length,
                failed: errors.length,
                results,
                errors,
            });
        });
        // Get balance endpoint (for verification)
        this.app.get('/api/v1/balances/:employeeId/:locationId/:balanceType', (req, res) => {
            const { employeeId, locationId, balanceType } = req.params;
            const key = `${employeeId}:${locationId}:${balanceType}`;
            const amount = this.balances.get(key) || 0;
            res.json({
                employeeId,
                locationId,
                balanceType,
                amount,
                timestamp: new Date().toISOString(),
            });
        });
        // Health check
        this.app.get('/health', (req, res) => {
            res.json({ status: 'ok', service: 'mock-hcm' });
        });
        // Simulate balance change (work anniversary bonus)
        this.app.post('/api/v1/balances/:employeeId/anniversary-bonus', (req, res) => {
            const { employeeId } = req.params;
            const { locationId, balanceType, bonus } = req.body;
            const key = `${employeeId}:${locationId}:${balanceType}`;
            const current = this.balances.get(key) || 0;
            const updated = current + bonus;
            this.balances.set(key, updated);
            console.log(`[HCM Mock] Anniversary bonus applied: ${employeeId} +${bonus} days`);
            res.json({
                success: true,
                previousBalance: current,
                bonusAmount: bonus,
                newBalance: updated,
            });
        });
    }
    seedBalances() {
        // Seed with some sample balances
        const sampleBalances = [
            { key: 'EMP001:NYC:vacation', value: 15 },
            { key: 'EMP001:NYC:sick', value: 10 },
            { key: 'EMP002:LA:vacation', value: 20 },
            { key: 'EMP002:LA:sick', value: 8 },
            { key: 'EMP003:CHI:vacation', value: 12 },
            { key: 'EMP003:CHI:sick', value: 6 },
        ];
        sampleBalances.forEach(({ key, value }) => {
            this.balances.set(key, value);
        });
        console.log(`[HCM Mock] Seeded ${sampleBalances.length} sample balances`);
    }
    start() {
        this.server = this.app.listen(this.port, () => {
            console.log(`✅ Mock HCM Server running on http://localhost:${this.port}`);
            console.log(`📚 Endpoints:`);
            console.log(`   POST   /api/v1/balances/sync              - Real-time sync`);
            console.log(`   POST   /api/v1/balances/batch             - Batch sync`);
            console.log(`   GET    /api/v1/balances/:emp/:loc/:type   - Get balance`);
            console.log(`   POST   /api/v1/balances/:emp/anniversary-bonus - Apply bonus`);
            console.log(`   GET    /health                             - Health check`);
        });
    }
    async stop() {
        if (!this.server) {
            return;
        }
        await new Promise((resolve, reject) => {
            this.server?.close((error) => {
                if (error) {
                    reject(error);
                    return;
                }
                resolve();
            });
        });
        this.server = undefined;
    }
    getApp() {
        return this.app;
    }
    getBalances() {
        return this.balances;
    }
}
exports.MockHcmServer = MockHcmServer;
// Run mock server if this file is executed directly
if (require.main === module) {
    const mockHcm = new MockHcmServer(parseInt(process.env.MOCK_HCM_PORT || '3001', 10));
    mockHcm.start();
}
exports.default = MockHcmServer;
//# sourceMappingURL=mock-hcm.server.js.map