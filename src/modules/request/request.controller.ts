import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { RequestService } from './request.service';
import { CreateTimeOffRequestDTO, ApproveRequestDTO, RejectRequestDTO } from '@shared/dtos';

@Controller('api/v1/requests')
@ApiTags('requests')
@ApiBearerAuth()
export class RequestController {
  private readonly logger = new Logger(RequestController.name);

  constructor(private readonly requestService: RequestService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new time-off request' })
  @ApiResponse({ status: 201, description: 'Request created' })
  async createRequest(@Body() dto: CreateTimeOffRequestDTO) {
    this.logger.debug(`Creating request for employee: ${dto.employeeId}`);
    const request = await this.requestService.createRequest(dto);

    return {
      id: request.id,
      status: request.status,
      message: 'Request created successfully',
    };
  }

  @Put(':requestId/submit')
  @ApiOperation({ summary: 'Submit request for approval' })
  @ApiResponse({ status: 200, description: 'Request submitted' })
  async submitRequest(@Param('requestId') requestId: string) {
    this.logger.debug(`Submitting request: ${requestId}`);
    const request = await this.requestService.submitRequest(requestId);

    return {
      id: request.id,
      status: request.status,
      message: 'Request submitted for approval',
    };
  }

  @Put(':requestId/approve')
  @ApiOperation({ summary: 'Approve time-off request' })
  @ApiResponse({ status: 200, description: 'Request approved' })
  async approveRequest(@Param('requestId') requestId: string, @Body() dto: ApproveRequestDTO) {
    this.logger.debug(`Approving request: ${requestId} by manager: ${dto.managerId}`);
    const request = await this.requestService.approveRequest(requestId, dto);

    return {
      id: request.id,
      status: request.status,
      daysRequested: request.daysRequested,
      message: 'Request approved successfully',
    };
  }

  @Put(':requestId/reject')
  @ApiOperation({ summary: 'Reject time-off request' })
  @ApiResponse({ status: 200, description: 'Request rejected' })
  async rejectRequest(@Param('requestId') requestId: string, @Body() dto: RejectRequestDTO) {
    this.logger.debug(`Rejecting request: ${requestId}`);
    const request = await this.requestService.rejectRequest(requestId, dto.managerId, dto.reason);

    return {
      id: request.id,
      status: request.status,
      message: 'Request rejected',
    };
  }

  @Get()
  @ApiOperation({ summary: 'Get requests filtered by employee or status' })
  @ApiResponse({ status: 200, description: 'Requests retrieved' })
  async getRequests(
    @Query('employeeId') employeeId?: string,
    @Query('status') status?: string,
    @Query('skip') skip = 0,
    @Query('take') take = 20,
  ) {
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
}
