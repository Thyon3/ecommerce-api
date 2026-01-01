import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';
import { PaginationDto } from '../common/dto/pagination.dto';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private ordersService: OrdersService) {}

  // Customer endpoints
  @Post()
  createOrder(@CurrentUser() user: any, @Body() dto: CreateOrderDto) {
    return this.ordersService.createOrder(user.sub, dto);
  }

  @Get('my-orders')
  getUserOrders(
    @CurrentUser() user: any,
    @Query() paginationDto: PaginationDto,
    @Query() filters: any,
  ) {
    return this.ordersService.getUserOrders(user.sub, paginationDto, filters);
  }

  @Get(':id')
  getOrderById(@CurrentUser() user: any, @Param('id') orderId: string) {
    return this.ordersService.getOrderById(user.sub, orderId);
  }

  @Get('number/:orderNumber')
  getOrderByNumber(@CurrentUser() user: any, @Param('orderNumber') orderNumber: string) {
    return this.ordersService.getOrderByNumber(user.sub, orderNumber);
  }

  @Put(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancelOrder(@CurrentUser() user: any, @Param('id') orderId: string) {
    return this.ordersService.cancelOrder(user.sub, orderId);
  }

  // Admin endpoints
  @Get()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  getAllOrders(@Query() paginationDto: PaginationDto, @Query() filters: any) {
    return this.ordersService.getAllOrders(paginationDto, filters);
  }

  @Put(':id/status')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  updateOrderStatus(@Param('id') orderId: string, @Body() dto: UpdateOrderStatusDto) {
    return this.ordersService.updateOrderStatus(orderId, dto);
  }
}
