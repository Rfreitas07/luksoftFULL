import { 
  Controller, 
  Get, 
  Post, 
  Put, 
  Body, 
  Param, 
  Query,
  UseGuards,
  Request,
  ForbiddenException,
  ParseIntPipe
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('admin')
@UseGuards(JwtAuthGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  // Middleware para verificar se é admin
  private checkAdmin(request: any) {

console.log('=== DEBUG ADMIN CHECK ===');
  console.log('request.user:', request.user);
  console.log('role:', request.user?.role);

    if (request.user.role !== 'admin') {
      throw new ForbiddenException('Acesso restrito a administradores');
    }
  }

  @Get('users')
  async getAllUsers(
    @Request() req,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20
  ) {
    this.checkAdmin(req);
    return this.adminService.getAllUsers(Number(page), Number(limit));
  }

  @Get('users/:id')
  async getUserById(@Request() req, @Param('id', ParseIntPipe) id: number) {
    this.checkAdmin(req);
    return this.adminService.getUserById(id);
  }

  @Post('users')
  async createUser(@Request() req, @Body() userData: any) {
    this.checkAdmin(req);
    return this.adminService.createUser(userData);
  }

  @Put('users/:id')
  async updateUser(
    @Request() req,
    @Param('id', ParseIntPipe) id: number,
    @Body() userData: any
  ) {
    this.checkAdmin(req);
    return this.adminService.updateUser(id, userData);
  }

  @Put('users/:id/role')
  async updateUserRole(
    @Request() req,
    @Param('id', ParseIntPipe) id: number,
    @Body('role') role: 'admin' | 'user'
  ) {
    this.checkAdmin(req);
    return this.adminService.updateUserRole(id, role);
  }

  @Put('users/:id/status')
  async updateUserStatus(
    @Request() req,
    @Param('id', ParseIntPipe) id: number,
    @Body('isActive') isActive: boolean
  ) {
    this.checkAdmin(req);
    return this.adminService.updateUserStatus(id, isActive);
  }

  @Post('users/:id/reset-password')
  async resetUserPassword(
    @Request() req,
    @Param('id', ParseIntPipe) id: number
  ) {
    this.checkAdmin(req);
    return this.adminService.resetUserPassword(id);
  }
}