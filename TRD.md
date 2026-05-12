# Technical Requirement Document (TRD)

## Time-Off Microservice with HCM Balance Synchronization

**Document Version:** 1.0  
**Date:** May 12, 2026  
**Author:** Engineering Team  
**Status:** Approved

---

## Executive Summary

The Time-Off Microservice is a backend solution designed to manage employee time-off requests while maintaining real-time balance synchronization with external Human Capital Management (HCM) systems (e.g., Workday, SAP). The service acts as a transaction layer between employees/managers and the HCM system, ensuring data consistency, audit compliance, and responsive user experiences.

---

## 1. Problem Statement

### 1.1 Core Challenge

ExampleHR's time-off module must remain synchronized with the HCM system, which is the "Source of Truth." However, balance data can change in multiple independent systems:

- **ExampleHR Changes**: Employee submits time-off requests (2-day deduction from 10-day balance)
- **HCM Changes**: Work anniversary bonus (+5 days), year-start refresh, administrative adjustments
- **Consistency Risk**: Without proper synchronization, employees may request time off that doesn't exist in HCM
- **User Impact**: Managers make decisions on stale data; employees see inaccurate balances

### 1.2 Specific Scenarios

1. **Race Condition**: Employee requests 2 days while HCM simultaneously deducts 3 days for unpaid leave
2. **HCM API Failures**: Service must gracefully handle HCM timeouts or validation errors
3. **Distributed Updates**: Multiple systems modifying balances independently (no guaranteed ordering)
4. **Balance Dimensions**: Time-off types vary by location (e.g., "Vacation days for NYC" vs. "Vacation days for London")

---

## 2. Goals & Objectives

### 2.1 Primary Goals

- **Data Integrity**: Prevent over-allocation of time-off; always validate against HCM before approval
- **Real-time Sync**: Expose HCM balances to employees/managers with minimal latency (<1s typical)
- **Resilience**: Handle HCM failures defensively; maintain local consistency even during outages
- **Audit Trail**: Record all balance changes with timestamps, source (ExampleHR vs HCM), and user actions
- **Scalability**: Support thousands of concurrent balance checks and request submissions

### 2.2 Non-Goals

- Replacing the HCM system
- Managing complex leave policies (policies remain in HCM)
- Multi-tenant isolation (single-tenant deployment assumed)
- Real-time balance notifications (future enhancement)

---

## 3. User Personas & Workflows

### 3.1 Employee

**Goal**: Check available balance and submit time-off requests with confidence

**Workflow**:

1. View current balance (from HCM via ExampleHR)
2. Submit request for dates within balance limits
3. Receive confirmation or error (e.g., insufficient balance)
4. Track request status (pending/approved/rejected)

**Acceptance Criteria**:

- Balance reflects latest HCM data (updated within 5 minutes)
- Immediate feedback on request submission
- Request cannot exceed validated balance

### 3.2 Manager

**Goal**: Approve requests knowing data is valid and complete

**Workflow**:

1. Review pending requests with employee details and current balance
2. Approve/reject with optional notes
3. See historical decisions and audit trail

**Acceptance Criteria**:

- Balance shown is current (within 1 minute of HCM)
- Cannot approve if insufficient balance
- All decisions logged with timestamp and manager ID

### 3.3 HCM System Administrator

**Goal**: Ensure ExampleHR reflects accurate balances without manual intervention

**Workflow**:

1. Push balance updates via real-time API (e.g., work anniversary bonus)
2. Perform batch corrections via endpoint
3. Monitor sync health and conflict logs

**Acceptance Criteria**:

- Real-time API response time <100ms
- Batch endpoint handles 10k+ employees per request
- Conflict resolution logged with details

---

## 4. Detailed Requirements

### 4.1 Functional Requirements

#### 4.1.1 Balance Management

| Req ID | Description                         | Priority | Acceptance Criteria                                             |
| ------ | ----------------------------------- | -------- | --------------------------------------------------------------- |
| FR-1.1 | Get current balance for employee    | CRITICAL | REST/GraphQL endpoint returns balance per location within 500ms |
| FR-1.2 | Sync balance from HCM real-time API | CRITICAL | Receives and stores balance updates with conflict detection     |
| FR-1.3 | Batch sync balances from HCM        | HIGH     | Processes complete balance corpus; idempotent operations        |
| FR-1.4 | Track balance history               | HIGH     | Maintains audit trail of all balance changes with timestamps    |

