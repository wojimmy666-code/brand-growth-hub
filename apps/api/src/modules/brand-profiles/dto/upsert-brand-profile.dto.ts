import { Transform } from 'class-transformer';
import { IsOptional, IsString, Length } from 'class-validator';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class UpsertBrandProfileDto {
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 128)
  brandName?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 5000)
  brandStory?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  coreSellingPoints?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  targetAudience?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 500)
  priceRange?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  conversionPath?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  commonQuestions?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  competitorInfo?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  contentConstraints?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 500)
  toneStyle?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 500)
  visualStyle?: string;
}
