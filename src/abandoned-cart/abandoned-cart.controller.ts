import { Controller, Get, Post, Query, Param, UseGuards } from '@nestjs/common';
import { AbandonedCartService } from './abandoned-cart.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { UserRole } from '@prisma/client';
import { PaginationDto } from '../common/dto/pagination.dto';

@Controller('abandoned-cart')
export class AbandonedCartController {
  constructor(private abandonedCartService: AbandonedCartService) {}

  // Admin endpoints
  @Get('recoveries')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  getAllRecoveries(@Query() paginationDto: PaginationDto, @Query() filters: any) {
    return this.abandonedCartService.getAllRecoveries(paginationDto, filters);
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  getRecoveryStats(@Query('startDate') startDate?: string, @Query('endDate') endDate?: string) {
    return this.abandonedCartService.getRecoveryStats(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }

  @Post('process')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  runRecoveryProcess() {
    return this.abandonedCartService.runRecoveryProcess();
  }

  @Get('identify')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  identifyAbandonedCarts() {
    return this.abandonedCartService.identifyAbandonedCarts();
  }

  // Public endpoint for recovery link
  @Public()
  @Get('recover/:token')
  recoverCartByToken(@Param('token') token: string) {
    return this.abandonedCartService.recoverCartByToken(token);
  }
}
