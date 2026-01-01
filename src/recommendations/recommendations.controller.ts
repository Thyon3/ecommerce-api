import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { RecommendationsService } from './recommendations.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';

@Controller('recommendations')
export class RecommendationsController {
  constructor(private recommendationsService: RecommendationsService) {}

  @Get('personalized')
  @UseGuards(JwtAuthGuard)
  getPersonalizedRecommendations(@CurrentUser() user: any, @Query('limit') limit?: string) {
    return this.recommendationsService.getPersonalizedRecommendations(
      user.sub,
      limit ? parseInt(limit) : 10,
    );
  }

  @Public()
  @Get('frequently-bought-together/:productId')
  getFrequentlyBoughtTogether(@Param('productId') productId: string, @Query('limit') limit?: string) {
    return this.recommendationsService.getFrequentlyBoughtTogether(
      productId,
      limit ? parseInt(limit) : 5,
    );
  }

  @Public()
  @Get('similar/:productId')
  getSimilarProducts(@Param('productId') productId: string, @Query('limit') limit?: string) {
    return this.recommendationsService.getSimilarProducts(
      productId,
      limit ? parseInt(limit) : 8,
    );
  }

  @Public()
  @Get('trending')
  getTrendingProducts(@Query('limit') limit?: string, @Query('days') days?: string) {
    return this.recommendationsService.getTrendingProducts(
      limit ? parseInt(limit) : 10,
      days ? parseInt(days) : 7,
    );
  }

  @Public()
  @Get('new-arrivals')
  getNewArrivals(@Query('limit') limit?: string) {
    return this.recommendationsService.getNewArrivals(limit ? parseInt(limit) : 12);
  }

  @Public()
  @Get('best-sellers')
  getBestSellers(@Query('limit') limit?: string) {
    return this.recommendationsService.getBestSellers(limit ? parseInt(limit) : 10);
  }
}
