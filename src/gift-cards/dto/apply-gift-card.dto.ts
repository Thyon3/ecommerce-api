import { IsString, IsNumber, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class ApplyGiftCardDto {
  @IsString()
  code: string;

  @IsUUID()
  orderId: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  orderAmount: number;
}
