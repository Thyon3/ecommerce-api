import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateInventoryDto } from './dto/update-inventory.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { getPaginationParams, createPaginatedResponse } from '../common/utils/pagination.util';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class InventoryService {
  constructor(private prisma: PrismaService) {}

  async getInventory(productId: string) {
    const inventory = await this.prisma.inventory.findUnique({
      where: { productId },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
            price: true,
          },
        },
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    return inventory;
  }

  async getAllInventory(paginationDto: PaginationDto, filters?: any) {
    const { skip, take, page, limit } = getPaginationParams(paginationDto);

    const where: any = {};

    if (filters?.lowStock === 'true') {
      where.quantity = {
        lte: this.prisma.inventory.fields.lowStockThreshold,
      };
    }

    if (filters?.outOfStock === 'true') {
      where.quantity = 0;
    }

    if (filters?.isInStock !== undefined) {
      where.isInStock = filters.isInStock === 'true';
    }

    const [inventory, total] = await Promise.all([
      this.prisma.inventory.findMany({
        where,
        skip,
        take,
        orderBy: { updatedAt: 'desc' },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
              price: true,
              isActive: true,
            },
          },
        },
      }),
      this.prisma.inventory.count({ where }),
    ]);

    return createPaginatedResponse(inventory, total, { page, limit });
  }

  async updateInventory(productId: string, dto: UpdateInventoryDto) {
    const inventory = await this.prisma.inventory.findUnique({
      where: { productId },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    const quantity = dto.quantity ?? inventory.quantity;
    const reserved = dto.reserved ?? inventory.reserved;
    const available = quantity - reserved;
    const isInStock = available > 0;

    const updatedInventory = await this.prisma.inventory.update({
      where: { productId },
      data: {
        quantity,
        reserved,
        available,
        isInStock,
        lowStockThreshold: dto.lowStockThreshold ?? inventory.lowStockThreshold,
        lastRestockedAt: dto.quantity && dto.quantity > inventory.quantity ? new Date() : undefined,
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
          },
        },
      },
    });

    return updatedInventory;
  }

  async adjustStock(productId: string, dto: AdjustStockDto) {
    const inventory = await this.prisma.inventory.findUnique({
      where: { productId },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    let newQuantity = inventory.quantity;

    if (dto.type === 'add') {
      newQuantity += dto.quantity;
    } else if (dto.type === 'subtract') {
      newQuantity -= dto.quantity;
      if (newQuantity < 0) {
        throw new BadRequestException('Insufficient stock');
      }
    } else if (dto.type === 'set') {
      newQuantity = dto.quantity;
    }

    const available = newQuantity - inventory.reserved;
    const isInStock = available > 0;

    const updatedInventory = await this.prisma.inventory.update({
      where: { productId },
      data: {
        quantity: newQuantity,
        available,
        isInStock,
        lastRestockedAt: dto.type === 'add' ? new Date() : undefined,
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
          },
        },
      },
    });

    return updatedInventory;
  }

  async reserveStock(productId: string, quantity: number) {
    const inventory = await this.prisma.inventory.findUnique({
      where: { productId },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    if (inventory.available < quantity) {
      throw new BadRequestException('Insufficient stock available');
    }

    const updatedInventory = await this.prisma.inventory.update({
      where: { productId },
      data: {
        reserved: inventory.reserved + quantity,
        available: inventory.available - quantity,
      },
    });

    return updatedInventory;
  }

  async releaseStock(productId: string, quantity: number) {
    const inventory = await this.prisma.inventory.findUnique({
      where: { productId },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    if (inventory.reserved < quantity) {
      throw new BadRequestException('Cannot release more than reserved');
    }

    const updatedInventory = await this.prisma.inventory.update({
      where: { productId },
      data: {
        reserved: inventory.reserved - quantity,
        available: inventory.available + quantity,
      },
    });

    return updatedInventory;
  }

  async confirmStock(productId: string, quantity: number) {
    const inventory = await this.prisma.inventory.findUnique({
      where: { productId },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    if (inventory.reserved < quantity) {
      throw new BadRequestException('Cannot confirm more than reserved');
    }

    const newQuantity = inventory.quantity - quantity;
    const newReserved = inventory.reserved - quantity;
    const available = newQuantity - newReserved;
    const isInStock = available > 0;

    const updatedInventory = await this.prisma.inventory.update({
      where: { productId },
      data: {
        quantity: newQuantity,
        reserved: newReserved,
        available,
        isInStock,
      },
    });

    return updatedInventory;
  }

  async getLowStockProducts(threshold?: number) {
    const inventories = await this.prisma.inventory.findMany({
      where: {
        OR: [
          { quantity: { lte: threshold || 10 } },
          {
            quantity: {
              lte: this.prisma.inventory.fields.lowStockThreshold,
            },
          },
        ],
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
            price: true,
            isActive: true,
          },
        },
      },
      orderBy: { quantity: 'asc' },
    });

    return inventories;
  }

  async getInventoryStats() {
    const [totalProducts, inStock, outOfStock, lowStock, totalValue] = await Promise.all([
      this.prisma.inventory.count(),
      this.prisma.inventory.count({
        where: { isInStock: true },
      }),
      this.prisma.inventory.count({
        where: { quantity: 0 },
      }),
      this.prisma.inventory.count({
        where: {
          quantity: {
            lte: this.prisma.inventory.fields.lowStockThreshold,
          },
        },
      }),
      this.prisma.inventory.aggregate({
        _sum: {
          quantity: true,
        },
      }),
    ]);

    return {
      totalProducts,
      inStock,
      outOfStock,
      lowStock,
      totalQuantity: totalValue._sum.quantity || 0,
    };
  }
}
