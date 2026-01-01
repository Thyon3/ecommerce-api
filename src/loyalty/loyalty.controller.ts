import { Controller, Get, Post, Body, Query, UseGuards, Param } from '@nestjs/common';
import { LoyaltyService } from './loyalty.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import { PaginationDto } from '../common/dto/pagination.dto';
import { RedeemPointsDto } from './dto/redeem-points.dto';
import { AwardBonusPointsDto } from './dto/award-bonus-points.dto';

@Controller('loyalty')
@UseGuards(JwtAuthGuard)
export class LoyaltyController {
  constructor(private loyaltyService: LoyaltyService) {}

  @Get('account')
  getLoyaltyAccount(@CurrentUser() user: any) {
    return this.loyaltyService.getLoyaltyAccount(user.sub);
  }

  @Get('transactions')
  getTransactionHistory(@CurrentUser() user: any, @Query() paginationDto: PaginationDto) {
    return this.loyaltyService.getTransactionHistory(user.sub, paginationDto);
  }

  @Post('redeem')
  redeemPoints(@CurrentUser() user: any, @Body() dto: RedeemPointsDto) {
    return this.loyaltyService.redeemPoints(user.sub, dto.points, dto.reason, dto.referenceId);
  }

  @Get('leaderboard')
  getLeaderboard(@Query('limit') limit?: string) {
    return this.loyaltyService.getLeaderboard(limit ? parseInt(limit) : 10);
  }

  // Admin endpoints
  @Get('stats')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  getLoyaltyStats() {
    return this.loyaltyService.getLoyaltyStats();
  }

  @Post('award-bonus')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  awardBonusPoints(@Body() dto: AwardBonusPointsDto) {
    return this.loyaltyService.awardBonusPoints(dto.userId, dto.points, dto.reason);
  }
}
