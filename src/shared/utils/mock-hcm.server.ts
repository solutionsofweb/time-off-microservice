import { Server } from 'http';
import express, { Express, Request, Response, json } from 'express';

/**
 * Mock HCM Server
 * Simulates an HCM API with balance management endpoints
 * Used for testing and development
 */
export class MockHcmServer {
  private app: Express;
  private balances: Map<string, any> = new Map();
  private port: number;
  private server?: Server;

  constructor(port = 3001) {
    this.port = port;
    this.app = express();
    this.setupMiddleware();
    this.setupRoutes();
    this.seedBalances();
  }

  private setupMiddleware(): void {
    this.app.use(json());
    this.app.use((req: Request, res: Response, next) => {
      console.log(`[HCM Mock] ${req.method} ${req.path}`);
      next();
    });
  }

  private setupRoutes(): void {
    // Real-time balance sync endpoint
    this.app.post('/api/v1/balances/sync', (req: Request, res: Response) => {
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

      console.log(
        `[HCM Mock] Balance updated: ${employeeId}/${locationId}/${balanceType} = ${amount}`,
      );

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
    this.app.post('/api/v1/balances/batch', (req: Request, res: Response) => {
      const { balances } = req.body;

      if (!Array.isArray(balances)) {
        return res.status(400).json({
          success: false,
          errorCode: 'INVALID_INPUT',
          message: 'Balances must be an array',
        });
      }

      const results: Array<{ index: number; success: boolean }> = [];
      const errors: Array<{ index: number; error: string; employeeId?: string }> = [];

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
        } catch (error: any) {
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
    this.app.get(
      '/api/v1/balances/:employeeId/:locationId/:balanceType',
      (req: Request, res: Response) => {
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
      },
    );

    // Health check
    this.app.get('/health', (req: Request, res: Response) => {
      res.json({ status: 'ok', service: 'mock-hcm' });
    });

    // Simulate balance change (work anniversary bonus)
    this.app.post(
      '/api/v1/balances/:employeeId/anniversary-bonus',
      (req: Request, res: Response) => {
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
      },
    );
  }

  private seedBalances(): void {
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

  public start(): void {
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

  public async stop(): Promise<void> {
    if (!this.server) {
      return;
    }

    await new Promise<void>((resolve, reject) => {
      this.server?.close((error?: Error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });

    this.server = undefined;
  }

  public getApp(): Express {
    return this.app;
  }

  public getBalances(): Map<string, any> {
    return this.balances;
  }
}

// Run mock server if this file is executed directly
if (require.main === module) {
  const mockHcm = new MockHcmServer(parseInt(process.env.MOCK_HCM_PORT || '3001', 10));
  mockHcm.start();
}

export default MockHcmServer;