#### 4.1.2 Time-Off Request Lifecycle

| Req ID | Description                       | Priority | Acceptance Criteria                                                     |
| ------ | --------------------------------- | -------- | ----------------------------------------------------------------------- |
| FR-2.1 | Submit time-off request           | CRITICAL | Validates balance in real-time; atomically reserves balance if approved |
| FR-2.2 | Approve time-off request          | CRITICAL | Requires balance validation; deducts from HCM (via batch or real-time)  |
| FR-2.3 | Reject time-off request           | HIGH     | Restores balance if previously reserved                                 |
| FR-2.4 | Cancel approved request           | MEDIUM   | Reverses deduction; updates HCM if possible                             |
| FR-2.5 | List requests by employee/manager | MEDIUM   | Filter by status, date range, request type                              |

#### 4.1.3 HCM Integration

| Req ID | Description                     | Priority | Acceptance Criteria                                                    |
| ------ | ------------------------------- | -------- | ---------------------------------------------------------------------- |
| FR-3.1 | Real-time balance sync endpoint | CRITICAL | Accept POST with employeeId, locationId, balanceType, amount           |
| FR-3.2 | Real-time update error handling | CRITICAL | Return error codes for invalid dimensions, insufficient balance        |
| FR-3.3 | Batch balance sync endpoint     | HIGH     | Accept POST with array of balance updates; return results per employee |
| FR-3.4 | Conflict resolution strategy    | HIGH     | Detect conflicts when HCM balance diverges; log and escalate           |
| FR-3.5 | Sync status monitoring          | MEDIUM   | Expose endpoint for last sync time, pending updates, error counts      |

#### 4.1.4 Defensive Mechanisms

| Req ID | Description                       | Priority | Acceptance Criteria                                                                     |
| ------ | --------------------------------- | -------- | --------------------------------------------------------------------------------------- |
| FR-4.1 | Local balance cache               | HIGH     | Cache HCM balances; use cache if HCM API unavailable (with TTL)                         |
| FR-4.2 | Request queuing during HCM outage | MEDIUM   | Queue requests; retry when HCM recovers; notify user of delay                           |
| FR-4.3 | Conflict detection                | HIGH     | Detect when local balance diverges from HCM; prevent approvals if conflict              |
| FR-4.4 | Graceful degradation              | MEDIUM   | Return cached data with "stale" flag if HCM unavailable; prevent requests during outage |

### 4.2 Non-Functional Requirements

#### 4.2.1 Performance

- **Balance Check**: <500ms (p95)
- **Request Submission**: <1s (p95)
- **Request Approval**: <2s (p95)
- **Real-time HCM Sync**: <100ms (p95)
- **Batch Sync (10k employees)**: <30s (p95)

#### 4.2.2 Reliability & Availability

- **Uptime**: 99.5% (target)
- **Recovery Time Objective (RTO)**: 15 minutes post-failure
- **Recovery Point Objective (RPO)**: 5 minutes (acceptable data loss)
- **Data Consistency**: Strong consistency for balance operations
- **Audit Trail Retention**: Minimum 3 years

#### 4.2.3 Security

- **Authentication**: OAuth2 / JWT bearer tokens
- **Authorization**: Role-based (employee, manager, admin)
- **Encryption**: TLS 1.2+ for all API calls; AES-256 for sensitive data at rest
- **Audit Logging**: All balance changes logged with actor, timestamp, action
- **Input Validation**: Strict validation of all inputs; reject invalid dimensions early

#### 4.2.4 Scalability

- **Throughput**: Support 1000+ concurrent users
- **Storage**: Horizontal scaling via database replication
- **Balance Checks**: Redis caching layer for hot balances
- **Batch Operations**: Async processing; message queue for HCM batch updates

---

## 5. Technical Architecture

### 5.1 High-Level Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                     Clients                                   │
│        (Employees, Managers, Web/Mobile App)                 │
└────────────────────┬─────────────────────────────────────────┘
                     │ (REST/GraphQL)
