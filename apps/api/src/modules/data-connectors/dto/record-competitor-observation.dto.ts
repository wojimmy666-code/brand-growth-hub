import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, Length } from 'class-validator';
import { DataConfidence, DataSourceType } from '../types';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class RecordCompetitorObservationDto {
  @Transform(trimString)
  @IsString()
  @Length(1, 64)
  competitorId!: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 64)
  jobId?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 4000)
  positioning?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 4000)
  contentStyle?: string;

  @Transform(({ value }) => value)
  @IsOptional()
  topicPatterns?: unknown;

  @Transform(({ value }) => value)
  @IsOptional()
  titlePatterns?: unknown;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  coverStyle?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 4000)
  conversionPath?: string;

  @Transform(({ value }) => value)
  @IsOptional()
  strengths?: unknown;

  @Transform(({ value }) => value)
  @IsOptional()
  weaknesses?: unknown;

  @Transform(({ value }) => value)
  @IsOptional()
  evidenceIds?: unknown;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 64)
  sourceType?: DataSourceType;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 64)
  sourceMethod?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 32)
  confidence?: DataConfidence;

  @Transform(({ value }) => value === true || value === 'true' || value === 1 || value === '1')
  @IsOptional()
  @IsBoolean()
  confirmedByUser?: boolean;
}
