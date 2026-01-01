import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { getPaginationParams, createPaginatedResponse } from '../common/utils/pagination.util';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class LoyaltyService {
  private readonly POINTS_PER_DOLLAR = 10; // 10 points per dollar spent
  private readonly POINTS_VALUE = 0.01; // Each point worth $0.01

  constructor(private prisma: PrismaService) {}

  /**
   * Get user's loyalty account
   */
  async getLoyaltyAccount(userId: string) {
    let account = await this.prisma.loyaltyAccount.findUnique({
      where: { userId },
    });

    if (!account) {
      // Create account if doesn't exist
      account = await this.prisma.loyaltyAccount.create({
        data: {
          userId,
          points: 0,
          lifetimePoints: 0,
          tier: 'BRONZE',
        },
      });
    }

    // Calculate tier benefits
    const tierBenefits = this.getTierBenefits(account.tier);

    return {
      ...account,
      pointsValue: Number(account.points) * this.POINTS_VALUE,
      tierBenefits,
    };
  }

  /**
   * Add points to user account
   */
  async addPoints(userId: string, points: number, reason: string, referenceId?: string) {
    const account = await this.getLoyaltyAccount(userId);

    const newPoints = Number(account.points) + points;
    const newLifetimePoints = Number(account.lifetimePoints) + points;

    // Calculate new tier
    const newTier = this.calculateTier(newLifetimePoints);

    const updatedAccount = await this.prisma.loyaltyAccount.update({
      where: { userId },
      data: {
        points: newPoints,
        lifetimePoints: newLifetimePoints,
        tier: newTier,
      },
    });

    // Log the transaction
    await this.prisma.loyaltyTransaction.create({
      data: {
        userId,
        points,
        type: 'EARN',
        reason,
        referenceId,
        balanceAfter: newPoints,
      },
    });

    return updatedAccount;
  }

  /**
   * Redeem points
   */
  async redeemPoints(userId: string, points: number, reason: string, referenceId?: string) {
    const account = await this.getLoyaltyAccount(userId);

    if (Number(account.points) < points) {
      throw new BadRequestException('Insufficient points');
    }

    const newPoints = Number(account.points) - points;

    const updatedAccount = await this.prisma.loyaltyAccount.update({
      where: { userId },
      data: { points: newPoints },
    });

    // Log the transaction
    await this.prisma.loyaltyTransaction.create({
      data: {
        userId,
        points: -points,
        type: 'REDEEM',
        reason,
        referenceId,
        balanceAfter: newPoints,
      },
    });

    return {
      ...updatedAccount,
      redeemedValue: points * this.POINTS_VALUE,
    };
  }

  /**
   * Award points for order
   */
  async awardPointsForOrder(userId: string, orderId: string, orderTotal: number) {
    const points = Math.floor(orderTotal * this.POINTS_PER_DOLLAR);

    if (points > 0) {
      await this.addPoints(userId, points, `Points earned from order`, orderId);
    }

    return { pointsEarned: points };
  }

  /**
   * Get transaction history
   */
  async getTransactionHistory(userId: string, paginationDto: PaginationDto) {
    const { skip, take, page, limit } = getPaginationParams(paginationDto);

    const [transactions, total] = await Promise.all([
      this.prisma.loyaltyTransaction.findMany({
        where: { userId },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.loyaltyTransaction.count({ where: { userId } }),
    ]);

    return createPaginatedResponse(transactions, total, { page, limit });
  }

  /**
   * Calculate tier based on lifetime points
   */
  private calculateTier(lifetimePoints: number): string {
    if (lifetimePoints >= 50000) return 'PLATINUM';
    if (lifetimePoints >= 25000) return 'GOLD';
    if (lifetimePoints >= 10000) return 'SILVER';
    return 'BRONZE';
  }

  /**
   * Get tier benefits
   */
  private getTierBenefits(tier: string) {
    const benefits = {
      BRONZE: {
        pointsMultiplier: 1,
        discountPercent: 0,
        freeShipping: false,
        prioritySupport: false,
      },
      SILVER: {
        pointsMultiplier: 1.25,
        discountPercent: 5,
        freeShipping: true,
        prioritySupport: false,
      },
      GOLD: {
        pointsMultiplier: 1.5,
        discountPercent: 10,
        freeShipping: true,
        prioritySupport: true,
      },
      PLATINUM: {
        pointsMultiplier: 2,
        discountPercent: 15,
        freeShipping: true,
        prioritySupport: true,
      },
    };

    return benefits[tier] || benefits.BRONZE;
  }

  /**
   * Get leaderboard
   */
  async getLeaderboard(limit: number = 10) {
    const topUsers = await this.prisma.loyaltyAccount.findMany({
      take: limit,
      orderBy: { lifetimePoints: 'desc' },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return topUsers.map((account, index) => ({
      rank: index + 1,
      user: `${account.user.firstName} ${account.user.lastName.charAt(0)}.`,
      points: account.lifetimePoints,
      tier: account.tier,
    }));
  }

  /**
   * Award bonus points (admin)
   */
  async awardBonusPoints(userId: string, points: number, reason: string) {
    return this.addPoints(userId, points, reason);
  }

  /**
   * Get loyalty statistics
   */
  async getLoyaltyStats() {
    const [totalAccounts, tierDistribution, totalPointsIssued, totalPointsRedeemed] =
      await Promise.all([
        this.prisma.loyaltyAccount.count(),
        this.prisma.loyaltyAccount.groupBy({
          by: ['tier'],
          _count: true,
        }),
        this.prisma.loyaltyTransaction.aggregate({
          where: { type: 'EARN' },
          _sum: { points: true },
        }),
        this.prisma.loyaltyTransaction.aggregate({
          where: { type: 'REDEEM' },
          _sum: { points: true },
        }),
      ]);

    return {
      totalAccounts,
      tierDistribution: tierDistribution.map((t) => ({
        tier: t.tier,
        count: t._count,
      })),
      totalPointsIssued: totalPointsIssued._sum.points || 0,
      totalPointsRedeemed: Math.abs(totalPointsRedeemed._sum.points || 0),
      pointsValueIssued: (totalPointsIssued._sum.points || 0) * this.POINTS_VALUE,
      pointsValueRedeemed: Math.abs((totalPointsRedeemed._sum.points || 0) * this.POINTS_VALUE),
    };
  }
}
