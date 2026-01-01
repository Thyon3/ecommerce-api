import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { AdminModule } from './admin/admin.module';
import { ProductsModule } from './products/products.module';
import { CategoriesModule } from './categories/categories.module';
import { BrandsModule } from './brands/brands.module';
import { CartsModule } from './carts/carts.module';
import { OrdersModule } from './orders/orders.module';
import { PaymentsModule } from './payments/payments.module';
import { ReviewsModule } from './reviews/reviews.module';
import { CouponsModule } from './coupons/coupons.module';
import { InventoryModule } from './inventory/inventory.module';
import { ShippingModule } from './shipping/shipping.module';
import { WishlistModule } from './wishlist/wishlist.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { WebhooksModule } from './webhooks/webhooks.module';
import { AuditModule } from './audit/audit.module';
import { RecommendationsModule } from './recommendations/recommendations.module';
import { LoyaltyModule } from './loyalty/loyalty.module';
import { AbandonedCartModule } from './abandoned-cart/abandoned-cart.module';
import { ReportsModule } from './reports/reports.module';
import { GiftCardsModule } from './gift-cards/gift-cards.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 10,
    }]),
    PrismaModule,
    AuthModule,
    UsersModule,
    AdminModule,
    ProductsModule,
    CategoriesModule,
    BrandsModule,
    CartsModule,
    OrdersModule,
    PaymentsModule,
    ReviewsModule,
    CouponsModule,
    InventoryModule,
    ShippingModule,
    WishlistModule,
    NotificationsModule,
    AnalyticsModule,
    WebhooksModule,
    AuditModule,
    RecommendationsModule,
    LoyaltyModule,
    AbandonedCartModule,
    ReportsModule,
    GiftCardsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
