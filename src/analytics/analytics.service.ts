import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OrderStatus } from '@prisma/client';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getSalesAnalytics(startDate?: Date, endDate?: Date) {
    const where: any = {
      status: { in: [OrderStatus.DELIVERED, OrderStatus.COMPLETED] },
    };

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = startDate;
      }
      if (endDate) {
        where.createdAt.lte = endDate;
      }
    }

    const [totalRevenue, totalOrders, averageOrderValue] = await Promise.all([
      this.prisma.order.aggregate({
        where,
        _sum: { total: true },
      }),
      this.prisma.order.count({ where }),
      this.prisma.order.aggregate({
        where,
        _avg: { total: true },
      }),
    ]);

    return {
      totalRevenue: totalRevenue._sum.total || 0,
      totalOrders,
      averageOrderValue: averageOrderValue._avg.total || 0,
    };
  }

  async getDailySales(days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const orders = await this.prisma.order.groupBy({
      by: ['createdAt'],
      where: {
        createdAt: { gte: startDate },
        status: { in: [OrderStatus.DELIVERED, OrderStatus.COMPLETED] },
      },
      _sum: { total: true },
      _count: true,
    });

    // Group by date
    const dailySales = orders.reduce((acc, order) => {
      const date = new Date(order.createdAt).toISOString().split('T')[0];
      if (!acc[date]) {
        acc[date] = { date, revenue: 0, orders: 0 };
      }
      acc[date].revenue += Number(order._sum.total || 0);
      acc[date].orders += order._count;
      return acc;
    }, {});

    return Object.values(dailySales);
  }

  async getTopSellingProducts(limit: number = 10) {
    const topProducts = await this.prisma.orderItem.groupBy({
      by: ['productId'],
      _sum: { quantity: true, total: true },
      _count: true,
      orderBy: { _sum: { quantity: 'desc' } },
      take: limit,
    });

    const productsWithDetails = await Promise.all(
      topProducts.map(async (item) => {
        const product = await this.prisma.product.findUnique({
          where: { id: item.productId },
          select: {
            id: true,
            name: true,
            slug: true,
            price: true,
            images: {
              where: { isMain: true },
              take: 1,
            },
          },
        });

        return {
          product,
          totalQuantitySold: item._sum.quantity || 0,
          totalRevenue: item._sum.total || 0,
          orderCount: item._count,
        };
      }),
    );

    return productsWithDetails;
  }

  async getCategoryPerformance() {
    const categories = await this.prisma.category.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        slug: true,
      },
    });

    const categoryPerformance = await Promise.all(
      categories.map(async (category) => {
        const [productCount, orderItems] = await Promise.all([
          this.prisma.product.count({
            where: { categoryId: category.id, isActive: true },
          }),
          this.prisma.orderItem.aggregate({
            where: {
              product: { categoryId: category.id },
              order: { status: { in: [OrderStatus.DELIVERED, OrderStatus.COMPLETED] } },
            },
            _sum: { quantity: true, total: true },
            _count: true,
          }),
        ]);

        return {
          category,
          productCount,
          totalSold: orderItems._sum.quantity || 0,
          revenue: orderItems._sum.total || 0,
          orderCount: orderItems._count,
        };
      }),
    );

    return categoryPerformance.sort((a, b) => Number(b.revenue) - Number(a.revenue));
  }

  async getCustomerAnalytics() {
    const [totalCustomers, activeCustomers, newCustomersThisMonth] = await Promise.all([
      this.prisma.user.count({
        where: { role: 'CUSTOMER', deletedAt: null },
      }),
      this.prisma.user.count({
        where: {
          role: 'CUSTOMER',
          isActive: true,
          deletedAt: null,
        },
      }),
      this.prisma.user.count({
        where: {
          role: 'CUSTOMER',
          deletedAt: null,
          createdAt: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      }),
    ]);

    const topCustomers = await this.prisma.order.groupBy({
      by: ['userId'],
      where: { status: { in: [OrderStatus.DELIVERED, OrderStatus.COMPLETED] } },
      _sum: { total: true },
      _count: true,
      orderBy: { _sum: { total: 'desc' } },
      take: 10,
    });

    const topCustomersWithDetails = await Promise.all(
      topCustomers.map(async (customer) => {
        const user = await this.prisma.user.findUnique({
          where: { id: customer.userId },
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        });

        return {
          user,
          totalSpent: customer._sum.total || 0,
          orderCount: customer._count,
        };
      }),
    );

    return {
      totalCustomers,
      activeCustomers,
      newCustomersThisMonth,
      topCustomers: topCustomersWithDetails,
    };
  }

  async getRevenueByPaymentMethod() {
    const payments = await this.prisma.payment.groupBy({
      by: ['paymentMethod'],
      where: { status: 'COMPLETED' },
      _sum: { amount: true },
      _count: true,
    });

    return payments.map((payment) => ({
      paymentMethod: payment.paymentMethod,
      revenue: payment._sum.amount || 0,
      count: payment._count,
    }));
  }

  async getInventoryAnalytics() {
    const [totalProducts, lowStockCount, outOfStockCount, totalInventoryValue] = await Promise.all([
      this.prisma.product.count({ where: { isActive: true } }),
      this.prisma.inventory.count({
        where: {
          quantity: {
            lte: this.prisma.inventory.fields.lowStockThreshold,
            gt: 0,
          },
        },
      }),
      this.prisma.inventory.count({ where: { quantity: 0 } }),
      this.prisma.inventory.aggregate({
        _sum: { quantity: true },
      }),
    ]);

    return {
      totalProducts,
      lowStockCount,
      outOfStockCount,
      totalInventoryValue: totalInventoryValue._sum.quantity || 0,
    };
  }

  async getOrderStatusDistribution() {
    const distribution = await this.prisma.order.groupBy({
      by: ['status'],
      _count: true,
    });

    return distribution.map((item) => ({
      status: item.status,
      count: item._count,
    }));
  }
}
