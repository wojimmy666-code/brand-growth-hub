import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Length, Min } from 'class-validator';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const toOptionalNumber = ({ value }: { value: unknown }) => {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  const parsed = Number(value);
  return Number.isNaN(parsed) ? value : parsed;
};

export class UpdateSocialAccountDto {
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 64)
  platform?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 128)
  accountName?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 500)
  homepageUrl?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  positioning?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  targetAudience?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  contentStyle?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  conversionGoal?: string;

  @Transform(toOptionalNumber)
  @IsOptional()
  @IsInt()
  @Min(0)
  followerCount?: number;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @IsIn(['active', 'inactive'])
  status?: 'active' | 'inactive';

  @Transform(({ value }) => value)
  @IsOptional()
  extra?: unknown;
}
