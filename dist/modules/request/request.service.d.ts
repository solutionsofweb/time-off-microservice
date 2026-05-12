import { Repository, DataSource } from 'typeorm';
import { TimeOffRequest, TimeOffBalance } from '@database/entities';
import { CreateTimeOffRequestDTO, ApproveRequestDTO } from '@shared/dtos';
import { HcmIntegrationService } from '@modules/hcm/hcm-integration.service';
export declare class RequestService {
    private requestRepository;
    private balanceRepository;
    private dataSource;
    private readonly hcmIntegrationService;
    private readonly logger;
    constructor(requestRepository: Repository<TimeOffRequest>, balanceRepository: Repository<TimeOffBalance>, dataSource: DataSource, hcmIntegrationService: HcmIntegrationService);
    /**
     * Create a new time-off request
     */
    createRequest(dto: CreateTimeOffRequestDTO): Promise<TimeOffRequest>;
    /**
     * Submit request for approval (validates balance)
     */
    submitRequest(requestId: string): Promise<TimeOffRequest>;
    /**
     * Approve a time-off request
     */
    approveRequest(requestId: string, dto: ApproveRequestDTO): Promise<TimeOffRequest>;
    /**
     * Reject a time-off request
     */
    rejectRequest(requestId: string, managerId: string, reason: string): Promise<TimeOffRequest>;
    /**
     * Get requests by employee
     */
    getRequestsByEmployee(employeeId: string, status?: string, skip?: number, take?: number): Promise<{
        data: TimeOffRequest[];
        total: number;
    }>;
    /**
     * Get pending requests for manager
     */
    getPendingRequestsForManager(managerId: string, skip?: number, take?: number): Promise<{
        data: TimeOffRequest[];
        total: number;
    }>;
    /**
     * Calculate business days between two dates
     */
    private calculateBusinessDays;
}
//# sourceMappingURL=request.service.d.ts.map