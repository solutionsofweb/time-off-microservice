import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import {
  TimeOffBalance,
  TimeOffRequest,
  BalanceAuditTrail,
  BalanceConflict,
  SyncLog,
} from '@database/entities';
import { AuditModule } from '@modules/audit/audit.module';
import { BalanceModule } from '@modules/balance/balance.module';
import { RequestModule } from '@modules/request/request.module';
import { HcmModule } from '@modules/hcm/hcm.module';
import { AllExceptionsFilter } from '@common/filters/all-exceptions.filter';
import { ValidationPipe } from '@nestjs/common';
import MockHcmServer from '@shared/utils/mock-hcm.server';

describe('Time-Off Microservice E2E (e2e)', () => {
  let app: INestApplication;
  let mockHcmServer: MockHcmServer;

  beforeAll(async () => {
    process.env.HCM_API_BASE_URL = 'http://localhost:3002';
    mockHcmServer = new MockHcmServer(3002);
    mockHcmServer.start();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: ['.env.test'],
        }),
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [TimeOffBalance, TimeOffRequest, BalanceAuditTrail, BalanceConflict, SyncLog],
          synchronize: true,
          logging: false,
        }),
        TypeOrmModule.forFeature([
          TimeOffBalance,
          TimeOffRequest,
          BalanceAuditTrail,
          BalanceConflict,
          SyncLog,
        ]),
        AuditModule,
        BalanceModule,
        RequestModule,
        HcmModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true }));
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await mockHcmServer.stop();
  });

  describe('Balance Management (GET /api/v1/balances)', () => {
    it('should retrieve employee balances', async () => {
      const response = await request(app.getHttpServer()).get('/api/v1/balances/EMP001');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('employeeId');
      expect(response.body).toHaveProperty('balances');
      expect(response.body).toHaveProperty('meta');
    });
  });

  describe('Time-Off Request Lifecycle', () => {
    const employeeId = 'EMP100';
    const locationId = 'NYC';
    const balanceType = 'vacation';
    let requestId: string;
    let balanceId: string;

    it('should sync an initial balance for the request flow', async () => {
      const response = await request(app.getHttpServer()).post('/api/v1/hcm/sync/real-time').send({
        employeeId,
        locationId,
        balanceType,
        amount: 10,
        source: 'year_start',
      });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      balanceId = response.body.balanceId;
      expect(mockHcmServer.getBalances().get(`${employeeId}:${locationId}:${balanceType}`)).toBe(10);
    });

    it('should create a new time-off request', async () => {
      const response = await request(app.getHttpServer()).post('/api/v1/requests').send({
        employeeId,
        startDate: '2026-06-01',
        endDate: '2026-06-03',
        balanceType,
        locationId,
        notes: 'Summer vacation',
      });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.status).toBe('draft');
      requestId = response.body.id;
    });

    it('should submit the request after validating against HCM', async () => {
      const response = await request(app.getHttpServer()).put(`/api/v1/requests/${requestId}/submit`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('pending_approval');
    });

    it('should approve the request and deduct both local and HCM balances', async () => {
      const response = await request(app.getHttpServer())
        .put(`/api/v1/requests/${requestId}/approve`)
        .send({
          managerId: 'MGR001',
          notes: 'Approved for vacation',
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('approved');
      expect(response.body.daysRequested).toBe(3);

      const balancesResponse = await request(app.getHttpServer())
        .get(`/api/v1/balances/${employeeId}`)
        .set('Authorization', 'Bearer token-not-required-in-dev');

      expect(balancesResponse.status).toBe(200);
      expect(balancesResponse.body.balances[0].amount).toBe(7);
      expect(mockHcmServer.getBalances().get(`${employeeId}:${locationId}:${balanceType}`)).toBe(7);
    });

    it('should retrieve requests for employee', async () => {
      const response = await request(app.getHttpServer()).get(
        `/api/v1/requests?employeeId=${employeeId}`,
      );

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('pagination');
      expect(response.body.data[0].status).toBe('approved');
    });

    it('should expose audit history for the approved request balance', async () => {
      const response = await request(app.getHttpServer()).get(
        `/api/v1/audit/balance-history/${balanceId}`,
      );

      expect(response.status).toBe(200);
      expect(response.body.history.length).toBeGreaterThanOrEqual(2);
      expect(response.body.history.some((entry: { changeReason: string }) => entry.changeReason === 'hcm_sync')).toBe(true);
      expect(
        response.body.history.some(
          (entry: { changeReason: string }) => entry.changeReason === 'request_approval',
        ),
      ).toBe(true);
    });

    it('should expose sync logs through the audit API', async () => {
      const response = await request(app.getHttpServer()).get('/api/v1/audit/sync-logs');

      expect(response.status).toBe(200);
      expect(response.body.logs.length).toBeGreaterThan(0);
      expect(response.body).toHaveProperty('pagination');
    });
  });

  describe('HCM Integration (POST /api/v1/hcm/sync)', () => {
    it('should handle real-time balance sync', async () => {
      const response = await request(app.getHttpServer()).post('/api/v1/hcm/sync/real-time').send({
        employeeId: 'EMP001',
        locationId: 'NYC',
        balanceType: 'vacation',
        amount: 10,
        source: 'year_start',
      });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success');
    });

    it('should only persist batch rows accepted by HCM', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/hcm/sync/batch')
        .send({
          balances: [
            {
              employeeId: 'EMP200',
              locationId: 'NYC',
              balanceType: 'vacation',
              amount: 15,
            },
            {
              employeeId: 'EMP201',
              locationId: 'LA',
              balanceType: 'sick',
              amount: -5,
            },
          ],
        });

      expect(response.status).toBe(200);
      expect(response.body.processed).toBe(1);
      expect(response.body.failed).toBe(1);

      const successfulBalanceResponse = await request(app.getHttpServer())
        .get('/api/v1/balances/EMP200')
        .set('Authorization', 'Bearer token-not-required-in-dev');
      const failedBalanceResponse = await request(app.getHttpServer())
        .get('/api/v1/balances/EMP201')
        .set('Authorization', 'Bearer token-not-required-in-dev');

      expect(successfulBalanceResponse.body.balances).toHaveLength(1);
      expect(successfulBalanceResponse.body.balances[0].amount).toBe(15);
      expect(failedBalanceResponse.body.balances).toHaveLength(0);
    });

    it('should record a conflict when HCM sends a different amount for an existing local balance', async () => {
      const employeeId = 'EMP300';

      const firstSync = await request(app.getHttpServer()).post('/api/v1/hcm/sync/real-time').send({
        employeeId,
        locationId: 'NYC',
        balanceType: 'vacation',
        amount: 10,
        source: 'year_start',
      });

      const secondSync = await request(app.getHttpServer()).post('/api/v1/hcm/sync/real-time').send({
        employeeId,
        locationId: 'NYC',
        balanceType: 'vacation',
        amount: 15,
        source: 'adjustment',
      });

      expect(firstSync.status).toBe(200);
      expect(secondSync.status).toBe(200);
    });

    it('should retrieve sync status', async () => {
      const response = await request(app.getHttpServer()).get('/api/v1/hcm/sync/status');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('lastSyncTime');
      expect(response.body).toHaveProperty('pendingUpdates');
      expect(response.body.conflicts).toBeGreaterThan(0);
    });
  });
});
