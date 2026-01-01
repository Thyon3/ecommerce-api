import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { CartsService } from './carts.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartsController {
  constructor(private cartsService: CartsService) {}

  @Get()
  getCart(@CurrentUser() user: any) {
    return this.cartsService.getCart(user.sub);
  }

  @Get('count')
  getCartItemCount(@CurrentUser() user: any) {
    return this.cartsService.getCartItemCount(user.sub);
  }

  @Post('items')
  addToCart(@CurrentUser() user: any, @Body() dto: AddToCartDto) {
    return this.cartsService.addToCart(user.sub, dto);
  }

  @Put('items/:id')
  updateCartItem(@CurrentUser() user: any, @Param('id') itemId: string, @Body() dto: UpdateCartItemDto) {
    return this.cartsService.updateCartItem(user.sub, itemId, dto);
  }

  @Delete('items/:id')
  @HttpCode(HttpStatus.OK)
  removeFromCart(@CurrentUser() user: any, @Param('id') itemId: string) {
    return this.cartsService.removeFromCart(user.sub, itemId);
  }

  @Delete('clear')
  @HttpCode(HttpStatus.OK)
  clearCart(@CurrentUser() user: any) {
    return this.cartsService.clearCart(user.sub);
  }
}
