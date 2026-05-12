import { RequestService } from './request.service';
import { CreateTimeOffRequestDTO, ApproveRequestDTO, RejectRequestDTO } from '@shared/dtos';
export declare class RequestController {
    private readonly requestService;
    private readonly logger;
    constructor(requestService: RequestService);
    createRequest(dto: CreateTimeOffRequestDTO): Promise<{
        id: string;
        status: "draft" | "pending_approval" | "approved" | "rejected" | "cancelled";
        message: string;
    }>;
    submitRequest(requestId: string): Promise<{
        id: string;
        status: "draft" | "pending_approval" | "approved" | "rejected" | "cancelled";
        message: string;
    }>;
    approveRequest(requestId: string, dto: ApproveRequestDTO): Promise<{
        id: string;
        status: "draft" | "pending_approval" | "approved" | "rejected" | "cancelled";
        daysRequested: number;
        message: string;
    }>;
    rejectRequest(requestId: string, dto: RejectRequestDTO): Promise<{
        id: string;
        status: "draft" | "pending_approval" | "approved" | "rejected" | "cancelled";
        message: string;
    }>;
    getRequests(employeeId?: string, status?: string, skip?: number, take?: number): Promise<{
        data: import("../../database/entities").TimeOffRequest[];
        pagination: {
            skip: number;
            take: number;
            total: number;
        };
    }>;
}
//# sourceMappingURL=request.controller.d.ts.map