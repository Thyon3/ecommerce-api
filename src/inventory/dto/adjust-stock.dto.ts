import { IsNumber, IsEnum, Min } from 'class-validator';
import { Type } from 'class-transformer';

export enum StockAdjustmentType {
  ADD = 'add',
  SUBTRACT = 'subtract',
  SET = 'set',
}

export class AdjustStockDto {
  @IsEnum(StockAdjustmentType)
  type: StockAdjustmentType;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  quantity: number;
}
