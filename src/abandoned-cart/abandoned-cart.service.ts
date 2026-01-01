import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { getPaginationParams, createPaginatedResponse } from '../common/utils/pagination.util';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class AbandonedCartService {
  private readonly logger = new Logger(AbandonedCartService.name);
  private readonly ABANDONED_THRESHOLD_HOURS = 24; // Cart considered abandoned after 24 hours
  private readonly RECOVERY_EMAIL_DELAY_HOURS = 2; // Send first email after 2 hours

  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
  ) {}

  /**
   * Identify abandoned carts
   */
  async identifyAbandonedCarts() {
    const abandonedThreshold = new Date();
    abandonedThreshold.setHours(abandonedThreshold.getHours() - this.ABANDONED_THRESHOLD_HOURS);

    // Find carts with items that haven't been updated recently and no recent orders
    const abandonedCarts = await this.prisma.cart.findMany({
      where: {
        updatedAt: { lte: abandonedThreshold },
        items: { some: {} }, // Has items
        user: {
          orders: {
            none: {
              createdAt: { gte: abandonedThreshold },
            },
          },
        },
      },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: {
                  where: { isMain: true },
                  take: 1,
                },
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return abandonedCarts;
  }

  /**
   * Create abandoned cart recovery records
   */
  async createRecoveryRecords() {
    const abandonedCarts = await this.identifyAbandonedCarts();
    const created = [];

    for (const cart of abandonedCarts) {
      // Check if recovery record already exists
      const existingRecovery = await this.prisma.abandonedCartRecovery.findFirst({
        where: {
          cartId: cart.id,
          recoveredAt: null,
        },
      });

      if (!existingRecovery) {
        const subtotal = cart.items.reduce((sum, item) => {
          return sum + Number(item.price) * item.quantity;
        }, 0);

        const recovery = await this.prisma.abandonedCartRecovery.create({
          data: {
            cartId: cart.id,
            userId: cart.userId,
            itemCount: cart.items.length,
            cartValue: subtotal,
            recoveryToken: this.generateRecoveryToken(),
          },
        });

        created.push(recovery);
      }
    }

    this.logger.log(`Created ${created.length} abandoned cart recovery records`);
    return created;
  }

  /**
   * Send recovery emails
   */
  async sendRecoveryEmails() {
    const emailThreshold = new Date();
    emailThreshold.setHours(emailThreshold.getHours() - this.RECOVERY_EMAIL_DELAY_HOURS);

    const recoveries = await this.prisma.abandonedCartRecovery.findMany({
      where: {
        recoveredAt: null,
        emailSentAt: null,
        createdAt: { lte: emailThreshold },
      },
      include: {
        cart: {
          include: {
            items: {
              include: {
                product: {
                  include: {
                    images: {
                      where: { isMain: true },
                      take: 1,
                    },
                  },
                },
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
          },
        },
      },
    });

    const sent = [];

    for (const recovery of recoveries) {
      try {
        // Send notification
        await this.notificationsService.create({
          userId: recovery.userId,
          type: 'GENERAL',
          title: 'Your cart is waiting! 🛒',
          message: `Hi ${recovery.user.firstName}, you left ${recovery.itemCount} items in your cart. Complete your purchase now!`,
          metadata: {
            cartId: recovery.cartId,
            recoveryToken: recovery.recoveryToken,
            cartValue: recovery.cartValue,
          },
        });

        // Update recovery record
        await this.prisma.abandonedCartRecovery.update({
          where: { id: recovery.id },
          data: {
            emailSentAt: new Date(),
            emailSentCount: { increment: 1 },
          },
        });

        sent.push(recovery.id);
        this.logger.log(`Sent recovery email for cart ${recovery.cartId}`);

        // TODO: Send actual email via SMTP
        // await this.emailService.sendAbandonedCartEmail(recovery);
      } catch (error) {
        this.logger.error(`Failed to send recovery email for cart ${recovery.cartId}: ${error.message}`);
      }
    }

    return { sent: sent.length, total: recoveries.length };
  }

  /**
   * Mark cart as recovered
   */
  async markAsRecovered(cartId: string, orderId?: string) {
    const recovery = await this.prisma.abandonedCartRecovery.findFirst({
      where: {
        cartId,
        recoveredAt: null,
      },
    });

    if (recovery) {
      await this.prisma.abandonedCartRecovery.update({
        where: { id: recovery.id },
        data: {
          recoveredAt: new Date(),
          orderId,
        },
      });

      this.logger.log(`Cart ${cartId} marked as recovered`);
    }
  }

  /**
   * Get recovery statistics
   */
  async getRecoveryStats(startDate?: Date, endDate?: Date) {
    const where: any = {};

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const [total, recovered, emailsSent, totalValue, recoveredValue] = await Promise.all([
      this.prisma.abandonedCartRecovery.count({ where }),
      this.prisma.abandonedCartRecovery.count({
        where: { ...where, recoveredAt: { not: null } },
      }),
      this.prisma.abandonedCartRecovery.count({
        where: { ...where, emailSentAt: { not: null } },
      }),
      this.prisma.abandonedCartRecovery.aggregate({
        where,
        _sum: { cartValue: true },
      }),
      this.prisma.abandonedCartRecovery.aggregate({
        where: { ...where, recoveredAt: { not: null } },
        _sum: { cartValue: true },
      }),
    ]);

    const recoveryRate = total > 0 ? (recovered / total) * 100 : 0;
    const emailEffectiveness = emailsSent > 0 ? (recovered / emailsSent) * 100 : 0;

    return {
      totalAbandoned: total,
      recovered,
      recoveryRate: recoveryRate.toFixed(2),
      emailsSent,
      emailEffectiveness: emailEffectiveness.toFixed(2),
      totalValue: totalValue._sum.cartValue || 0,
      recoveredValue: recoveredValue._sum.cartValue || 0,
      lostValue: (totalValue._sum.cartValue || 0) - (recoveredValue._sum.cartValue || 0),
    };
  }

  /**
   * Get all abandoned cart recoveries
   */
  async getAllRecoveries(paginationDto: PaginationDto, filters?: any) {
    const { skip, take, page, limit } = getPaginationParams(paginationDto);

    const where: any = {};

    if (filters?.recovered !== undefined) {
      if (filters.recovered === 'true') {
        where.recoveredAt = { not: null };
      } else {
        where.recoveredAt = null;
      }
    }

    if (filters?.emailSent !== undefined) {
      if (filters.emailSent === 'true') {
        where.emailSentAt = { not: null };
      } else {
        where.emailSentAt = null;
      }
    }

    const [recoveries, total] = await Promise.all([
      this.prisma.abandonedCartRecovery.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              email: true,
              firstName: true,
              lastName: true,
            },
          },
          cart: {
            select: {
              items: {
                select: {
                  quantity: true,
                  product: {
                    select: {
                      name: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.abandonedCartRecovery.count({ where }),
    ]);

    return createPaginatedResponse(recoveries, total, { page, limit });
  }

  /**
   * Recover cart via token
   */
  async recoverCartByToken(token: string) {
    const recovery = await this.prisma.abandonedCartRecovery.findFirst({
      where: {
        recoveryToken: token,
        recoveredAt: null,
      },
      include: {
        cart: {
          include: {
            items: {
              include: {
                product: {
                  include: {
                    images: {
                      where: { isMain: true },
                      take: 1,
                    },
                    inventory: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!recovery) {
      return null;
    }

    // Update click tracking
    await this.prisma.abandonedCartRecovery.update({
      where: { id: recovery.id },
      data: {
        clickedAt: new Date(),
      },
    });

    return recovery.cart;
  }

  private generateRecoveryToken(): string {
    return `recovery_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  }

  /**
   * Run automated recovery process (scheduled job)
   */
  async runRecoveryProcess() {
    this.logger.log('Starting abandoned cart recovery process...');

    // Step 1: Identify and create recovery records
    const created = await this.createRecoveryRecords();

    // Step 2: Send recovery emails
    const emailResult = await this.sendRecoveryEmails();

    this.logger.log(
      `Recovery process completed: ${created.length} new recoveries, ${emailResult.sent} emails sent`,
    );

    return {
      newRecoveries: created.length,
      emailsSent: emailResult.sent,
      timestamp: new Date().toISOString(),
    };
  }
}
