import { Transform, Type } from 'class-transformer';
import { IsArray, IsBoolean, IsIn, IsNumber, IsOptional, IsString, Length, Max, Min } from 'class-validator';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class UpsertAccountSnapshotDto {
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 128)
  accountName?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 128)
  handle?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  profileUrl?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  avatarUrl?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 4000)
  bio?: string;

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

  @Transform(({ value }) => (value === undefined || value === null || value === '' ? undefined : Number(value)))
  @IsOptional()
  @IsNumber()
  @Min(0)
  followerCount?: number;

  @Transform(({ value }) => (value === undefined || value === null || value === '' ? undefined : Number(value)))
  @IsOptional()
  @IsNumber()
  @Min(0)
  followingCount?: number;

  @Transform(({ value }) => (value === undefined || value === null || value === '' ? undefined : Number(value)))
  @IsOptional()
  @IsNumber()
  @Min(0)
  contentCount?: number;

  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') return undefined;
    return value === true || value === 'true' || value === 1 || value === '1';
  })
  @IsOptional()
  @IsBoolean()
  verified?: boolean;

  @Transform(({ value }) => (value === undefined || value === null || value === '' ? undefined : Number(value)))
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  avgEngagement?: number;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 32)
  @IsIn(['manual', 'official_api', 'public_page', 'third_party'])
  source?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 32)
  @IsIn(['success', 'partial', 'manual', 'failed'])
  status?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  errorMessage?: string;

  @Transform(({ value }) => value)
  @IsOptional()
  rawData?: unknown;

  @Transform(({ value }) => value)
  @IsOptional()
  contentSamples?: unknown;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 32)
  dataSource?: string;
}
