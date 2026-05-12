"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_BATCH_SIZE = exports.HCM_SYNC_INTERVAL = exports.STALE_CACHE_THRESHOLD = exports.DEFAULT_CACHE_TTL = exports.CACHE_KEYS = exports.SYNC_TYPES = exports.USER_ROLES = exports.SOURCE_SYSTEMS = exports.CHANGE_REASONS = exports.REQUEST_STATUS = exports.BALANCE_TYPES = void 0;
exports.BALANCE_TYPES = {
    VACATION: 'vacation',
    SICK: 'sick',
    PERSONAL: 'personal',
    BEREAVEMENT: 'bereavement',
    UNPAID: 'unpaid',
};
exports.REQUEST_STATUS = {
    DRAFT: 'draft',
    PENDING_APPROVAL: 'pending_approval',
    APPROVED: 'approved',
    REJECTED: 'rejected',
    CANCELLED: 'cancelled',
};
exports.CHANGE_REASONS = {
    REQUEST_APPROVAL: 'request_approval',
    REQUEST_REJECTION: 'request_rejection',
    HCM_SYNC: 'hcm_sync',
    MANUAL_ADJUSTMENT: 'manual_adjustment',
    CONFLICT_RESOLUTION: 'conflict_resolution',
};
exports.SOURCE_SYSTEMS = {
    EXAMPLE_HR: 'ExampleHR',
    HCM: 'HCM',
};
exports.USER_ROLES = {
    EMPLOYEE: 'employee',
    MANAGER: 'manager',
    ADMIN: 'admin',
};
exports.SYNC_TYPES = {
    REAL_TIME: 'real_time',
    BATCH: 'batch',
};
exports.CACHE_KEYS = {
    BALANCE: (employeeId, locationId) => `balance:${employeeId}:${locationId}`,
    EMPLOYEE_BALANCES: (employeeId) => `balances:${employeeId}`,
    SYNC_STATUS: 'sync:status',
};
exports.DEFAULT_CACHE_TTL = 300; // 5 minutes
exports.STALE_CACHE_THRESHOLD = 600; // 10 minutes
exports.HCM_SYNC_INTERVAL = 300000; // 5 minutes
exports.MAX_BATCH_SIZE = 10000;
//# sourceMappingURL=index.js.map