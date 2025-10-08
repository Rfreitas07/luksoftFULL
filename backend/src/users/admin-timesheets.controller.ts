/* eslint-disable prettier/prettier */
import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Param, 
  Query, 
  UseGuards, 
  Request,
  ForbiddenException,
  ParseIntPipe
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminTimesheetActionDto } from './admin-timesheet-action.dto';

@Controller('admin/timesheets')
@UseGuards(JwtAuthGuard)
export class AdminTimesheetsController {
  constructor(private readonly usersService: UsersService) {}

  // Validar se usuário é admin
  private validateAdmin(userRole: string): void {
    if (userRole !== 'admin') {
      throw new ForbiddenException('Acesso restrito a administradores');
    }
  }

  // GET /admin/timesheets/statistics
  @Get('statistics')
  async getStatistics(@Request() req) {
    this.validateAdmin(req.user.role);
    return this.usersService.getTimesheetStatistics();
  }

  // GET /admin/timesheets/list?status=submitted&userId=1&weekStart=2025-01-20
  @Get('list')
  async getTimesheetList(
    @Request() req,
    @Query('status') status?: string,
    @Query('userId') userId?: string,
    @Query('weekStart') weekStart?: string,
  ) {
    this.validateAdmin(req.user.role);

    const filters: any = {};
    if (status) filters.status = status;
    if (userId) filters.userId = parseInt(userId);
    if (weekStart) filters.weekStart = weekStart;

    return this.usersService.getAdminTimesheetList(filters);
  }

  // GET /admin/timesheets/:userId/:weekStart/details
  @Get(':userId/:weekStart/details')
  async getTimesheetDetails(
    @Request() req,
    @Param('userId', ParseIntPipe) userId: number,
    @Param('weekStart') weekStart: string,
  ) {
    this.validateAdmin(req.user.role);
    return this.usersService.getTimesheetDetails(userId, weekStart);
  }

  // POST /admin/timesheets/action
  @Post('action')
  async timesheetAction(
    @Request() req,
    @Body() actionDto: AdminTimesheetActionDto,
  ) {
    this.validateAdmin(req.user.role);
    return this.usersService.adminTimesheetAction(actionDto, req.user.email);
  }
}