import { Repository, DataSource } from 'typeorm';
import { TimeOffBalance, BalanceAuditTrail } from '@database/entities';
export declare class BalanceService {
    private balanceRepository;
    private auditTrailRepository;
    private dataSource;
    private readonly logger;
    constructor(balanceRepository: Repository<TimeOffBalance>, auditTrailRepository: Repository<BalanceAuditTrail>, dataSource: DataSource);
    /**
     * Get balance for a specific employee, location, and balance type
     */
    getBalance(employeeId: string, locationId: string, balanceType: string): Promise<TimeOffBalance | null>;
    /**
     * Get all balances for an employee
     */
    getEmployeeBalances(employeeId: string): Promise<TimeOffBalance[]>;
    /**
     * Get all balances for a location
     */
    getLocationBalances(locationId: string): Promise<TimeOffBalance[]>;
    /**
     * Create or update balance with audit trail
     */
    upsertBalance(employeeId: string, locationId: string, balanceType: string, amount: number, source?: 'ExampleHR' | 'HCM', reason?: string, actorId?: string): Promise<TimeOffBalance>;
    /**
     * Deduct balance from an employee (used when request is approved)
     */
    deductBalance(employeeId: string, locationId: string, balanceType: string, amount: number, reason?: string, actorId?: string, requestId?: string): Promise<TimeOffBalance>;
    /**
     * Restore balance (e.g., when request is rejected)
     */
    restoreBalance(employeeId: string, locationId: string, balanceType: string, amount: number, reason?: string, actorId?: string, requestId?: string): Promise<TimeOffBalance>;
    /**
     * Get audit trail for a balance
     */
    getAuditTrail(employeeId: string, locationId?: string, startDate?: Date, endDate?: Date): Promise<BalanceAuditTrail[]>;
}
//# sourceMappingURL=balance.service.d.ts.map