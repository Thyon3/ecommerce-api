import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { InventoryService } from '../inventory/inventory.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrderStatus } from '@prisma/client';
import { generateOrderNumber } from '../common/utils/order-number.util';
import { getPaginationParams, createPaginatedResponse } from '../common/utils/pagination.util';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private inventoryService: InventoryService,
  ) {}

  async createOrder(userId: string, dto: CreateOrderDto) {
    // Verify address exists
    const address = await this.prisma.address.findFirst({
      where: { id: dto.addressId, userId },
    });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    // Get cart items
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              include: {
                inventory: true,
              },
            },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    // Validate stock availability and calculate totals
    let subtotal = 0;
    const orderItems = [];

    for (const item of cart.items) {
      if (!item.product.isActive) {
        throw new BadRequestException(`Product ${item.product.name} is not available`);
      }

      if (item.product.inventory.available < item.quantity) {
        throw new BadRequestException(`Insufficient stock for ${item.product.name}`);
      }

      const itemTotal = Number(item.price) * item.quantity;
      subtotal += itemTotal;

      orderItems.push({
        productId: item.productId,
        quantity: item.quantity,
        price: item.price,
        total: itemTotal,
      });
    }

    // Apply coupon if provided
    let discount = 0;
    let couponId = null;

    if (dto.couponCode) {
      const coupon = await this.prisma.coupon.findUnique({
        where: { code: dto.couponCode },
      });

      if (!coupon) {
        throw new BadRequestException('Invalid coupon code');
      }

      if (!coupon.isActive) {
        throw new BadRequestException('Coupon is not active');
      }

      if (coupon.expiresAt && new Date() > coupon.expiresAt) {
        throw new BadRequestException('Coupon has expired');
      }

      if (coupon.startsAt && new Date() < coupon.startsAt) {
        throw new BadRequestException('Coupon is not yet valid');
      }

      if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
        throw new BadRequestException('Coupon usage limit reached');
      }

      if (coupon.userSpecific && !coupon.allowedUserIds.includes(userId)) {
        throw new BadRequestException('Coupon is not valid for this user');
      }

      if (coupon.minPurchase && subtotal < Number(coupon.minPurchase)) {
        throw new BadRequestException(`Minimum purchase of ${coupon.minPurchase} required`);
      }

      // Calculate discount
      if (coupon.type === 'PERCENTAGE') {
        discount = (subtotal * Number(coupon.value)) / 100;
        if (coupon.maxDiscount && discount > Number(coupon.maxDiscount)) {
          discount = Number(coupon.maxDiscount);
        }
      } else {
        discount = Number(coupon.value);
      }

      couponId = coupon.id;
    }

    // Calculate tax and shipping
    const tax = dto.tax || 0;
    const shippingCost = dto.shippingCost || 0;
    const total = subtotal - discount + tax + shippingCost;

    // Create order in transaction
    const order = await this.prisma.$transaction(async (prisma) => {
      // Reserve stock
      for (const item of cart.items) {
        await this.inventoryService.reserveStock(item.productId, item.quantity);
      }

      // Create order
      const newOrder = await prisma.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId,
          addressId: dto.addressId,
          status: OrderStatus.PENDING,
          subtotal,
          discount,
          shippingCost,
          tax,
          total,
          couponId,
          notes: dto.notes,
          items: {
            create: orderItems,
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
          shippingAddress: true,
          coupon: true,
        },
      });

      // Update coupon usage
      if (couponId) {
        await prisma.coupon.update({
          where: { id: couponId },
          data: { usageCount: { increment: 1 } },
        });
      }

      // Clear cart
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id },
      });

      return newOrder;
    });

    return order;
  }

  async getUserOrders(userId: string, paginationDto: PaginationDto, filters?: any) {
    const { skip, take, page, limit } = getPaginationParams(paginationDto);

    const where: any = { userId };

    if (filters?.status) {
      where.status = filters.status;
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  images: {
                    where: { isMain: true },
                    take: 1,
                  },
                },
              },
            },
          },
          shippingAddress: true,
          payment: {
            select: {
              status: true,
              paymentMethod: true,
            },
          },
          shipment: {
            select: {
              trackingNumber: true,
              carrier: true,
              shippedAt: true,
              deliveredAt: true,
            },
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return createPaginatedResponse(orders, total, { page, limit });
  }

  async getOrderById(userId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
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
        shippingAddress: true,
        coupon: true,
        payment: true,
        shipment: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async getOrderByNumber(userId: string, orderNumber: string) {
    const order = await this.prisma.order.findFirst({
      where: { orderNumber, userId },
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
        shippingAddress: true,
        coupon: true,
        payment: true,
        shipment: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async cancelOrder(userId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      include: {
        items: true,
        payment: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status === OrderStatus.DELIVERED || order.status === OrderStatus.SHIPPED) {
      throw new BadRequestException('Cannot cancel order that is already shipped or delivered');
    }

    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('Order is already cancelled');
    }

    // Release reserved stock
    await this.prisma.$transaction(async (prisma) => {
      for (const item of order.items) {
        await this.inventoryService.releaseStock(item.productId, item.quantity);
      }

      await prisma.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.CANCELLED },
      });

      // Handle payment refund if needed
      if (order.payment && order.payment.status === 'COMPLETED') {
        await prisma.payment.update({
          where: { id: order.payment.id },
          data: {
            status: 'REFUNDED',
            refundedAt: new Date(),
          },
        });
      }
    });

    return { message: 'Order cancelled successfully' };
  }

  // Admin methods
  async getAllOrders(paginationDto: PaginationDto, filters?: any) {
    const { skip, take, page, limit } = getPaginationParams(paginationDto);

    const where: any = {};

    if (filters?.status) {
      where.status = filters.status;
    }

    if (filters?.search) {
      where.OR = [
        { orderNumber: { contains: filters.search, mode: 'insensitive' } },
        { user: { email: { contains: filters.search, mode: 'insensitive' } } },
      ];
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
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
                },
              },
            },
          },
          payment: {
            select: {
              status: true,
              paymentMethod: true,
            },
          },
          shipment: {
            select: {
              trackingNumber: true,
              shippedAt: true,
            },
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return createPaginatedResponse(orders, total, { page, limit });
  }

  async updateOrderStatus(orderId: string, dto: UpdateOrderStatusDto) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Validate status transition
    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('Cannot update status of cancelled order');
    }

    if (order.status === OrderStatus.DELIVERED && dto.status !== OrderStatus.REFUNDED) {
      throw new BadRequestException('Cannot change status of delivered order');
    }

    // Confirm stock deduction when processing
    if (dto.status === OrderStatus.PROCESSING && order.status === OrderStatus.CONFIRMED) {
      for (const item of order.items) {
        await this.inventoryService.confirmStock(item.productId, item.quantity);
      }
    }

    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: dto.status },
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
            product: true,
          },
        },
      },
    });

    return updatedOrder;
  }
}
