import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { GiftCardsService } from './gift-cards.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { UserRole } from '@prisma/client';
import { PaginationDto } from '../common/dto/pagination.dto';
import { CreateGiftCardDto } from './dto/create-gift-card.dto';
import { PurchaseGiftCardDto } from './dto/purchase-gift-card.dto';
import { ApplyGiftCardDto } from './dto/apply-gift-card.dto';

@Controller('gift-cards')
export class GiftCardsController {
  constructor(private giftCardsService: GiftCardsService) {}

  @Post('purchase')
  @UseGuards(JwtAuthGuard)
  purchaseGiftCard(@CurrentUser() user: any, @Body() dto: PurchaseGiftCardDto) {
    return this.giftCardsService.purchaseGiftCard(user.sub, dto);
  }

  @Public()
  @Get('balance/:code')
  checkBalance(@Param('code') code: string) {
    return this.giftCardsService.checkBalance(code);
  }

  @Post('apply')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  applyGiftCard(@Body() dto: ApplyGiftCardDto) {
    return this.giftCardsService.applyGiftCard(dto);
  }

  @Get('my-cards')
  @UseGuards(JwtAuthGuard)
  getUserGiftCards(@CurrentUser() user: any, @Query() paginationDto: PaginationDto) {
    return this.giftCardsService.getUserGiftCards(user.sub, paginationDto);
  }

  // Admin endpoints
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  createGiftCard(@Body() dto: CreateGiftCardDto) {
    return this.giftCardsService.createGiftCard(dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  findAll(@Query() paginationDto: PaginationDto, @Query() filters: any) {
    return this.giftCardsService.findAll(paginationDto, filters);
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  getGiftCardStats() {
    return this.giftCardsService.getGiftCardStats();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  findOne(@Param('id') id: string) {
    return this.giftCardsService.findOne(id);
  }

  @Post(':id/deactivate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  deactivateGiftCard(@Param('id') id: string) {
    return this.giftCardsService.deactivateGiftCard(id);
  }
}
