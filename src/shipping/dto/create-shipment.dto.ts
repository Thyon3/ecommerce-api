import { IsUUID, IsEnum, IsOptional, IsString, IsDateString } from 'class-validator';
import { ShippingMethod } from '@prisma/client';

export class CreateShipmentDto {
  @IsUUID()
  orderId: string;

  @IsEnum(ShippingMethod)
  shippingMethod: ShippingMethod;

  @IsOptional()
  @IsString()
  carrier?: string;

  @IsOptional()
  @IsString()
  trackingNumber?: string;

  @IsOptional()
  @IsDateString()
  estimatedDelivery?: Date;
}
