import { BalanceService } from './balance.service';
import { BalancesResponseDTO } from '@shared/dtos';
export declare class BalanceController {
    private readonly balanceService;
    private readonly logger;
    constructor(balanceService: BalanceService);
    getEmployeeBalances(employeeId: string): Promise<BalancesResponseDTO>;
    getLocationBalances(employeeId: string, locationId: string): Promise<BalancesResponseDTO>;
}
//# sourceMappingURL=balance.controller.d.ts.map