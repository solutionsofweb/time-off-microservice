export declare const BALANCE_TYPES: {
    readonly VACATION: "vacation";
    readonly SICK: "sick";
    readonly PERSONAL: "personal";
    readonly BEREAVEMENT: "bereavement";
    readonly UNPAID: "unpaid";
};
export declare const REQUEST_STATUS: {
    readonly DRAFT: "draft";
    readonly PENDING_APPROVAL: "pending_approval";
    readonly APPROVED: "approved";
    readonly REJECTED: "rejected";
    readonly CANCELLED: "cancelled";
};
export declare const CHANGE_REASONS: {
    readonly REQUEST_APPROVAL: "request_approval";
    readonly REQUEST_REJECTION: "request_rejection";
    readonly HCM_SYNC: "hcm_sync";
    readonly MANUAL_ADJUSTMENT: "manual_adjustment";
    readonly CONFLICT_RESOLUTION: "conflict_resolution";
};
export declare const SOURCE_SYSTEMS: {
    readonly EXAMPLE_HR: "ExampleHR";
    readonly HCM: "HCM";
};
export declare const USER_ROLES: {
    readonly EMPLOYEE: "employee";
    readonly MANAGER: "manager";
    readonly ADMIN: "admin";
};
export declare const SYNC_TYPES: {
    readonly REAL_TIME: "real_time";
    readonly BATCH: "batch";
};
export declare const CACHE_KEYS: {
    readonly BALANCE: (employeeId: string, locationId: string) => string;
    readonly EMPLOYEE_BALANCES: (employeeId: string) => string;
    readonly SYNC_STATUS: "sync:status";
};
export declare const DEFAULT_CACHE_TTL = 300;
export declare const STALE_CACHE_THRESHOLD = 600;
export declare const HCM_SYNC_INTERVAL = 300000;
export declare const MAX_BATCH_SIZE = 10000;
//# sourceMappingURL=index.d.ts.map