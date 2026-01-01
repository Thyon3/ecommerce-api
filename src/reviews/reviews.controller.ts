import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { UserRole } from '@prisma/client';
import { PaginationDto } from '../common/dto/pagination.dto';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

@Controller('reviews')
export class ReviewsController {
  constructor(private reviewsService: ReviewsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  createReview(@CurrentUser() user: any, @Body() dto: CreateReviewDto) {
    return this.reviewsService.createReview(user.sub, dto);
  }

  @Public()
  @Get('product/:productId')
  getProductReviews(@Param('productId') productId: string, @Query() paginationDto: PaginationDto) {
    return this.reviewsService.getProductReviews(productId, paginationDto);
  }

  @Get('my-reviews')
  @UseGuards(JwtAuthGuard)
  getUserReviews(@CurrentUser() user: any, @Query() paginationDto: PaginationDto) {
    return this.reviewsService.getUserReviews(user.sub, paginationDto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  updateReview(@CurrentUser() user: any, @Param('id') reviewId: string, @Body() dto: UpdateReviewDto) {
    return this.reviewsService.updateReview(user.sub, reviewId, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  deleteReview(@CurrentUser() user: any, @Param('id') reviewId: string) {
    return this.reviewsService.deleteReview(user.sub, reviewId);
  }

  // Admin endpoints
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  getAllReviews(@Query() paginationDto: PaginationDto, @Query() filters: any) {
    return this.reviewsService.getAllReviews(paginationDto, filters);
  }

  @Put(':id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  approveReview(@Param('id') reviewId: string) {
    return this.reviewsService.approveReview(reviewId);
  }

  @Delete(':id/reject')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  rejectReview(@Param('id') reviewId: string) {
    return this.reviewsService.rejectReview(reviewId);
  }
}
