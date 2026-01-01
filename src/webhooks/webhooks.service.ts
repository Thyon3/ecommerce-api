import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWebhookDto } from './dto/create-webhook.dto';
import { UpdateWebhookDto } from './dto/update-webhook.dto';
import { firstValueFrom } from 'rxjs';
import * as crypto from 'crypto';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    private prisma: PrismaService,
    private httpService: HttpService,
  ) {}

  async create(dto: CreateWebhookDto) {
    const secret = this.generateSecret();

    const webhook = await this.prisma.webhook.create({
      data: {
        url: dto.url,
        events: dto.events,
        isActive: dto.isActive ?? true,
        secret,
        description: dto.description,
      },
    });

    return webhook;
  }

  async findAll(filters?: any) {
    const where: any = {};

    if (filters?.isActive !== undefined) {
      where.isActive = filters.isActive === 'true';
    }

    if (filters?.event) {
      where.events = { has: filters.event };
    }

    return this.prisma.webhook.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    return this.prisma.webhook.findUnique({
      where: { id },
    });
  }

  async update(id: string, dto: UpdateWebhookDto) {
    return this.prisma.webhook.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    await this.prisma.webhook.delete({
      where: { id },
    });

    return { message: 'Webhook deleted successfully' };
  }

  async trigger(event: string, payload: any) {
    const webhooks = await this.prisma.webhook.findMany({
      where: {
        isActive: true,
        events: { has: event },
      },
    });

    const webhookPromises = webhooks.map((webhook) =>
      this.sendWebhook(webhook, event, payload),
    );

    await Promise.allSettled(webhookPromises);
  }

  private async sendWebhook(webhook: any, event: string, payload: any) {
    try {
      const webhookPayload = {
        event,
        timestamp: new Date().toISOString(),
        data: payload,
      };

      const signature = this.generateSignature(webhookPayload, webhook.secret);

      const response = await firstValueFrom(
        this.httpService.post(webhook.url, webhookPayload, {
          headers: {
            'Content-Type': 'application/json',
            'X-Webhook-Signature': signature,
            'X-Webhook-Event': event,
          },
          timeout: 5000,
        }),
      );

      // Log successful delivery
      await this.prisma.webhookLog.create({
        data: {
          webhookId: webhook.id,
          event,
          payload: webhookPayload,
          statusCode: response.status,
          success: true,
          response: response.data,
        },
      });

      this.logger.log(`Webhook delivered to ${webhook.url} for event ${event}`);
    } catch (error) {
      // Log failed delivery
      await this.prisma.webhookLog.create({
        data: {
          webhookId: webhook.id,
          event,
          payload: { event, data: payload },
          statusCode: error.response?.status || 500,
          success: false,
          error: error.message,
        },
      });

      this.logger.error(`Failed to deliver webhook to ${webhook.url}: ${error.message}`);
    }
  }

  private generateSecret(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  private generateSignature(payload: any, secret: string): string {
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(JSON.stringify(payload));
    return hmac.digest('hex');
  }

  async getWebhookLogs(webhookId: string, limit: number = 50) {
    return this.prisma.webhookLog.findMany({
      where: { webhookId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async retryWebhook(logId: string) {
    const log = await this.prisma.webhookLog.findUnique({
      where: { id: logId },
      include: { webhook: true },
    });

    if (!log || !log.webhook) {
      throw new Error('Webhook log not found');
    }

    await this.sendWebhook(log.webhook, log.event, log.payload);

    return { message: 'Webhook retry initiated' };
  }
}
