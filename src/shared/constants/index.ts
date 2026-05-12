export const BALANCE_TYPES = {
  VACATION: 'vacation',
  SICK: 'sick',
  PERSONAL: 'personal',
  BEREAVEMENT: 'bereavement',
  UNPAID: 'unpaid',
} as const;

export const REQUEST_STATUS = {
  DRAFT: 'draft',
  PENDING_APPROVAL: 'pending_approval',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
} as const;

export const CHANGE_REASONS = {
  REQUEST_APPROVAL: 'request_approval',
  REQUEST_REJECTION: 'request_rejection',
  HCM_SYNC: 'hcm_sync',
  MANUAL_ADJUSTMENT: 'manual_adjustment',
  CONFLICT_RESOLUTION: 'conflict_resolution',
} as const;

export const SOURCE_SYSTEMS = {
  EXAMPLE_HR: 'ExampleHR',
  HCM: 'HCM',
} as const;

export const USER_ROLES = {
  EMPLOYEE: 'employee',
  MANAGER: 'manager',
  ADMIN: 'admin',
} as const;

export const SYNC_TYPES = {
  REAL_TIME: 'real_time',
  BATCH: 'batch',
} as const;

export const CACHE_KEYS = {
  BALANCE: (employeeId: string, locationId: string) => `balance:${employeeId}:${locationId}`,
  EMPLOYEE_BALANCES: (employeeId: string) => `balances:${employeeId}`,
  SYNC_STATUS: 'sync:status',
} as const;

export const DEFAULT_CACHE_TTL = 300; // 5 minutes
export const STALE_CACHE_THRESHOLD = 600; // 10 minutes
export const HCM_SYNC_INTERVAL = 300000; // 5 minutes
export const MAX_BATCH_SIZE = 10000;
