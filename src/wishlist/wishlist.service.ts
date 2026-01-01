import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AddToWishlistDto } from './dto/add-to-wishlist.dto';

@Injectable()
export class WishlistService {
  constructor(private prisma: PrismaService) {}

  async getWishlist(userId: string) {
    let wishlist = await this.prisma.wishlist.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: {
                  where: { isMain: true },
                  take: 1,
                },
                inventory: {
                  select: {
                    quantity: true,
                    available: true,
                    isInStock: true,
                  },
                },
                category: {
                  select: {
                    name: true,
                    slug: true,
                  },
                },
                brand: {
                  select: {
                    name: true,
                    slug: true,
                  },
                },
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!wishlist) {
      // Create wishlist if doesn't exist
      wishlist = await this.prisma.wishlist.create({
        data: { userId },
        include: {
          items: {
            include: {
              product: {
                include: {
                  images: {
                    where: { isMain: true },
                    take: 1,
                  },
                  inventory: {
                    select: {
                      quantity: true,
                      available: true,
                      isInStock: true,
                    },
                  },
                  category: {
                    select: {
                      name: true,
                      slug: true,
                    },
                  },
                  brand: {
                    select: {
                      name: true,
                      slug: true,
                    },
                  },
                },
              },
            },
          },
        },
      });
    }

    // Calculate average rating for each product
    const itemsWithRating = await Promise.all(
      wishlist.items.map(async (item) => {
        const ratingData = await this.prisma.review.aggregate({
          where: { productId: item.productId, isApproved: true },
          _avg: { rating: true },
          _count: true,
        });

        return {
          ...item,
          product: {
            ...item.product,
            averageRating: ratingData._avg.rating || 0,
            reviewCount: ratingData._count,
          },
        };
      }),
    );

    return {
      ...wishlist,
      items: itemsWithRating,
      totalItems: wishlist.items.length,
    };
  }

  async addToWishlist(userId: string, dto: AddToWishlistDto) {
    // Verify product exists
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Get or create wishlist
    let wishlist = await this.prisma.wishlist.findUnique({
      where: { userId },
    });

    if (!wishlist) {
      wishlist = await this.prisma.wishlist.create({
        data: { userId },
      });
    }

    // Check if item already exists
    const existingItem = await this.prisma.wishlistItem.findUnique({
      where: {
        wishlistId_productId: {
          wishlistId: wishlist.id,
          productId: dto.productId,
        },
      },
    });

    if (existingItem) {
      throw new ConflictException('Product already in wishlist');
    }

    const wishlistItem = await this.prisma.wishlistItem.create({
      data: {
        wishlistId: wishlist.id,
        productId: dto.productId,
      },
      include: {
        product: {
          include: {
            images: {
              where: { isMain: true },
              take: 1,
            },
            inventory: {
              select: {
                isInStock: true,
              },
            },
          },
        },
      },
    });

    return wishlistItem;
  }

  async removeFromWishlist(userId: string, itemId: string) {
    const wishlistItem = await this.prisma.wishlistItem.findFirst({
      where: {
        id: itemId,
        wishlist: { userId },
      },
    });

    if (!wishlistItem) {
      throw new NotFoundException('Wishlist item not found');
    }

    await this.prisma.wishlistItem.delete({
      where: { id: itemId },
    });

    return { message: 'Item removed from wishlist' };
  }

  async clearWishlist(userId: string) {
    const wishlist = await this.prisma.wishlist.findUnique({
      where: { userId },
    });

    if (!wishlist) {
      throw new NotFoundException('Wishlist not found');
    }

    await this.prisma.wishlistItem.deleteMany({
      where: { wishlistId: wishlist.id },
    });

    return { message: 'Wishlist cleared successfully' };
  }

  async checkProductInWishlist(userId: string, productId: string) {
    const wishlist = await this.prisma.wishlist.findUnique({
      where: { userId },
    });

    if (!wishlist) {
      return { inWishlist: false };
    }

    const item = await this.prisma.wishlistItem.findUnique({
      where: {
        wishlistId_productId: {
          wishlistId: wishlist.id,
          productId,
        },
      },
    });

    return { inWishlist: !!item };
  }

  async getWishlistCount(userId: string) {
    const wishlist = await this.prisma.wishlist.findUnique({
      where: { userId },
      include: {
        _count: {
          select: {
            items: true,
          },
        },
      },
    });

    return { count: wishlist?._count.items || 0 };
  }
}
