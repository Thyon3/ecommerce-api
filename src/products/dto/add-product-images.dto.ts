import { IsArray, IsString } from 'class-validator';

export class AddProductImagesDto {
  @IsArray()
  @IsString({ each: true })
  imageUrls: string[];
}
