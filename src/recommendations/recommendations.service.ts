import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RecommendationsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get personalized product recommendations based on user behavior
   */
  async getPersonalizedRecommendations(userId: string, limit: number = 10) {
    // Get user's order history
    const userOrders = await this.prisma.orderItem.findMany({
      where: {
        order: { userId, status: 'DELIVERED' },
      },
      select: {
        productId: true,
        product: {
          select: {
            categoryId: true,
            brandId: true,
          },
        },
      },
    });

    const purchasedProductIds = userOrders.map((item) => item.productId);
    const categoryIds = [...new Set(userOrders.map((item) => item.product.categoryId))];
    const brandIds = [...new Set(userOrders.map((item) => item.product.brandId).filter(Boolean))];

    // Get user's wishlist
    const wishlist = await this.prisma.wishlistItem.findMany({
      where: { wishlist: { userId } },
      select: { productId: true },
    });

    const wishlistProductIds = wishlist.map((item) => item.productId);

    // Recommend products from same categories and brands that user hasn't purchased
    const recommendations = await this.prisma.product.findMany({
      where: {
        OR: [
          { categoryId: { in: categoryIds } },
          { brandId: { in: brandIds } },
        ],
        AND: [
          { id: { notIn: [...purchasedProductIds, ...wishlistProductIds] } },
          { isActive: true },
        ],
      },
      take: limit,
      include: {
        images: {
          where: { isMain: true },
          take: 1,
        },
        category: {
          select: { name: true },
        },
        brand: {
          select: { name: true },
        },
        inventory: {
          select: { isInStock: true },
        },
      },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    });

    // Calculate average rating for each product
    const productsWithRating = await Promise.all(
      recommendations.map(async (product) => {
        const avgRating = await this.prisma.review.aggregate({
          where: { productId: product.id, isApproved: true },
          _avg: { rating: true },
        });

        return {
          ...product,
          averageRating: avgRating._avg.rating || 0,
          recommendationReason: this.getRecommendationReason(product, categoryIds, brandIds),
        };
      }),
    );

    return productsWithRating;
  }

  /**
   * Get frequently bought together products
   */
  async getFrequentlyBoughtTogether(productId: string, limit: number = 5) {
    // Find orders that contain this product
    const ordersWithProduct = await this.prisma.orderItem.findMany({
      where: { productId },
      select: { orderId: true },
    });

    const orderIds = ordersWithProduct.map((item) => item.orderId);

    // Find other products in those orders
    const relatedProducts = await this.prisma.orderItem.groupBy({
      by: ['productId'],
      where: {
        orderId: { in: orderIds },
        productId: { not: productId },
      },
      _count: true,
      orderBy: { _count: { productId: 'desc' } },
      take: limit,
    });

    // Get product details
    const products = await Promise.all(
      relatedProducts.map(async (item) => {
        const product = await this.prisma.product.findUnique({
          where: { id: item.productId },
          include: {
            images: {
              where: { isMain: true },
              take: 1,
            },
            inventory: {
              select: { isInStock: true },
            },
          },
        });

        const avgRating = await this.prisma.review.aggregate({
          where: { productId: item.productId, isApproved: true },
          _avg: { rating: true },
        });

        return {
          ...product,
          averageRating: avgRating._avg.rating || 0,
          boughtTogetherCount: item._count,
        };
      }),
    );

    return products.filter((p) => p.isActive);
  }

  /**
   * Get similar products based on category and attributes
   */
  async getSimilarProducts(productId: string, limit: number = 8) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: {
        categoryId: true,
        brandId: true,
        price: true,
      },
    });

    if (!product) {
      return [];
    }

    const priceRange = {
      min: Number(product.price) * 0.7,
      max: Number(product.price) * 1.3,
    };

    const similarProducts = await this.prisma.product.findMany({
      where: {
        id: { not: productId },
        categoryId: product.categoryId,
        isActive: true,
        price: {
          gte: priceRange.min,
          lte: priceRange.max,
        },
      },
      take: limit,
      include: {
        images: {
          where: { isMain: true },
          take: 1,
        },
        brand: {
          select: { name: true },
        },
        inventory: {
          select: { isInStock: true },
        },
      },
      orderBy: [
        { brandId: product.brandId ? 'asc' : 'desc' },
        { isFeatured: 'desc' },
      ],
    });

    const productsWithRating = await Promise.all(
      similarProducts.map(async (prod) => {
        const avgRating = await this.prisma.review.aggregate({
          where: { productId: prod.id, isApproved: true },
          _avg: { rating: true },
        });

        return {
          ...prod,
          averageRating: avgRating._avg.rating || 0,
        };
      }),
    );

    return productsWithRating;
  }

  /**
   * Get trending products based on recent orders and views
   */
  async getTrendingProducts(limit: number = 10, days: number = 7) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Get products with most orders in last N days
    const trendingProducts = await this.prisma.orderItem.groupBy({
      by: ['productId'],
      where: {
        order: {
          createdAt: { gte: startDate },
          status: { in: ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'] },
        },
      },
      _sum: { quantity: true },
      _count: true,
      orderBy: { _sum: { quantity: 'desc' } },
      take: limit,
    });

    const products = await Promise.all(
      trendingProducts.map(async (item) => {
        const product = await this.prisma.product.findUnique({
          where: { id: item.productId },
          include: {
            images: {
              where: { isMain: true },
              take: 1,
            },
            category: {
              select: { name: true },
            },
            brand: {
              select: { name: true },
            },
            inventory: {
              select: { isInStock: true },
            },
          },
        });

        const avgRating = await this.prisma.review.aggregate({
          where: { productId: item.productId, isApproved: true },
          _avg: { rating: true },
        });

        return {
          ...product,
          averageRating: avgRating._avg.rating || 0,
          orderCount: item._count,
          totalSold: item._sum.quantity,
        };
      }),
    );

    return products.filter((p) => p && p.isActive);
  }

  /**
   * Get new arrivals
   */
  async getNewArrivals(limit: number = 12) {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const products = await this.prisma.product.findMany({
      where: {
        isActive: true,
        createdAt: { gte: thirtyDaysAgo },
      },
      take: limit,
      include: {
        images: {
          where: { isMain: true },
          take: 1,
        },
        category: {
          select: { name: true },
        },
        brand: {
          select: { name: true },
        },
        inventory: {
          select: { isInStock: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const productsWithRating = await Promise.all(
      products.map(async (product) => {
        const avgRating = await this.prisma.review.aggregate({
          where: { productId: product.id, isApproved: true },
          _avg: { rating: true },
        });

        return {
          ...product,
          averageRating: avgRating._avg.rating || 0,
        };
      }),
    );

    return productsWithRating;
  }

  /**
   * Get best sellers
   */
  async getBestSellers(limit: number = 10) {
    const bestSellers = await this.prisma.orderItem.groupBy({
      by: ['productId'],
      where: {
        order: {
          status: { in: ['DELIVERED', 'COMPLETED'] },
        },
      },
      _sum: { quantity: true },
      _count: true,
      orderBy: { _sum: { quantity: 'desc' } },
      take: limit,
    });

    const products = await Promise.all(
      bestSellers.map(async (item) => {
        const product = await this.prisma.product.findUnique({
          where: { id: item.productId },
          include: {
            images: {
              where: { isMain: true },
              take: 1,
            },
            category: {
              select: { name: true },
            },
            brand: {
              select: { name: true },
            },
            inventory: {
              select: { isInStock: true },
            },
          },
        });

        const avgRating = await this.prisma.review.aggregate({
          where: { productId: item.productId, isApproved: true },
          _avg: { rating: true },
        });

        return {
          ...product,
          averageRating: avgRating._avg.rating || 0,
          totalSold: item._sum.quantity,
          orderCount: item._count,
        };
      }),
    );

    return products.filter((p) => p && p.isActive);
  }

  private getRecommendationReason(product: any, categoryIds: string[], brandIds: string[]): string {
    if (categoryIds.includes(product.categoryId) && brandIds.includes(product.brandId)) {
      return 'Based on your favorite brands and categories';
    } else if (brandIds.includes(product.brandId)) {
      return 'From a brand you love';
    } else if (categoryIds.includes(product.categoryId)) {
      return 'Similar to your previous purchases';
    }
    return 'Recommended for you';
  }
}
