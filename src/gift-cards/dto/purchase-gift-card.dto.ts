import { IsNumber, IsString, IsOptional, IsDateString, IsEmail, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class PurchaseGiftCardDto {
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  amount: number;

  @IsOptional()
  @IsEmail()
  recipientEmail?: string;

  @IsOptional()
  @IsString()
  recipientName?: string;

  @IsOptional()
  @IsString()
  message?: string;

  @IsOptional()
  @IsDateString()
  expiresAt?: Date;
}
