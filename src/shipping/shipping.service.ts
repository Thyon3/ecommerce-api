import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import { UpdateShipmentDto } from './dto/update-shipment.dto';
import { OrderStatus } from '@prisma/client';

@Injectable()
export class ShippingService {
  constructor(private prisma: PrismaService) {}

  async createShipment(dto: CreateShipmentDto) {
    // Verify order exists
    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
      include: {
        shipment: true,
        shippingAddress: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.shipment) {
      throw new BadRequestException('Shipment already exists for this order');
    }

    if (order.status !== OrderStatus.PROCESSING && order.status !== OrderStatus.CONFIRMED) {
      throw new BadRequestException('Order must be in processing or confirmed status');
    }

    const shipment = await this.prisma.shipment.create({
      data: {
        orderId: dto.orderId,
        addressId: order.addressId,
        shippingMethod: dto.shippingMethod,
        carrier: dto.carrier,
        trackingNumber: dto.trackingNumber,
        estimatedDelivery: dto.estimatedDelivery,
        shippedAt: dto.trackingNumber ? new Date() : undefined,
      },
      include: {
        order: {
          select: {
            orderNumber: true,
          },
        },
        address: true,
      },
    });

    // Update order status to shipped if tracking number provided
    if (dto.trackingNumber) {
      await this.prisma.order.update({
        where: { id: dto.orderId },
        data: { status: OrderStatus.SHIPPED },
      });
    }

    return shipment;
  }

  async getShipmentByOrderId(orderId: string) {
    const shipment = await this.prisma.shipment.findUnique({
      where: { orderId },
      include: {
        order: {
          select: {
            orderNumber: true,
            status: true,
          },
        },
        address: true,
      },
    });

    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }

    return shipment;
  }

  async updateShipment(shipmentId: string, dto: UpdateShipmentDto) {
    const shipment = await this.prisma.shipment.findUnique({
      where: { id: shipmentId },
      include: {
        order: true,
      },
    });

    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }

    const updateData: any = { ...dto };

    // If tracking number is being added and wasn't there before
    if (dto.trackingNumber && !shipment.trackingNumber) {
      updateData.shippedAt = new Date();

      // Update order status
      await this.prisma.order.update({
        where: { id: shipment.orderId },
        data: { status: OrderStatus.SHIPPED },
      });
    }

    const updatedShipment = await this.prisma.shipment.update({
      where: { id: shipmentId },
      data: updateData,
      include: {
        order: {
          select: {
            orderNumber: true,
            status: true,
          },
        },
        address: true,
      },
    });

    return updatedShipment;
  }

  async markAsDelivered(shipmentId: string) {
    const shipment = await this.prisma.shipment.findUnique({
      where: { id: shipmentId },
      include: {
        order: true,
      },
    });

    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }

    if (!shipment.shippedAt) {
      throw new BadRequestException('Shipment must be shipped before marking as delivered');
    }

    if (shipment.deliveredAt) {
      throw new BadRequestException('Shipment is already marked as delivered');
    }

    const updatedShipment = await this.prisma.shipment.update({
      where: { id: shipmentId },
      data: {
        deliveredAt: new Date(),
      },
    });

    // Update order status
    await this.prisma.order.update({
      where: { id: shipment.orderId },
      data: { status: OrderStatus.DELIVERED },
    });

    return updatedShipment;
  }

  async getAllShipments(filters?: any) {
    const where: any = {};

    if (filters?.shippingMethod) {
      where.shippingMethod = filters.shippingMethod;
    }

    if (filters?.carrier) {
      where.carrier = { contains: filters.carrier, mode: 'insensitive' };
    }

    const shipments = await this.prisma.shipment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        order: {
          select: {
            orderNumber: true,
            status: true,
            user: {
              select: {
                email: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
        address: true,
      },
    });

    return shipments;
  }

  async trackShipment(trackingNumber: string) {
    const shipment = await this.prisma.shipment.findFirst({
      where: { trackingNumber },
      include: {
        order: {
          select: {
            orderNumber: true,
            status: true,
          },
        },
      },
    });

    if (!shipment) {
      throw new NotFoundException('Shipment not found');
    }

    return shipment;
  }
}
