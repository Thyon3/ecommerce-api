import {
  Controller,
  Get,
  Put,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '@prisma/client';
import { PaginationDto } from '../common/dto/pagination.dto';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';

@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
export class InventoryController {
  constructor(private inventoryService: InventoryService) {}

  @Get()
  getAllInventory(@Query() paginationDto: PaginationDto, @Query() filters: any) {
    return this.inventoryService.getAllInventory(paginationDto, filters);
  }

  @Get('stats')
  getInventoryStats() {
    return this.inventoryService.getInventoryStats();
  }

  @Get('low-stock')
  getLowStockProducts(@Query('threshold') threshold?: number) {
    return this.inventoryService.getLowStockProducts(threshold);
  }

  @Get('product/:productId')
  getInventory(@Param('productId') productId: string) {
    return this.inventoryService.getInventory(productId);
  }

  @Put('product/:productId')
  updateInventory(@Param('productId') productId: string, @Body() dto: UpdateInventoryDto) {
    return this.inventoryService.updateInventory(productId, dto);
  }

  @Post('product/:productId/adjust')
  adjustStock(@Param('productId') productId: string, @Body() dto: AdjustStockDto) {
    return this.inventoryService.adjustStock(productId, dto);
  }
}
