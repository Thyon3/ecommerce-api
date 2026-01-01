import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  @Get('sales')
  getSalesAnalytics(@Query('startDate') startDate?: string, @Query('endDate') endDate?: string) {
    return this.analyticsService.getSalesAnalytics(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }

  @Get('sales/daily')
  getDailySales(@Query('days') days?: string) {
    return this.analyticsService.getDailySales(days ? parseInt(days) : 30);
  }

  @Get('products/top-selling')
  getTopSellingProducts(@Query('limit') limit?: string) {
    return this.analyticsService.getTopSellingProducts(limit ? parseInt(limit) : 10);
  }

  @Get('categories/performance')
  getCategoryPerformance() {
    return this.analyticsService.getCategoryPerformance();
  }

  @Get('customers')
  getCustomerAnalytics() {
    return this.analyticsService.getCustomerAnalytics();
  }

  @Get('revenue/payment-method')
  getRevenueByPaymentMethod() {
    return this.analyticsService.getRevenueByPaymentMethod();
  }

  @Get('inventory')
  getInventoryAnalytics() {
    return this.analyticsService.getInventoryAnalytics();
  }

  @Get('orders/status-distribution')
  getOrderStatusDistribution() {
    return this.analyticsService.getOrderStatusDistribution();
  }
}
