import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGiftCardDto } from './dto/create-gift-card.dto';
import { PurchaseGiftCardDto } from './dto/purchase-gift-card.dto';
import { ApplyGiftCardDto } from './dto/apply-gift-card.dto';
import { getPaginationParams, createPaginatedResponse } from '../common/utils/pagination.util';
import { PaginationDto } from '../common/dto/pagination.dto';
import * as crypto from 'crypto';

@Injectable()
export class GiftCardsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Purchase a gift card
   */
  async purchaseGiftCard(userId: string, dto: PurchaseGiftCardDto) {
    const code = this.generateGiftCardCode();

    const giftCard = await this.prisma.giftCard.create({
      data: {
        code,
        initialValue: dto.amount,
        currentValue: dto.amount,
        purchasedBy: userId,
        recipientEmail: dto.recipientEmail,
        recipientName: dto.recipientName,
        message: dto.message,
        expiresAt: dto.expiresAt,
      },
    });

    // TODO: Send email to recipient with gift card code
    // await this.emailService.sendGiftCard(giftCard);

    return giftCard;
  }

  /**
   * Create gift card (Admin)
   */
  async createGiftCard(dto: CreateGiftCardDto) {
    const code = dto.code || this.generateGiftCardCode();

    const existingCard = await this.prisma.giftCard.findUnique({
      where: { code },
    });

    if (existingCard) {
      throw new BadRequestException('Gift card code already exists');
    }

    const giftCard = await this.prisma.giftCard.create({
      data: {
        code,
        initialValue: dto.amount,
        currentValue: dto.amount,
        recipientEmail: dto.recipientEmail,
        recipientName: dto.recipientName,
        message: dto.message,
        expiresAt: dto.expiresAt,
        isActive: dto.isActive ?? true,
      },
    });

    return giftCard;
  }

  /**
   * Check gift card balance
   */
  async checkBalance(code: string) {
    const giftCard = await this.prisma.giftCard.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!giftCard) {
      throw new NotFoundException('Gift card not found');
    }

    if (!giftCard.isActive) {
      throw new BadRequestException('Gift card is not active');
    }

    if (giftCard.expiresAt && new Date() > giftCard.expiresAt) {
      throw new BadRequestException('Gift card has expired');
    }

    return {
      code: giftCard.code,
      currentValue: giftCard.currentValue,
      expiresAt: giftCard.expiresAt,
    };
  }

  /**
   * Apply gift card to order
   */
  async applyGiftCard(dto: ApplyGiftCardDto) {
    const giftCard = await this.prisma.giftCard.findUnique({
      where: { code: dto.code.toUpperCase() },
    });

    if (!giftCard) {
      throw new NotFoundException('Gift card not found');
    }

    if (!giftCard.isActive) {
      throw new BadRequestException('Gift card is not active');
    }

    if (giftCard.expiresAt && new Date() > giftCard.expiresAt) {
      throw new BadRequestException('Gift card has expired');
    }

    if (Number(giftCard.currentValue) <= 0) {
      throw new BadRequestException('Gift card has no remaining balance');
    }

    const amountToUse = Math.min(Number(giftCard.currentValue), dto.orderAmount);

    // Update gift card balance
    await this.prisma.giftCard.update({
      where: { id: giftCard.id },
      data: {
        currentValue: Number(giftCard.currentValue) - amountToUse,
      },
    });

    // Create usage record
    await this.prisma.giftCardUsage.create({
      data: {
        giftCardId: giftCard.id,
        orderId: dto.orderId,
        amountUsed: amountToUse,
      },
    });

    return {
      amountApplied: amountToUse,
      remainingBalance: Number(giftCard.currentValue) - amountToUse,
    };
  }

  /**
   * Get gift card details
   */
  async findOne(id: string) {
    const giftCard = await this.prisma.giftCard.findUnique({
      where: { id },
      include: {
        purchaser: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        usages: {
          include: {
            order: {
              select: {
                orderNumber: true,
                createdAt: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!giftCard) {
      throw new NotFoundException('Gift card not found');
    }

    return giftCard;
  }

  /**
   * Get all gift cards (Admin)
   */
  async findAll(paginationDto: PaginationDto, filters?: any) {
    const { skip, take, page, limit } = getPaginationParams(paginationDto);

    const where: any = {};

    if (filters?.isActive !== undefined) {
      where.isActive = filters.isActive === 'true';
    }

    if (filters?.search) {
      where.OR = [
        { code: { contains: filters.search, mode: 'insensitive' } },
        { recipientEmail: { contains: filters.search, mode: 'insensitive' } },
        { recipientName: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [giftCards, total] = await Promise.all([
      this.prisma.giftCard.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          purchaser: {
            select: {
              email: true,
              firstName: true,
              lastName: true,
            },
          },
          _count: {
            select: {
              usages: true,
            },
          },
        },
      }),
      this.prisma.giftCard.count({ where }),
    ]);

    return createPaginatedResponse(giftCards, total, { page, limit });
  }

  /**
   * Get user's purchased gift cards
   */
  async getUserGiftCards(userId: string, paginationDto: PaginationDto) {
    const { skip, take, page, limit } = getPaginationParams(paginationDto);

    const [giftCards, total] = await Promise.all([
      this.prisma.giftCard.findMany({
        where: { purchasedBy: userId },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          usages: {
            select: {
              amountUsed: true,
              createdAt: true,
            },
          },
        },
      }),
      this.prisma.giftCard.count({ where: { purchasedBy: userId } }),
    ]);

    return createPaginatedResponse(giftCards, total, { page, limit });
  }

  /**
   * Deactivate gift card
   */
  async deactivateGiftCard(id: string) {
    const giftCard = await this.prisma.giftCard.findUnique({
      where: { id },
    });

    if (!giftCard) {
      throw new NotFoundException('Gift card not found');
    }

    await this.prisma.giftCard.update({
      where: { id },
      data: { isActive: false },
    });

    return { message: 'Gift card deactivated successfully' };
  }

  /**
   * Generate unique gift card code
   */
  private generateGiftCardCode(): string {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = 'GC-';

    for (let i = 0; i < 12; i++) {
      if (i > 0 && i % 4 === 0) {
        code += '-';
      }
      code += characters.charAt(Math.floor(Math.random() * characters.length));
    }

    return code;
  }

  /**
   * Get gift card statistics
   */
  async getGiftCardStats() {
    const [totalCards, activeCards, totalValue, totalUsed, totalRemaining] = await Promise.all([
      this.prisma.giftCard.count(),
      this.prisma.giftCard.count({ where: { isActive: true } }),
      this.prisma.giftCard.aggregate({
        _sum: { initialValue: true },
      }),
      this.prisma.giftCardUsage.aggregate({
        _sum: { amountUsed: true },
      }),
      this.prisma.giftCard.aggregate({
        where: { isActive: true },
        _sum: { currentValue: true },
      }),
    ]);

    return {
      totalCards,
      activeCards,
      totalValueIssued: totalValue._sum.initialValue || 0,
      totalValueUsed: totalUsed._sum.amountUsed || 0,
      totalValueRemaining: totalRemaining._sum.currentValue || 0,
    };
  }
}
