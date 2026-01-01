import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Parser } from 'json2csv';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Generate sales report
   */
  async generateSalesReport(startDate: Date, endDate: Date, format: 'json' | 'csv' = 'json') {
    const orders = await this.prisma.order.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        status: { in: ['DELIVERED', 'COMPLETED'] },
      },
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                name: true,
                sku: true,
                category: {
                  select: { name: true },
                },
              },
            },
          },
        },
        payment: {
          select: {
            paymentMethod: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const reportData = orders.map((order) => ({
      orderNumber: order.orderNumber,
      date: order.createdAt.toISOString(),
      customerName: `${order.user.firstName} ${order.user.lastName}`,
      customerEmail: order.user.email,
      items: order.items.length,
      subtotal: Number(order.subtotal),
      discount: Number(order.discount),
      shipping: Number(order.shippingCost),
      tax: Number(order.tax),
      total: Number(order.total),
      paymentMethod: order.payment?.paymentMethod || 'N/A',
      status: order.status,
    }));

    if (format === 'csv') {
      return this.convertToCSV(reportData);
    }

    return {
      period: { startDate, endDate },
      totalOrders: orders.length,
      totalRevenue: reportData.reduce((sum, o) => sum + o.total, 0),
      averageOrderValue: reportData.length > 0 ? reportData.reduce((sum, o) => sum + o.total, 0) / reportData.length : 0,
      orders: reportData,
    };
  }

  /**
   * Generate product performance report
   */
  async generateProductReport(startDate: Date, endDate: Date, format: 'json' | 'csv' = 'json') {
    const products = await this.prisma.orderItem.groupBy({
      by: ['productId'],
      where: {
        order: {
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
          status: { in: ['DELIVERED', 'COMPLETED'] },
        },
      },
      _sum: {
        quantity: true,
        total: true,
      },
      _count: true,
    });

    const reportData = await Promise.all(
      products.map(async (item) => {
        const product = await this.prisma.product.findUnique({
          where: { id: item.productId },
          select: {
            name: true,
            sku: true,
            price: true,
            category: {
              select: { name: true },
            },
            brand: {
              select: { name: true },
            },
          },
        });

        return {
          productName: product?.name || 'Unknown',
          sku: product?.sku || 'N/A',
          category: product?.category?.name || 'N/A',
          brand: product?.brand?.name || 'N/A',
          unitsSold: item._sum.quantity || 0,
          revenue: Number(item._sum.total || 0),
          ordersCount: item._count,
          averagePrice: Number(item._sum.total || 0) / (item._sum.quantity || 1),
        };
      }),
    );

    reportData.sort((a, b) => b.revenue - a.revenue);

    if (format === 'csv') {
      return this.convertToCSV(reportData);
    }

    return {
      period: { startDate, endDate },
      totalProducts: reportData.length,
      totalUnitsSold: reportData.reduce((sum, p) => sum + p.unitsSold, 0),
      totalRevenue: reportData.reduce((sum, p) => sum + p.revenue, 0),
      products: reportData,
    };
  }

  /**
   * Generate customer report
   */
  async generateCustomerReport(startDate: Date, endDate: Date, format: 'json' | 'csv' = 'json') {
    const customers = await this.prisma.order.groupBy({
      by: ['userId'],
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      _sum: {
        total: true,
      },
      _count: true,
    });

    const reportData = await Promise.all(
      customers.map(async (item) => {
        const user = await this.prisma.user.findUnique({
          where: { id: item.userId },
          select: {
            email: true,
            firstName: true,
            lastName: true,
            createdAt: true,
          },
        });

        const lastOrder = await this.prisma.order.findFirst({
          where: { userId: item.userId },
          orderBy: { createdAt: 'desc' },
          select: { createdAt: true },
        });

        return {
          customerName: user ? `${user.firstName} ${user.lastName}` : 'Unknown',
          email: user?.email || 'N/A',
          joinDate: user?.createdAt.toISOString() || 'N/A',
          totalOrders: item._count,
          totalSpent: Number(item._sum.total || 0),
          averageOrderValue: Number(item._sum.total || 0) / item._count,
          lastOrderDate: lastOrder?.createdAt.toISOString() || 'N/A',
        };
      }),
    );

    reportData.sort((a, b) => b.totalSpent - a.totalSpent);

    if (format === 'csv') {
      return this.convertToCSV(reportData);
    }

    return {
      period: { startDate, endDate },
      totalCustomers: reportData.length,
      totalRevenue: reportData.reduce((sum, c) => sum + c.totalSpent, 0),
      averageCustomerValue: reportData.length > 0 ? reportData.reduce((sum, c) => sum + c.totalSpent, 0) / reportData.length : 0,
      customers: reportData,
    };
  }

  /**
   * Generate inventory report
   */
  async generateInventoryReport(format: 'json' | 'csv' = 'json') {
    const inventory = await this.prisma.inventory.findMany({
      include: {
        product: {
          select: {
            name: true,
            sku: true,
            price: true,
            category: {
              select: { name: true },
            },
            brand: {
              select: { name: true },
            },
          },
        },
      },
    });

    const reportData = inventory.map((item) => ({
      productName: item.product.name,
      sku: item.product.sku,
      category: item.product.category?.name || 'N/A',
      brand: item.product.brand?.name || 'N/A',
      quantity: item.quantity,
      reserved: item.reserved,
      available: item.available,
      lowStockThreshold: item.lowStockThreshold,
      status: item.quantity === 0 ? 'Out of Stock' : item.quantity <= item.lowStockThreshold ? 'Low Stock' : 'In Stock',
      value: Number(item.product.price) * item.quantity,
    }));

    if (format === 'csv') {
      return this.convertToCSV(reportData);
    }

    return {
      totalProducts: reportData.length,
      outOfStock: reportData.filter((i) => i.quantity === 0).length,
      lowStock: reportData.filter((i) => i.quantity > 0 && i.quantity <= i.lowStockThreshold).length,
      totalValue: reportData.reduce((sum, i) => sum + i.value, 0),
      inventory: reportData,
    };
  }

  /**
   * Convert data to CSV format
   */
  private convertToCSV(data: any[]): string {
    if (data.length === 0) {
      return '';
    }

    const fields = Object.keys(data[0]);
    const parser = new Parser({ fields });
    return parser.parse(data);
  }

  /**
   * Generate comprehensive business report
   */
  async generateBusinessReport(startDate: Date, endDate: Date) {
    const [salesData, productData, customerData, inventoryData] = await Promise.all([
      this.generateSalesReport(startDate, endDate, 'json'),
      this.generateProductReport(startDate, endDate, 'json'),
      this.generateCustomerReport(startDate, endDate, 'json'),
      this.generateInventoryReport('json'),
    ]);

    return {
      period: { startDate, endDate },
      generatedAt: new Date().toISOString(),
      sales: {
        totalOrders: salesData.totalOrders,
        totalRevenue: salesData.totalRevenue,
        averageOrderValue: salesData.averageOrderValue,
      },
      products: {
        totalProducts: productData.totalProducts,
        totalUnitsSold: productData.totalUnitsSold,
        revenue: productData.totalRevenue,
      },
      customers: {
        totalCustomers: customerData.totalCustomers,
        totalRevenue: customerData.totalRevenue,
        averageCustomerValue: customerData.averageCustomerValue,
      },
      inventory: {
        totalProducts: inventoryData.totalProducts,
        outOfStock: inventoryData.outOfStock,
        lowStock: inventoryData.lowStock,
        totalValue: inventoryData.totalValue,
      },
    };
  }
}
