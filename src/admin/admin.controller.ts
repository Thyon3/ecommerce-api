import {
  Controller,
  Get,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import { PaginationDto } from '../common/dto/pagination.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { BlockUserDto } from './dto/block-user.dto';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get('dashboard')
  getDashboardStats() {
    return this.adminService.getDashboardStats();
  }

  @Get('stats/products')
  getProductStats() {
    return this.adminService.getProductStats();
  }

  @Get('stats/orders')
  getOrderStats() {
    return this.adminService.getOrderStats();
  }

  @Get('activities')
  getRecentActivities(@Query('limit') limit?: number) {
    return this.adminService.getRecentActivities(limit ? parseInt(limit.toString()) : 20);
  }

  // User Management
  @Get('users')
  getAllUsers(@Query() paginationDto: PaginationDto, @Query() filters: any) {
    return this.adminService.getAllUsers(paginationDto, filters);
  }

  @Get('users/:id')
  getUserById(@Param('id') userId: string) {
    return this.adminService.getUserById(userId);
  }

  @Put('users/:id/role')
  @Roles(UserRole.SUPER_ADMIN)
  updateUserRole(
    @CurrentUser() user: any,
    @Param('id') userId: string,
    @Body() dto: UpdateUserRoleDto,
  ) {
    return this.adminService.updateUserRole(user.role, userId, dto);
  }

  @Put('users/:id/block')
  blockUser(@Param('id') userId: string, @Body() dto: BlockUserDto) {
    return this.adminService.blockUser(userId, dto);
  }

  @Delete('users/:id')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.SUPER_ADMIN)
  deleteUser(@CurrentUser() user: any, @Param('id') userId: string) {
    return this.adminService.deleteUser(user.role, userId);
  }
}
