import { IsNumber, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateInventoryDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  quantity?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  reserved?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  lowStockThreshold?: number;
}
