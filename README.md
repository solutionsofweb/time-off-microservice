# Time-Off Microservice

A comprehensive backend microservice for managing employee time-off requests with real-time synchronization to Human Capital Management (HCM) systems. Built with NestJS, TypeORM, and SQLite.

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Configuration](#configuration)
- [Manual Verification Flow](#manual-verification-flow)
- [API Endpoints](#api-endpoints)
- [Database Schema](#database-schema)
- [Testing](#testing)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

---

## Overview

The Time-Off Microservice acts as a synchronization layer between ExampleHR and external HCM systems (e.g., Workday, SAP). It ensures:

- **Data Integrity**: Balances are validated in real-time against HCM
- **Resilience**: Graceful handling of HCM failures with caching
- **Audit Compliance**: Complete audit trail of all balance changes
- **Scalability**: Support for thousands of concurrent users

### Key Problems Solved

1. **Balance Divergence**: Detects and logs conflicts when local balances diverge from HCM
2. **Concurrent Updates**: Uses optimistic locking to prevent race conditions
3. **HCM Failures**: Falls back to cached data when HCM is unavailable
4. **Request Validation**: Prevents over-allocation of time-off

---

## Features

### Core Capabilities

✅ **Balance Management**

- Real-time balance retrieval from HCM
- Per-employee, per-location, per-type balance tracking
- Automatic conflict detection

✅ **Time-Off Requests**

- Draft → Pending → Approved/Rejected workflow
- Business day calculation
- Atomic balance deduction on approval

✅ **HCM Synchronization**

- Real-time endpoint for balance updates
- Batch sync for bulk operations
- Retry logic with exponential backoff
- Sync status monitoring

✅ **Audit & Compliance**

- Immutable audit trail for all changes
- Complete change history with metadata
- Regulatory compliance reporting

---

## Architecture

### High-Level Design

```
┌─────────────────────────────────────────────────────────────┐
│                  Client Applications                         │
│         (Employees, Managers, Web/Mobile App)               │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP/REST
┌────────────────────▼────────────────────────────────────────┐
│          Time-Off Microservice (NestJS)                      │
├──────────────────────────────────────────────────────────────┤
│  Controllers → Services → Repositories → Database            │
│  - Balance Service       - Balance Management               │
│  - Request Service       - Request Lifecycle                │
│  - HCM Integration       - Real-time Sync                   │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┼──────────────┐
        │            │              │
   ┌────▼──┐  ┌──────▼────┐  ┌─────▼──────┐
   │SQLite │  │ HCM API   │  │ Cache      │
   │       │  │ (External)│  │ (Redis)    │
   └────────  └───────────┘  └────────────┘
```

### Module Structure

```
src/
├── modules/
│   ├── balance/          # Balance management
│   │   ├── balance.service.ts
│   │   ├── balance.controller.ts
│   │   └── balance.module.ts
│   ├── request/          # Time-off requests
│   │   ├── request.service.ts
│   │   ├── request.controller.ts
│   │   └── request.module.ts
│   ├── hcm/              # HCM integration
│   │   ├── hcm-integration.service.ts
│   │   ├── hcm.controller.ts
│   │   └── hcm.module.ts
│   └── index.ts
├── database/
│   ├── entities/         # TypeORM entities
│   ├── migrations/       # Database migrations
│   └── seeders/          # Data seeders
├── common/
│   ├── filters/          # Exception filters
│   ├── guards/           # Auth guards
│   └── interceptors/     # Response interceptors
├── shared/
│   ├── dtos/             # Data transfer objects
│   ├── interfaces/       # TypeScript interfaces
│   ├── constants/        # App constants
│   └── utils/            # Utilities & helpers
├── config/               # Configuration files
├── app.module.ts         # Main app module
└── main.ts               # Entry point
```

---

## Quick Start

### Prerequisites

- Node.js v18+
- npm or yarn
- SQLite3 (included with npm package)

### Setup

1. **Clone the repository**

  ```bash
  git clone <repository-url>
  cd time-off
  ```

2. **Install dependencies**

  ```bash
  npm install --legacy-peer-deps
  ```

3. **Create the environment file**

  ```bash
  cp .env.example .env.local
  ```

4. **Use automatic local schema creation**

  ```bash
  # No manual migration step is required for local development.
  # The SQLite schema is created automatically on startup.
  ```

### Start the Servers

**Windows helper script**

```bash
start-dev.bat
```

**Linux/Mac helper script**

```bash
bash start-dev.sh
```

**Manual start**

Terminal 1 - Main service:

```bash
npm run start:dev
```

Terminal 2 - Mock HCM server:

```bash
node -r ts-node/register src/shared/utils/mock-hcm.server.ts
```

### Verify the Servers Are Running

- Main service root: `http://localhost:3000/`
- Swagger UI: `http://localhost:3000/api/docs`
- Mock HCM health: `http://localhost:3001/health`

Quick checks:

```bash
# Main service status
curl http://localhost:3000/

# Mock HCM health
curl http://localhost:3001/health
```

The main application runs on `http://localhost:3000` and the mock HCM runs on `http://localhost:3001`.

---

## Configuration

### Environment Variables

```env
# Application
NODE_ENV=development
APP_NAME=time-off-microservice
APP_PORT=3000
APP_DEBUG=true

# Database
DB_TYPE=sqlite
DB_PATH=./data/time-off.db
DB_SYNCHRONIZE=true
DB_LOGGING=true
DB_MIGRATIONS_RUN=false

# Authentication
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRATION=24h

# HCM Integration
HCM_API_BASE_URL=http://localhost:3001
HCM_API_TIMEOUT=5000
HCM_REAL_TIME_ENDPOINT=/api/v1/balances/sync
HCM_BATCH_ENDPOINT=/api/v1/balances/batch
HCM_API_KEY=hcm-api-key-123

# Logging
LOG_LEVEL=debug
LOG_FORMAT=combined

# CORS
CORS_ORIGIN=http://localhost:3000,http://localhost:3001
```

---

## Manual Verification Flow

Use the following sequence to verify the working request lifecycle from scratch after both servers are running.

### 1. Sync a Balance from HCM into the Main Service

This writes the balance into the mock HCM on port `3001` and persists the same balance locally in the main service on port `3000`.

```bash
curl -X POST http://localhost:3000/api/v1/hcm/sync/real-time \
  -H "Content-Type: application/json" \
  -d '{
    "employeeId": "EMP001",
    "locationId": "NYC",
    "balanceType": "vacation",
    "amount": 15,
    "source": "year_start"
  }'
```

### 2. Verify the HCM Value on Port 3001

```bash
curl http://localhost:3001/api/v1/balances/EMP001/NYC/vacation
```

### 3. Verify the Local Value on Port 3000

```bash
curl -X GET http://localhost:3000/api/v1/balances/EMP001 \
  -H "Authorization: Bearer token-not-required-in-dev"
```

### 4. Create a Time-Off Request

```bash
curl -X POST http://localhost:3000/api/v1/requests \
  -H "Content-Type: application/json" \
  -d '{
    "employeeId": "EMP001",
    "startDate": "2026-06-01",
    "endDate": "2026-06-05",
    "balanceType": "vacation",
    "locationId": "NYC",
    "notes": "Summer vacation"
  }'
```

Save the returned request `id` for the next two steps.

### 5. Submit the Request for Approval

Replace `<REQUEST_ID>` with the value returned by the create request call.

```bash
curl -X PUT http://localhost:3000/api/v1/requests/<REQUEST_ID>/submit
```

### 6. Approve the Request

```bash
curl -X PUT http://localhost:3000/api/v1/requests/<REQUEST_ID>/approve \
  -H "Content-Type: application/json" \
  -d '{
    "managerId": "MGR001",
    "notes": "Approved"
  }'
```

### 7. Verify the Deducted Balance on Port 3000

```bash
curl -X GET http://localhost:3000/api/v1/balances/EMP001 \
  -H "Authorization: Bearer token-not-required-in-dev"
```

### 8. Verify the Deducted Balance on Port 3001

```bash
curl http://localhost:3001/api/v1/balances/EMP001/NYC/vacation
```

### 9. Verify the Request List

```bash
curl "http://localhost:3000/api/v1/requests?employeeId=EMP001&status=approved"
```

### 10. Optional Audit and Sync Checks

```bash
# Sync status overview
curl http://localhost:3000/api/v1/hcm/sync/status

# Sync logs
curl "http://localhost:3000/api/v1/audit/sync-logs?skip=0&take=20"
```

If you want balance audit history, use the `balanceId` returned by the sync or balance lookup response:

```bash
curl http://localhost:3000/api/v1/audit/balance-history/<BALANCE_ID>
```

---

## API Endpoints

### Base URL

```
http://localhost:3000/api/v1
```

### Service Verification Endpoints

#### GET `/`

Service status endpoint for quick runtime verification.

#### GET `/api/docs`

Swagger UI for interactive API exploration.

#### GET `http://localhost:3001/health`

Mock HCM health endpoint.

### Authentication

All endpoints require a Bearer token in the `Authorization` header:

```
Authorization: Bearer <JWT_TOKEN>
```

### Balance Endpoints

#### GET `/balances/:employeeId`

Retrieve all balances for an employee across all locations.

**Response:**

```json
{
  "employeeId": "EMP001",
  "balances": [
    {
      "employeeId": "EMP001",
      "locationId": "NYC",
      "balanceType": "vacation",
      "amount": 15,
      "lastSyncedAt": "2026-05-12T10:30:00.000Z",
      "lastSyncSource": "HCM"
    }
  ],
  "meta": {
    "fetchedAt": "2026-05-12T10:35:00.000Z",
    "source": "HCM"
  }
}
```

#### GET `/balances/:employeeId/:locationId`

Retrieve balances for an employee at a specific location.

### Request Endpoints

#### POST `/requests`

Create a new time-off request.

**Request:**

```json
{
  "employeeId": "EMP001",
  "startDate": "2026-06-01",
  "endDate": "2026-06-05",
  "balanceType": "vacation",
  "locationId": "NYC",
  "notes": "Summer vacation"
}
```

**Response:**

```json
{
  "id": "uuid-of-request",
  "status": "draft",
  "message": "Request created successfully"
}
```

#### PUT `/requests/:requestId/submit`

Submit a draft request for approval.

**Response:**

```json
{
  "id": "uuid-of-request",
  "status": "pending_approval",
  "message": "Request submitted for approval"
}
```

#### PUT `/requests/:requestId/approve`

Approve a time-off request (manager action).

**Request:**

```json
{
  "managerId": "MGR001",
  "notes": "Approved"
}
```

**Response:**

```json
{
  "id": "uuid-of-request",
  "status": "approved",
  "daysRequested": 4,
  "message": "Request approved successfully"
}
```

#### PUT `/requests/:requestId/reject`

Reject a time-off request.

**Request:**

```json
{
  "managerId": "MGR001",
  "reason": "Insufficient coverage"
}
```

#### GET `/requests?employeeId=:id&status=:status`

Retrieve requests filtered by employee and status.

### Audit Endpoints

#### GET `/audit/balance-history/:balanceId`

Retrieve audit history for a balance.

#### GET `/audit/sync-logs?skip=0&take=20`

Retrieve recent HCM sync logs.

### HCM Integration Endpoints

#### POST `/hcm/sync/real-time`

Sync a single balance update from HCM in real-time.

**Request:**

```json
{
  "employeeId": "EMP001",
  "locationId": "NYC",
  "balanceType": "vacation",
  "amount": 15,
  "source": "year_start"
}
```

**Response:**

```json
{
  "success": true,
  "balanceId": "uuid-of-balance",
  "newBalance": 15,
  "message": "Balance synced successfully"
}
```

#### POST `/hcm/sync/batch`

Sync multiple balance updates in batch.

**Request:**

```json
{
  "balances": [
    {
      "employeeId": "EMP001",
      "locationId": "NYC",
      "balanceType": "vacation",
      "amount": 15
    },
    {
      "employeeId": "EMP002",
      "locationId": "LA",
      "balanceType": "sick",
      "amount": 8
    }
  ]
}
```

**Response:**

```json
{
  "processed": 2,
  "failed": 0,
  "errors": []
}
```

#### GET `/hcm/sync/status`

Get current HCM sync status.

**Response:**

```json
{
  "lastSyncTime": "2026-05-12T10:30:00.000Z",
  "pendingUpdates": 0,
  "failedUpdates": 2
}
```

---

## Database Schema

### TimeOffBalance

Stores current balance for each employee-location-type combination.

| Column         | Type          | Notes                          |
| -------------- | ------------- | ------------------------------ |
| id             | UUID          | Primary key                    |
| employeeId     | VARCHAR(50)   | Employee identifier            |
| locationId     | VARCHAR(50)   | Office location                |
| balanceType    | VARCHAR(50)   | vacation, sick, personal, etc. |
| amount         | DECIMAL(10,2) | Current balance in days        |
| lastSyncedAt   | TIMESTAMP     | Last HCM sync time             |
| lastSyncSource | VARCHAR(20)   | HCM or LOCAL                   |
| version        | INTEGER       | For optimistic locking         |
| createdAt      | TIMESTAMP     | Record creation time           |
| updatedAt      | TIMESTAMP     | Last update time               |

**Unique Constraint:** (employeeId, locationId, balanceType)

### TimeOffRequest

Tracks time-off requests through their lifecycle.

| Column        | Type          | Notes                                                  |
| ------------- | ------------- | ------------------------------------------------------ |
| id            | UUID          | Primary key                                            |
| employeeId    | VARCHAR(50)   | Employee requesting time-off                           |
| startDate     | DATE          | Request start date                                     |
| endDate       | DATE          | Request end date                                       |
| balanceType   | VARCHAR(50)   | Type of time-off                                       |
| status        | VARCHAR(20)   | draft, pending_approval, approved, rejected, cancelled |
| approvedBy    | VARCHAR(50)   | Manager ID if approved                                 |
| daysRequested | DECIMAL(10,2) | Calculated business days                               |
| isHcmApproved | BOOLEAN       | Whether HCM confirmed deduction                        |

### BalanceAuditTrail

Immutable log of all balance changes.

| Column         | Type          | Notes                         |
| -------------- | ------------- | ----------------------------- |
| id             | UUID          | Primary key                   |
| balanceId      | UUID          | Foreign key to TimeOffBalance |
| employeeId     | VARCHAR(50)   | For faster queries            |
| previousAmount | DECIMAL(10,2) | Amount before change          |
| newAmount      | DECIMAL(10,2) | Amount after change           |
| changeAmount   | DECIMAL(10,2) | Change delta                  |
| changeReason   | VARCHAR(50)   | Reason for change             |
| sourceSystem   | VARCHAR(20)   | ExampleHR or HCM              |
| actorId        | VARCHAR(50)   | User/system making change     |
| metadata       | TEXT          | JSON additional context       |
| createdAt      | TIMESTAMP     | Change timestamp              |

### BalanceConflict

Tracks balance divergence between local and HCM.

| Column             | Type          | Notes                             |
| ------------------ | ------------- | --------------------------------- |
| id                 | UUID          | Primary key                       |
| balanceId          | UUID          | Foreign key to TimeOffBalance     |
| localAmount        | DECIMAL(10,2) | Amount in our database            |
| hcmAmount          | DECIMAL(10,2) | Amount in HCM                     |
| status             | VARCHAR(20)   | pending_review, resolved, ignored |
| conflictDetectedAt | TIMESTAMP     | When detected                     |
| resolvedAt         | TIMESTAMP     | When resolved                     |

### SyncLog

Track all HCM sync operations.

| Column           | Type        | Notes                             |
| ---------------- | ----------- | --------------------------------- |
| id               | UUID        | Primary key                       |
| syncType         | VARCHAR(20) | real_time or batch                |
| employeeId       | VARCHAR(50) | Nullable for batch syncs          |
| status           | VARCHAR(20) | success, partial_failure, failure |
| recordsProcessed | INTEGER     | Successfully processed            |
| recordsFailed    | INTEGER     | Failed records                    |
| startedAt        | TIMESTAMP   | Operation start                   |
| completedAt      | TIMESTAMP   | Operation end                     |
| durationMs       | INTEGER     | Duration in milliseconds          |

---

## Testing

The automated tests are self-contained. They start an in-memory SQLite database and an isolated mock HCM server on port `3002`, so you do not need the local development servers on ports `3000` and `3001` running before executing them.

### Recommended Verification Order

### 1. Run the Default Test Command

```bash
npm test -- --runInBand
```

### 2. Run the E2E Suite Explicitly

```bash
npm run test:e2e -- --runInBand
```

### 3. Generate Coverage Report

```bash
npm run test:cov -- --runInBand
```

### 4. Run Tests in Watch Mode

```bash
npm run test:watch
```

### How to Verify a Successful Run

- Look for `Test Suites: 1 passed, 1 total`
- Look for `Tests: 12 passed, 12 total`
- Confirm there are no failed assertions or uncaught exceptions
- Confirm a coverage summary table is printed after `npm run test:cov`
- Open `./coverage/lcov-report/index.html` after the coverage run for the HTML report

### Test Coverage Target

- **Minimum:** 80% code coverage
- **Target:** 90%+ code coverage

### Current Automated Test Scenarios

1. **Balance Management**
   - ✅ Retrieve employee balances

2. **Request Lifecycle**
   - ✅ Create request (draft)
   - ✅ Submit for approval after HCM validation
   - ✅ Approve request and deduct both local and HCM balances
   - ✅ Retrieve requests with updated approval state

3. **HCM Sync**
   - ✅ Real-time single balance sync
   - ✅ Batch sync with partial failure handling
   - ✅ Sync status monitoring

4. **Audit and Defensive Behavior**
   - ✅ Expose balance audit history
   - ✅ Expose sync logs
   - ✅ Detect and count balance conflicts

---

## Mock HCM Server

For development and testing, a mock HCM server is included:

### Start Mock Server

```bash
node -r ts-node/register src/shared/utils/mock-hcm.server.ts
```

Runs on `http://localhost:3001`

### Mock Endpoints

```
POST   /api/v1/balances/sync              - Real-time sync
POST   /api/v1/balances/batch             - Batch sync
GET    /api/v1/balances/:emp/:loc/:type   - Get balance
POST   /api/v1/balances/:emp/anniversary-bonus - Apply work anniversary bonus
GET    /health                             - Health check
```

### Example Usage

```bash
# Real-time sync
curl -X POST http://localhost:3001/api/v1/balances/sync \
  -H "Content-Type: application/json" \
  -d '{
    "employeeId": "EMP001",
    "locationId": "NYC",
    "balanceType": "vacation",
    "amount": 15,
    "source": "year_start"
  }'

# Batch sync
curl -X POST http://localhost:3001/api/v1/balances/batch \
  -H "Content-Type: application/json" \
  -d '{
    "balances": [
      {
        "employeeId": "EMP001",
        "locationId": "NYC",
        "balanceType": "vacation",
        "amount": 15
      }
    ]
  }'

# Apply anniversary bonus
curl -X POST http://localhost:3001/api/v1/balances/EMP001/anniversary-bonus \
  -H "Content-Type: application/json" \
  -d '{
    "locationId": "NYC",
    "balanceType": "vacation",
    "bonus": 5
  }'
```

---

## Deployment

### Docker Build

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --legacy-peer-deps --only=production

COPY dist ./dist

EXPOSE 3000

CMD ["node", "dist/main.js"]
```

Build and run:

```bash
docker build -t time-off-microservice:1.0.0 .
docker run -p 3000:3000 \
  -e HCM_API_BASE_URL=http://host.docker.internal:3001 \
  time-off-microservice:1.0.0
```

### Production Checklist

- [ ] Change `JWT_SECRET` to a secure value
- [ ] Set `NODE_ENV=production`
- [ ] Enable database encryption at rest
- [ ] Setup database backups (daily minimum)
- [ ] Configure monitoring and alerts
- [ ] Setup log aggregation
- [ ] Test disaster recovery procedures
- [ ] Configure CORS for production domains
- [ ] Setup rate limiting
- [ ] Enable HTTPS/TLS

---

## Troubleshooting

### Common Issues

#### "Balance not found" Error

**Solution:** Ensure the balance exists before approving requests. Use HCM sync endpoints to create balances first.

#### "HCM API unreachable"

**Solution:** Check HCM_API_BASE_URL in environment. Verify network connectivity. Check if mock HCM server is running for development.

#### Database Locked Error

**Solution:** Check for multiple concurrent writers. Ensure only one instance of the app is running. Consider upgrading to PostgreSQL for production.

#### Insufficient balance despite showing available balance

**Solution:** This indicates a race condition. Verify balance one more time before approval. The approval endpoint should be atomic and idempotent.

### Debug Logging

Enable debug logging:

```env
LOG_LEVEL=debug
APP_DEBUG=true
DB_LOGGING=true
```

Check logs:

```bash
tail -f logs/app.log
```

---

## Performance Optimization

### Caching Strategy

- **Hot balances:** Cache employee balances in Redis for 5 minutes
- **Sync status:** Cache for 1 minute
- **Invalidate on:** Balance change, HCM sync, approval/rejection

### Database Indexing

Recommended indexes (auto-created):

```sql
CREATE UNIQUE INDEX idx_balance_employee_location_type
  ON time_off_balances(employeeId, locationId, balanceType);

CREATE INDEX idx_request_employee_status
  ON time_off_requests(employeeId, status);

CREATE INDEX idx_audit_employee_date
  ON balance_audit_trails(employeeId, createdAt DESC);
```

### Query Optimization

- Use pagination: `skip` and `take` parameters
- Batch fetch operations
- Avoid N+1 queries
- Use eager loading for related entities

---

## License

MIT

---

## Support

For issues and questions:

- 📚 Technical requirements: `./TRD.md`
- 📚 API documentation: `http://localhost:3000/api/docs`
- 🐛 Issues: GitHub Issues
- 💬 Discussions: GitHub Discussions

---

**Last Updated:** May 12, 2026  
**Version:** 1.0.0
