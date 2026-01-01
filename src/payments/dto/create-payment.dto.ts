import { IsUUID, IsEnum, IsOptional, IsString, IsObject } from 'class-validator';
import { PaymentMethod } from '@prisma/client';

export class CreatePaymentDto {
  @IsUUID()
  orderId: string;

  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @IsOptional()
  @IsString()
  paymentIntentId?: string;

  @IsOptional()
  @IsObject()
  metadata?: any;
}
