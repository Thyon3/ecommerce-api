import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { WishlistService } from './wishlist.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AddToWishlistDto } from './dto/add-to-wishlist.dto';

@Controller('wishlist')
@UseGuards(JwtAuthGuard)
export class WishlistController {
  constructor(private wishlistService: WishlistService) {}

  @Get()
  getWishlist(@CurrentUser() user: any) {
    return this.wishlistService.getWishlist(user.sub);
  }

  @Get('count')
  getWishlistCount(@CurrentUser() user: any) {
    return this.wishlistService.getWishlistCount(user.sub);
  }

  @Get('check/:productId')
  checkProductInWishlist(@CurrentUser() user: any, @Param('productId') productId: string) {
    return this.wishlistService.checkProductInWishlist(user.sub, productId);
  }

  @Post('items')
  addToWishlist(@CurrentUser() user: any, @Body() dto: AddToWishlistDto) {
    return this.wishlistService.addToWishlist(user.sub, dto);
  }

  @Delete('items/:id')
  @HttpCode(HttpStatus.OK)
  removeFromWishlist(@CurrentUser() user: any, @Param('id') itemId: string) {
    return this.wishlistService.removeFromWishlist(user.sub, itemId);
  }

  @Delete('clear')
  @HttpCode(HttpStatus.OK)
  clearWishlist(@CurrentUser() user: any) {
    return this.wishlistService.clearWishlist(user.sub);
  }
}
