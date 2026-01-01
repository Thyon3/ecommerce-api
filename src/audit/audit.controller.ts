import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { PaginationDto } from '../common/dto/pagination.dto';

@Controller('audit')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
export class AuditController {
  constructor(private auditService: AuditService) {}

  @Get()
  findAll(@Query() paginationDto: PaginationDto, @Query() filters: any) {
    return this.auditService.findAll(paginationDto, filters);
  }

  @Get('stats')
  getActionStats(@Query('startDate') startDate?: string, @Query('endDate') endDate?: string) {
    return this.auditService.getActionStats(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.auditService.findOne(id);
  }

  @Get('entity/:entityType/:entityId')
  getEntityHistory(@Param('entityType') entityType: string, @Param('entityId') entityId: string) {
    return this.auditService.getEntityHistory(entityType, entityId);
  }

  @Get('user/:userId/activity')
  getUserActivity(@Param('userId') userId: string, @Query() paginationDto: PaginationDto) {
    return this.auditService.getUserActivity(userId, paginationDto);
  }
}
