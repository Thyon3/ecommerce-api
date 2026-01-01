import { IsUUID, IsNumber, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class AwardBonusPointsDto {
  @IsUUID()
  userId: string;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  points: number;

  @IsString()
  reason: string;
}
