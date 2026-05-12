export declare class TimeOffRequest {
    id: string;
    employeeId: string;
    managerId: string;
    startDate: string;
    endDate: string;
    balanceType: string;
    locationId: string;
    status: 'draft' | 'pending_approval' | 'approved' | 'rejected' | 'cancelled';
    approvedBy: string;
    approvalNotes: string;
    rejectionReason: string;
    notes: string;
    daysRequested: number;
    isHcmApproved: boolean;
    hcmRequestId: string;
    createdAt: Date;
    updatedAt: Date;
}
//# sourceMappingURL=time-off-request.entity.d.ts.map