┌────────────────────▼─────────────────────────────────────────┐
│        Time-Off Microservice (NestJS)                         │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Controllers & GraphQL Resolvers                       │   │
│  │ - Balance endpoints                                   │   │
│  │ - Request lifecycle endpoints                         │   │
│  │ - HCM sync endpoints                                  │   │
│  └──────────────────────────────────────────────────────┘   │
│                         │                                     │
│  ┌──────────────────────▼──────────────────────────────┐   │
│  │ Services & Business Logic                            │   │
│  │ - BalanceService                                      │   │
│  │ - RequestService                                      │   │
│  │ - HCMIntegrationService                               │   │
│  │ - ConflictResolutionService                           │   │
│  │ - AuditService                                        │   │
│  └──────────────────────────────────────────────────────┘   │
│                         │                                     │
│  ┌──────────────────────▼──────────────────────────────┐   │
│  │ Data Access Layer (TypeORM)                          │   │
│  │ - Repositories                                        │   │
│  │ - Query builders                                      │   │
│  └──────────────────────────────────────────────────────┘   │
│                         │                                     │
│  ┌──────────────────────▼──────────────────────────────┐   │
│  │ Cache Layer (Redis - Optional)                       │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────┬─────────────────────────────────────────┘
                      │
        ┌─────────────┼──────────────┐
        │             │              │
┌───────▼────┐  ┌────▼──────┐  ┌───▼─────────┐
│  SQLite    │  │ HCM API   │  │ Queue       │
│  Database  │  │ (Real-time│  │ (Outage     │
│            │  │ + Batch)  │  │ handling)   │
└────────────┘  └───────────┘  └─────────────┘
```

### 5.2 Data Model

```
TimeOffBalance
├─ id (PK)
├─ employeeId (FK)
├─ locationId
├─ balanceType (e.g., "vacation", "sick", "personal")
├─ amount (current balance)
├─ lastSyncedAt (timestamp)
├─ lastSyncSource ("HCM" | "LOCAL")
├─ version (optimistic lock version)
├─ createdAt
├─ updatedAt

TimeOffRequest
├─ id (PK)
├─ employeeId (FK)
├─ startDate
├─ endDate
├─ balanceType
├─ status ("draft" | "pending_approval" | "approved" | "rejected" | "cancelled")
├─ requestedBy (employee ID)
├─ approvedBy (manager ID, nullable)
├─ approvalNotes
├─ createdAt
├─ updatedAt

BalanceAuditTrail
├─ id (PK)
├─ balanceId (FK)
├─ employeeId
├─ locationId
├─ previousAmount
├─ newAmount
├─ changeReason ("request_approval" | "hcm_sync" | "manual_adjustment")
├─ sourceSystem ("ExampleHR" | "HCM")
├─ actorId (user/system that made change)
├─ metadata (JSON: additional context)
├─ createdAt

SyncLog
├─ id (PK)
├─ syncType ("real_time" | "batch")
├─ employeeId (nullable for batch)
├─ status ("success" | "partial_failure" | "failure")
├─ errorMessage
├─ recordsProcessed
├─ recordsFailed
├─ startedAt
├─ completedAt

