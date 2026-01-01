import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from './storage.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { AddProductImagesDto } from './dto/add-product-images.dto';
import { generateSlug } from '../common/utils/slug.util';
import { getPaginationParams, createPaginatedResponse } from '../common/utils/pagination.util';
import { PaginationDto } from '../common/dto/pagination.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class ProductsService {
  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
  ) {}

  async create(dto: CreateProductDto) {
    const slug = generateSlug(dto.name);

    const existingProduct = await this.prisma.product.findUnique({
      where: { slug },
    });

    if (existingProduct) {
      throw new BadRequestException('Product with this name already exists');
    }

    // Verify category exists
    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Verify brand exists if provided
    if (dto.brandId) {
      const brand = await this.prisma.brand.findUnique({
        where: { id: dto.brandId },
      });

      if (!brand) {
        throw new NotFoundException('Brand not found');
      }
    }

    const product = await this.prisma.product.create({
      data: {
        name: dto.name,
        slug,
        description: dto.description,
        shortDescription: dto.shortDescription,
        price: dto.price,
        compareAtPrice: dto.compareAtPrice,
        cost: dto.cost,
        sku: dto.sku,
        barcode: dto.barcode,
        categoryId: dto.categoryId,
        brandId: dto.brandId,
        isActive: dto.isActive ?? true,
        isFeatured: dto.isFeatured ?? false,
        weight: dto.weight,
        dimensions: dto.dimensions,
        metaTitle: dto.metaTitle,
        metaDescription: dto.metaDescription,
        metaKeywords: dto.metaKeywords,
      },
      include: {
        category: true,
        brand: true,
        images: true,
      },
    });

    // Create inventory record
    await this.prisma.inventory.create({
      data: {
        productId: product.id,
        quantity: 0,
        available: 0,
        lowStockThreshold: 10,
      },
    });

    return product;
  }

  async findAll(paginationDto: PaginationDto, filters?: any) {
    const { skip, take, page, limit } = getPaginationParams(paginationDto);

    const where: Prisma.ProductWhereInput = {};

    if (filters?.isActive !== undefined) {
      where.isActive = filters.isActive === 'true';
    }

    if (filters?.isFeatured !== undefined) {
      where.isFeatured = filters.isFeatured === 'true';
    }

    if (filters?.categoryId) {
      where.categoryId = filters.categoryId;
    }

    if (filters?.brandId) {
      where.brandId = filters.brandId;
    }

    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
        { sku: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters?.minPrice || filters?.maxPrice) {
      where.price = {};
      if (filters.minPrice) {
        where.price.gte = parseFloat(filters.minPrice);
      }
      if (filters.maxPrice) {
        where.price.lte = parseFloat(filters.maxPrice);
      }
    }

    const orderBy: any = {};
    if (paginationDto.sortBy) {
      orderBy[paginationDto.sortBy] = paginationDto.sortOrder || 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          brand: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          images: {
            orderBy: { sortOrder: 'asc' },
          },
          inventory: {
            select: {
              quantity: true,
              available: true,
              isInStock: true,
            },
          },
          _count: {
            select: {
              reviews: true,
            },
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    // Calculate average rating for each product
    const productsWithRating = await Promise.all(
      products.map(async (product) => {
        const ratingData = await this.prisma.review.aggregate({
          where: { productId: product.id, isApproved: true },
          _avg: { rating: true },
        });

        return {
          ...product,
          averageRating: ratingData._avg.rating || 0,
          reviewCount: product._count.reviews,
        };
      }),
    );

    return createPaginatedResponse(productsWithRating, total, { page, limit });
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        brand: true,
        images: {
          orderBy: { sortOrder: 'asc' },
        },
        variants: {
          where: { isActive: true },
        },
        inventory: true,
        reviews: {
          where: { isApproved: true },
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Calculate average rating
    const ratingData = await this.prisma.review.aggregate({
      where: { productId: product.id, isApproved: true },
      _avg: { rating: true },
      _count: true,
    });

    return {
      ...product,
      averageRating: ratingData._avg.rating || 0,
      reviewCount: ratingData._count,
    };
  }

  async findBySlug(slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
        brand: true,
        images: {
          orderBy: { sortOrder: 'asc' },
        },
        variants: {
          where: { isActive: true },
        },
        inventory: true,
        reviews: {
          where: { isApproved: true },
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Calculate average rating
    const ratingData = await this.prisma.review.aggregate({
      where: { productId: product.id, isApproved: true },
      _avg: { rating: true },
      _count: true,
    });

    return {
      ...product,
      averageRating: ratingData._avg.rating || 0,
      reviewCount: ratingData._count,
    };
  }

  async update(id: string, dto: UpdateProductDto) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    let slug = product.slug;
    if (dto.name && dto.name !== product.name) {
      slug = generateSlug(dto.name);

      const existingProduct = await this.prisma.product.findUnique({
        where: { slug },
      });

      if (existingProduct && existingProduct.id !== id) {
        throw new BadRequestException('Product with this name already exists');
      }
    }

    // Verify category exists if provided
    if (dto.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
      });

      if (!category) {
        throw new NotFoundException('Category not found');
      }
    }

    // Verify brand exists if provided
    if (dto.brandId) {
      const brand = await this.prisma.brand.findUnique({
        where: { id: dto.brandId },
      });

      if (!brand) {
        throw new NotFoundException('Brand not found');
      }
    }

    const updatedProduct = await this.prisma.product.update({
      where: { id },
      data: {
        ...dto,
        slug,
      },
      include: {
        category: true,
        brand: true,
        images: true,
        inventory: true,
      },
    });

    return updatedProduct;
  }

  async remove(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        images: true,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Delete images from storage
    if (product.images.length > 0) {
      const imageUrls = product.images.map(img => img.url);
      await this.storageService.deleteMultipleFiles(imageUrls);
    }

    // Delete product (will cascade delete images, inventory, etc.)
    await this.prisma.product.delete({
      where: { id },
    });

    return { message: 'Product deleted successfully' };
  }

  async addImages(productId: string, files: Express.Multer.File[]) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // Upload images to Supabase
    const imageUrls = await this.storageService.uploadMultipleFiles(files, 'products');

    // Get current max sort order
    const maxSortOrder = await this.prisma.productImage.findFirst({
      where: { productId },
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });

    const startSortOrder = maxSortOrder ? maxSortOrder.sortOrder + 1 : 0;

    // Create image records
    const images = await Promise.all(
      imageUrls.map((url, index) =>
        this.prisma.productImage.create({
          data: {
            productId,
            url,
            sortOrder: startSortOrder + index,
            isMain: index === 0 && startSortOrder === 0,
          },
        }),
      ),
    );

    return images;
  }

  async removeImage(productId: string, imageId: string) {
    const image = await this.prisma.productImage.findFirst({
      where: { id: imageId, productId },
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    // Delete from storage
    await this.storageService.deleteFile(image.url);

    // Delete from database
    await this.prisma.productImage.delete({
      where: { id: imageId },
    });

    return { message: 'Image deleted successfully' };
  }

  async setMainImage(productId: string, imageId: string) {
    const image = await this.prisma.productImage.findFirst({
      where: { id: imageId, productId },
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    // Unset all main images
    await this.prisma.productImage.updateMany({
      where: { productId, isMain: true },
      data: { isMain: false },
    });

    // Set new main image
    const updatedImage = await this.prisma.productImage.update({
      where: { id: imageId },
      data: { isMain: true },
    });

    return updatedImage;
  }
}
