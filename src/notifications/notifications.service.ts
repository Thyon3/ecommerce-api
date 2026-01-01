import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationType } from '@prisma/client';
import { getPaginationParams, createPaginatedResponse } from '../common/utils/pagination.util';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateNotificationDto) {
    const notification = await this.prisma.notification.create({
      data: {
        userId: dto.userId,
        type: dto.type,
        title: dto.title,
        message: dto.message,
        metadata: dto.metadata,
      },
    });

    return notification;
  }

  async getUserNotifications(userId: string, paginationDto: PaginationDto) {
    const { skip, take, page, limit } = getPaginationParams(paginationDto);

    const [notifications, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where: { userId } }),
      this.prisma.notification.count({ where: { userId, isRead: false } }),
    ]);

    return {
      ...createPaginatedResponse(notifications, total, { page, limit }),
      unreadCount,
    };
  }

  async markAsRead(userId: string, notificationId: string) {
    const notification = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    const updatedNotification = await this.prisma.notification.update({
      where: { id: notificationId },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return updatedNotification;
  }

  async markAllAsRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return { message: 'All notifications marked as read' };
  }

  async deleteNotification(userId: string, notificationId: string) {
    const notification = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    await this.prisma.notification.delete({
      where: { id: notificationId },
    });

    return { message: 'Notification deleted successfully' };
  }

  async getUnreadCount(userId: string) {
    const count = await this.prisma.notification.count({
      where: { userId, isRead: false },
    });

    return { count };
  }

  // Helper methods for creating specific notification types
  async notifyOrderConfirmation(userId: string, orderNumber: string) {
    return this.create({
      userId,
      type: NotificationType.ORDER_CONFIRMATION,
      title: 'Order Confirmed',
      message: `Your order ${orderNumber} has been confirmed`,
      metadata: { orderNumber },
    });
  }

  async notifyOrderShipped(userId: string, orderNumber: string, trackingNumber?: string) {
    return this.create({
      userId,
      type: NotificationType.ORDER_SHIPPED,
      title: 'Order Shipped',
      message: `Your order ${orderNumber} has been shipped${trackingNumber ? `. Tracking: ${trackingNumber}` : ''}`,
      metadata: { orderNumber, trackingNumber },
    });
  }

  async notifyOrderDelivered(userId: string, orderNumber: string) {
    return this.create({
      userId,
      type: NotificationType.ORDER_DELIVERED,
      title: 'Order Delivered',
      message: `Your order ${orderNumber} has been delivered`,
      metadata: { orderNumber },
    });
  }

  async notifyPaymentSuccess(userId: string, orderNumber: string, amount: number) {
    return this.create({
      userId,
      type: NotificationType.PAYMENT_SUCCESS,
      title: 'Payment Successful',
      message: `Payment of $${amount} for order ${orderNumber} was successful`,
      metadata: { orderNumber, amount },
    });
  }
}