BalanceConflict
├─ id (PK)
├─ balanceId (FK)
├─ localAmount
├─ hcmAmount
├─ conflictDetectedAt
├─ status ("pending_review" | "resolved")
├─ resolutionNotes
├─ resolvedAt (nullable)
```

### 5.3 Technology Stack

| Component  | Technology                          | Rationale                                          |
| ---------- | ----------------------------------- | -------------------------------------------------- |
| Runtime    | Node.js v18+                        | Async, event-driven; good library ecosystem        |
| Framework  | NestJS                              | Type-safe, modular, great for microservices        |
| Database   | SQLite                              | Lightweight, transactional, suitable for mid-scale |
| ORM        | TypeORM                             | Type-safe queries, excellent NestJS integration    |
| API        | REST (primary) + GraphQL (optional) | REST for simplicity; GraphQL for flexible querying |
| Caching    | Redis (optional)                    | Hot balance caching; queue management              |
| Testing    | Jest + Supertest                    | Unit, integration, e2e tests                       |
| Logging    | Winston + Pino                      | Structured logging for debugging                   |
| Validation | class-validator                     | Decorator-based validation                         |
| Queue      | Bull (optional)                     | Async job processing for HCM batch sync            |

---

## 6. API Specification

### 6.1 REST Endpoints

#### Balance Endpoints

**GET /api/v1/balances/:employeeId**

```
Response: {
  employeeId: string
  balances: {
    locationId: string
    balanceType: string
    amount: number
    lastSyncedAt: ISO8601
    isCached: boolean (true if stale)
  }[]
  meta: {
    fetchedAt: ISO8601
    source: "HCM" | "CACHE"
  }
}
```

**GET /api/v1/balances/:employeeId/:locationId**

```
Response: {
  employeeId: string
  locationId: string
  balances: {
    balanceType: string
    amount: number
  }[]
}
```

#### Request Management Endpoints

**POST /api/v1/requests**

```
Request: {
  employeeId: string
  startDate: ISO8601
  endDate: ISO8601
  balanceType: string
  notes?: string
}
Response: {
  id: string
  status: "draft"
  message: "Request created. Awaiting approval."
}
```

**PUT /api/v1/requests/:requestId/approve**

```
Request: {
  managerId: string
  notes?: string
}
Response: {
  id: string
  status: "approved"
  balanceDeducted: number
}
```

**PUT /api/v1/requests/:requestId/reject**

```
Request: {
  managerId: string
  reason: string
}
Response: {
  id: string
  status: "rejected"
}
```

**GET /api/v1/requests?employeeId=:id&status=:status**

```
Response: {
  requests: TimeOffRequest[]
  pagination: { page, limit, total }
}
```

#### HCM Sync Endpoints

**POST /api/v1/hcm/sync/real-time**

```
Request: {
  employeeId: string
  locationId: string
  balanceType: string
  amount: number
  source: "anniversary" | "year_start" | "adjustment"
}
Response: {
  success: boolean
  balanceId: string
  newBalance: number
  conflicts?: { reason, localAmount, hcmAmount }
}
```

**POST /api/v1/hcm/sync/batch**

```
Request: {
  balances: {
    employeeId: string
    locationId: string
    balanceType: string
    amount: number
  }[]
}
Response: {
  processed: number
  failed: number
  errors: { index, error, balanceId }[]
}
```

**GET /api/v1/hcm/sync/status**

```
Response: {
  lastSyncTime: ISO8601
  pendingUpdates: number
  failedUpdates: number
  conflicts: number
}
```

#### Audit & Monitoring Endpoints

**GET /api/v1/audit/balance-history/:balanceId**

```
Response: {
  history: {
    timestamp: ISO8601
    previousAmount: number
    newAmount: number
    changeReason: string
    sourceSystem: string
    actor: string
  }[]
}
```

**GET /api/v1/audit/sync-logs**

```
Response: {
  logs: {
    id: string
    syncType: string
    status: string
    recordsProcessed: number
    completedAt: ISO8601
  }[]
}
```

---

## 7. Challenges & Solutions

### 7.1 Challenge: Race Conditions

**Scenario**: Employee requests 2 days; simultaneously HCM deducts 3 days for unpaid leave.

**Solution**:

- **Optimistic Locking**: Use version field on `TimeOffBalance`; retry on conflict
- **Atomic Operations**: Wrap balance deduction + request approval in transaction
- **Real-time HCM Check**: Before approval, fetch latest balance from HCM; compare with local version
- **Conflict Logging**: Record divergence; alert admins if persistent

### 7.2 Challenge: HCM API Unavailability

**Scenario**: HCM API is down; employee needs to request time off.

**Solution**:

- **Local Caching**: Cache latest HCM balance in Redis with 5-minute TTL
- **Graceful Degradation**:
  - Allow request submission but flag as "pending HCM validation"
  - Return cached balance with "STALE" flag
  - Prevent approval until HCM is reachable
- **Retry Queue**: Queue failed sync attempts; retry on exponential backoff
- **User Notification**: Inform users of degraded state; provide ETA for recovery

### 7.3 Challenge: Balance Divergence

**Scenario**: Local balance shows 10 days; HCM shows 7 days.

**Solution**:

- **Automatic Detection**: Compare balances during each sync; flag conflicts
- **Manual Resolution**: Admin reviews conflict logs; decides which is correct
- **Corrective Action**: Reset local balance to match HCM; log reason
- **Root Cause Analysis**: Log suggests external system modified HCM independently

### 7.4 Challenge: Scalability

**Scenario**: 10,000 employees checking balances simultaneously.

**Solution**:

- **Redis Cache**: Cache hot balances (top 20% of employees); invalidate on change
- **Read Replicas**: Use database read replicas for balance checks
- **Batch Processing**: Aggregate HCM sync requests; send in bulk
- **Async Jobs**: Process batch syncs asynchronously; don't block API

### 7.5 Challenge: Audit & Compliance

**Scenario**: Manager approves request without checking balance; system allows it.

**Solution**:

- **Immutable Audit Trail**: Write-once audit logs; cannot be modified
- **Strong Typing**: Use TypeScript + type guards; validate state transitions
- **Business Logic Guards**: Services enforce balance validation; controllers cannot bypass
- **Compliance Reporting**: Expose audit endpoint for regulatory audits

---

## 8. Alternatives Considered

### 8.1 Synchronous Balance Check (Rejected)

**Approach**: Always call HCM before approving a request.

**Pros**:

- Guaranteed latest balance

**Cons**:

- Slow (HCM API latency adds 1-3s per request)
- Single point of failure (HCM down = service down)
- Poor user experience (frequent timeouts)

**Why Rejected**: Doesn't meet <1s approval requirement; insufficient resilience.

### 8.2 Eventual Consistency Model (Rejected)

**Approach**: Approve requests immediately; sync balances asynchronously with HCM.

**Pros**:

- Fast approvals
- Fully resilient to HCM failures

**Cons**:

- Risk of over-allocation (approve 10 days; HCM only has 7)
- Difficult to reconcile conflicts retroactively
- Regulatory/compliance risk

**Why Rejected**: Violates "balance integrity" requirement; unacceptable financial risk.

### 8.3 Manual Balance Reconciliation (Rejected)

**Approach**: Let admins manually resolve conflicts; don't auto-detect.

**Pros**:

- Simpler implementation
- No need for sophisticated conflict detection

**Cons**:

- Slow (conflicts may take days to surface)
- Scalability issue (admins overwhelmed with 10k+ employees)
- User frustration (inaccurate balances visible for extended periods)

**Why Rejected**: Doesn't meet real-time sync requirement; poor user experience.

### 8.4 NoSQL Database Instead of SQLite (Considered)

**Approach**: Use MongoDB for flexible schema.

**Pros**:

- Flexible schema for various balance types

**Cons**:

- Weaker transactional guarantees (important for balance atomicity)
- More complex operational requirements (replication, sharding)
- Overkill for this problem (schema is well-defined)

**Why Considered but Rejected**: SQLite offers sufficient transactional guarantees with simpler operations; balance schema is stable.

### 8.5 GraphQL vs. REST (Both Included)

**Decision**: Primary REST API for simplicity; optional GraphQL for flexible querying.

**Rationale**:

- REST: Clear for CRUD operations; easier to cache/load-balance
- GraphQL: Allows clients to request exact fields; reduces overfetching

---

## 9. Security Considerations

### 9.1 Authentication & Authorization

- **API Key / OAuth2**: Require valid token for all endpoints
- **Role-Based Access Control (RBAC)**:
  - `employee`: View own balances, submit own requests
  - `manager`: Approve/reject team requests, view team balances
  - `admin`: Full access, conflict resolution, manual sync

### 9.2 Input Validation & Injection Prevention

- **Whitelist Validation**: Accept only known balance types, locations, etc.
- **SQL Injection**: Use parameterized queries (TypeORM handles this)
- **Date Validation**: Ensure startDate ≤ endDate; reject future requests beyond 1 year
- **Amount Validation**: Reject negative or zero amounts; enforce maximum reasonable values

### 9.3 Rate Limiting

- **Per-User**: 100 requests/minute
- **Per-Endpoint**: 10,000 requests/minute globally
- **HCM Calls**: Batch requests to avoid overwhelming external API

### 9.4 Logging & Monitoring

- **Structured Logging**: Include userId, balanceId, action, timestamp in all logs
- **Sensitive Data**: Never log balance amounts in error messages visible to users
- **Audit Trail**: Immutable logs for all balance changes and approvals

---

## 10. Testing Strategy

### 10.1 Unit Tests

- **BalanceService**: Balance calculations, validations
- **RequestService**: Request state transitions
- **HCMIntegrationService**: API call handling, error scenarios
- **ConflictResolutionService**: Conflict detection logic
- **Coverage Target**: >80% code coverage

### 10.2 Integration Tests

- **Database Transactions**: Multi-step operations (submit + approve)
- **HCM API Mocking**: Test with mock HCM endpoints
- **Error Scenarios**: HCM timeouts, validation failures
- **Batch Operations**: Concurrent balance updates

### 10.3 End-to-End Tests

- **Complete Workflows**: Employee requests → Manager approves → Balance deducted
- **HCM Sync Scenarios**: Real-time updates, batch syncs, conflict resolution
- **Failover**: Service recovery after HCM outage

### 10.4 Load Testing

- **Concurrent Balance Checks**: 1000+ simultaneous GET /balances
- **Batch Sync**: Process 10,000+ employees in batch update
- **Target**: Response times meet NFRs under load

### 10.5 Chaos Testing

- **HCM Failures**: Simulate timeouts, 500 errors, network partitions
- **Database Failures**: Test recovery and rollback scenarios
- **Data Corruption**: Verify audit trail detects anomalies

---

## 11. Deployment & Operationalization

### 11.1 Infrastructure

- **Container**: Docker image for microservice
- **Orchestration**: Kubernetes (optional; single-node viable for MVP)
- **Database**: SQLite for MVP (upgrade to PostgreSQL for production)
- **Cache**: Redis (optional but recommended for scale)

### 11.2 CI/CD Pipeline

1. **Build**: Compile TypeScript, run linter
2. **Test**: Unit + integration tests; enforce coverage >80%
3. **Security**: SAST scan; dependency audit
4. **Deploy**: Push to staging; run e2e tests; merge to prod

### 11.3 Monitoring & Alerts

- **Key Metrics**:
  - API latency (p50, p95, p99)
  - Error rates (4xx, 5xx)
  - HCM sync success rate
  - Conflict detection rate
- **Alerts**:
  - HCM sync failures >5% for 10 minutes
  - Balance conflicts detected
  - Request approval latency >5s (p95)

### 11.4 Disaster Recovery

- **Database Backups**: Daily snapshots; 30-day retention
- **Audit Log Backups**: Immutable copies to separate storage (S3, etc.)
- **RTO**: 15 minutes (restore from backup)
- **RPO**: 5 minutes (acceptable data loss)

---

## 12. Success Metrics

| Metric                      | Target  | Success Criteria                       |
| --------------------------- | ------- | -------------------------------------- |
| Balance Accuracy            | 99.9%   | < 1 divergence per 1000 syncs          |
| API Uptime                  | 99.5%   | Availability meets SLA                 |
| Request Approval Time (p95) | < 2s    | Fast user experience                   |
| HCM Sync Latency (p95)      | < 100ms | Real-time perception                   |
| Conflict Detection Rate     | 100%    | All divergences caught within 5 min    |
| Audit Trail Completeness    | 100%    | Every balance change logged            |
| Test Coverage               | > 80%   | Code quality and regression prevention |

---

## 13. Implementation Roadmap

### Phase 1: MVP (Weeks 1-4)

- Core entities (Balance, Request, AuditTrail)
- Basic REST endpoints (list balances, submit request, approve)
- Real-time HCM sync endpoint
- Local validation and balance checks
- Unit + integration tests

### Phase 2: Enhanced Resilience (Weeks 5-6)

- HCM outage handling (caching + graceful degradation)
- Conflict detection and resolution workflow
- Batch sync endpoint
- Additional e2e tests

### Phase 3: Scale & Optimize (Weeks 7-8)

- Redis caching for hot balances
- Load testing and performance tuning
- GraphQL API (optional)
- Production deployment

### Phase 4: Operations (Weeks 9-10)

- Monitoring and alerting setup
- Operational runbooks
- Disaster recovery testing
- Documentation and training

---

## 14. Conclusion

The Time-Off Microservice solves a critical balance synchronization problem by:

1. **Validating** all requests against real-time HCM data
2. **Caching** balances for performance while detecting conflicts
3. **Logging** all changes for audit and debugging
4. **Handling** failures gracefully without losing data

This architecture prioritizes **data integrity** over speed, with **resilience** as a core design principle.

---

## Appendix: Glossary

- **HCM**: Human Capital Management system (Workday, SAP, etc.)
- **Balance**: Available time-off days per employee/location/type
- **Sync**: Updating local balances to match HCM
- **Conflict**: Divergence between local and HCM balance
- **Audit Trail**: Immutable log of all balance changes
- **TTL**: Time-to-Live (cache expiration)
- **RTO**: Recovery Time Objective
- **RPO**: Recovery Point Objective
- **RBAC**: Role-Based Access Control
