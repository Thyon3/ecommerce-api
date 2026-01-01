import { IsNumber, IsString, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class RedeemPointsDto {
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  points: number;

  @IsString()
  reason: string;

  @IsOptional()
  @IsString()
  referenceId?: string;
}
