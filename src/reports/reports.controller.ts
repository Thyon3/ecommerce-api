import { Controller, Get, Query, UseGuards, Res } from '@nestjs/common';
import { Response } from 'express';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('sales')
  async getSalesReport(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('format') format: 'json' | 'csv' = 'json',
    @Res() res: Response,
  ) {
    const report = await this.reportsService.generateSalesReport(
      new Date(startDate),
      new Date(endDate),
      format,
    );

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=sales-report-${Date.now()}.csv`);
      return res.send(report);
    }

    return res.json(report);
  }

  @Get('products')
  async getProductReport(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('format') format: 'json' | 'csv' = 'json',
    @Res() res: Response,
  ) {
    const report = await this.reportsService.generateProductReport(
      new Date(startDate),
      new Date(endDate),
      format,
    );

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=product-report-${Date.now()}.csv`);
      return res.send(report);
    }

    return res.json(report);
  }

  @Get('customers')
  async getCustomerReport(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('format') format: 'json' | 'csv' = 'json',
    @Res() res: Response,
  ) {
    const report = await this.reportsService.generateCustomerReport(
      new Date(startDate),
      new Date(endDate),
      format,
    );

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=customer-report-${Date.now()}.csv`);
      return res.send(report);
    }

    return res.json(report);
  }

  @Get('inventory')
  async getInventoryReport(@Query('format') format: 'json' | 'csv' = 'json', @Res() res: Response) {
    const report = await this.reportsService.generateInventoryReport(format);

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=inventory-report-${Date.now()}.csv`);
      return res.send(report);
    }

    return res.json(report);
  }

  @Get('business')
  getBusinessReport(@Query('startDate') startDate: string, @Query('endDate') endDate: string) {
    return this.reportsService.generateBusinessReport(new Date(startDate), new Date(endDate));
  }
}
