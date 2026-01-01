import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { getPaginationParams, createPaginatedResponse } from '../common/utils/pagination.util';
import { PaginationDto } from '../common/dto/pagination.dto';

export interface AuditLogData {
  userId?: string;
  action: string;
  entityType: string;
  entityId: string;
  changes?: any;
  metadata?: any;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async log(data: AuditLogData) {
    return this.prisma.auditLog.create({
      data: {
        userId: data.userId,
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId,
        changes: data.changes || {},
        metadata: data.metadata || {},
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      },
    });
  }

  async findAll(paginationDto: PaginationDto, filters?: any) {
    const { skip, take, page, limit } = getPaginationParams(paginationDto);

    const where: any = {};

    if (filters?.userId) {
      where.userId = filters.userId;
    }

    if (filters?.action) {
      where.action = filters.action;
    }

    if (filters?.entityType) {
      where.entityType = filters.entityType;
    }

    if (filters?.entityId) {
      where.entityId = filters.entityId;
    }

    if (filters?.startDate || filters?.endDate) {
      where.createdAt = {};
      if (filters.startDate) {
        where.createdAt.gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        where.createdAt.lte = new Date(filters.endDate);
      }
    }

    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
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
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return createPaginatedResponse(logs, total, { page, limit });
  }

  async findOne(id: string) {
    return this.prisma.auditLog.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
            role: true,
          },
        },
      },
    });
  }

  async getEntityHistory(entityType: string, entityId: string) {
    return this.prisma.auditLog.findMany({
      where: {
        entityType,
        entityId,
      },
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });
  }

  async getUserActivity(userId: string, paginationDto: PaginationDto) {
    const { skip, take, page, limit } = getPaginationParams(paginationDto);

    const [logs, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where: { userId },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.auditLog.count({ where: { userId } }),
    ]);

    return createPaginatedResponse(logs, total, { page, limit });
  }

  async getActionStats(startDate?: Date, endDate?: Date) {
    const where: any = {};

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = startDate;
      if (endDate) where.createdAt.lte = endDate;
    }

    const actionStats = await this.prisma.auditLog.groupBy({
      by: ['action'],
      where,
      _count: true,
    });

    const entityStats = await this.prisma.auditLog.groupBy({
      by: ['entityType'],
      where,
      _count: true,
    });

    return {
      byAction: actionStats.map((stat) => ({
        action: stat.action,
        count: stat._count,
      })),
      byEntityType: entityStats.map((stat) => ({
        entityType: stat.entityType,
        count: stat._count,
      })),
    };
  }

  // Helper methods for common audit actions
  async logCreate(userId: string, entityType: string, entityId: string, data: any, metadata?: any) {
    return this.log({
      userId,
      action: 'CREATE',
      entityType,
      entityId,
      changes: { new: data },
      metadata,
    });
  }

  async logUpdate(
    userId: string,
    entityType: string,
    entityId: string,
    oldData: any,
    newData: any,
    metadata?: any,
  ) {
    return this.log({
      userId,
      action: 'UPDATE',
      entityType,
      entityId,
      changes: { old: oldData, new: newData },
      metadata,
    });
  }

  async logDelete(userId: string, entityType: string, entityId: string, data: any, metadata?: any) {
    return this.log({
      userId,
      action: 'DELETE',
      entityType,
      entityId,
      changes: { deleted: data },
      metadata,
    });
  }

  async logLogin(userId: string, ipAddress?: string, userAgent?: string) {
    return this.log({
      userId,
      action: 'LOGIN',
      entityType: 'User',
      entityId: userId,
      ipAddress,
      userAgent,
    });
  }

  async logLogout(userId: string, ipAddress?: string, userAgent?: string) {
    return this.log({
      userId,
      action: 'LOGOUT',
      entityType: 'User',
      entityId: userId,
      ipAddress,
      userAgent,
    });
  }
}
