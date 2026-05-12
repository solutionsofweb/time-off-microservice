"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var RequestController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequestController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const request_service_1 = require("./request.service");
const dtos_1 = require("../../shared/dtos");
let RequestController = RequestController_1 = class RequestController {
    constructor(requestService) {
        this.requestService = requestService;
        this.logger = new common_1.Logger(RequestController_1.name);
    }
    async createRequest(dto) {
        this.logger.debug(`Creating request for employee: ${dto.employeeId}`);
        const request = await this.requestService.createRequest(dto);
        return {
            id: request.id,
            status: request.status,
            message: 'Request created successfully',
        };
    }
    async submitRequest(requestId) {
        this.logger.debug(`Submitting request: ${requestId}`);
        const request = await this.requestService.submitRequest(requestId);
        return {
            id: request.id,
            status: request.status,
            message: 'Request submitted for approval',
        };
    }
    async approveRequest(requestId, dto) {
        this.logger.debug(`Approving request: ${requestId} by manager: ${dto.managerId}`);
        const request = await this.requestService.approveRequest(requestId, dto);
        return {
            id: request.id,
            status: request.status,
            daysRequested: request.daysRequested,
            message: 'Request approved successfully',
        };
    }
    async rejectRequest(requestId, dto) {
        this.logger.debug(`Rejecting request: ${requestId}`);
        const request = await this.requestService.rejectRequest(requestId, dto.managerId, dto.reason);
        return {
            id: request.id,
            status: request.status,
            message: 'Request rejected',
        };
    }
    async getRequests(employeeId, status, skip = 0, take = 20) {
        if (!employeeId) {
            throw new Error('employeeId is required');
        }
        this.logger.debug(`Fetching requests for employee: ${employeeId}`);
        const result = await this.requestService.getRequestsByEmployee(employeeId, status, skip, take);
        return {
            data: result.data,
            pagination: {
                skip,
                take,
                total: result.total,
            },
        };
    }
};
exports.RequestController = RequestController;
__decorate([
    (0, common_1.Post)(),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new time-off request' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Request created' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [dtos_1.CreateTimeOffRequestDTO]),
    __metadata("design:returntype", Promise)
], RequestController.prototype, "createRequest", null);
__decorate([
    (0, common_1.Put)(':requestId/submit'),
    (0, swagger_1.ApiOperation)({ summary: 'Submit request for approval' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Request submitted' }),
    __param(0, (0, common_1.Param)('requestId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], RequestController.prototype, "submitRequest", null);
__decorate([
    (0, common_1.Put)(':requestId/approve'),
    (0, swagger_1.ApiOperation)({ summary: 'Approve time-off request' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Request approved' }),
    __param(0, (0, common_1.Param)('requestId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dtos_1.ApproveRequestDTO]),
    __metadata("design:returntype", Promise)
], RequestController.prototype, "approveRequest", null);
__decorate([
    (0, common_1.Put)(':requestId/reject'),
    (0, swagger_1.ApiOperation)({ summary: 'Reject time-off request' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Request rejected' }),
    __param(0, (0, common_1.Param)('requestId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, dtos_1.RejectRequestDTO]),
    __metadata("design:returntype", Promise)
], RequestController.prototype, "rejectRequest", null);
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get requests filtered by employee or status' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Requests retrieved' }),
    __param(0, (0, common_1.Query)('employeeId')),
    __param(1, (0, common_1.Query)('status')),
    __param(2, (0, common_1.Query)('skip')),
    __param(3, (0, common_1.Query)('take')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, Object]),
    __metadata("design:returntype", Promise)
], RequestController.prototype, "getRequests", null);
exports.RequestController = RequestController = RequestController_1 = __decorate([
    (0, common_1.Controller)('api/v1/requests'),
    (0, swagger_1.ApiTags)('requests'),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [request_service_1.RequestService])
], RequestController);
//# sourceMappingURL=request.controller.js.map