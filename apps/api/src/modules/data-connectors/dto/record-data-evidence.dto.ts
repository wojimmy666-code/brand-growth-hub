import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, Length } from 'class-validator';
import { DataConfidence, DataSourceType } from '../types';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class RecordDataEvidenceDto {
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 64)
  jobId?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 64)
  accountId?: string;

  @Transform(trimString)
  @IsString()
  @Length(1, 64)
  evidenceType!: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 255)
  title?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  url?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  fileUrl?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 10000)
  rawText?: string;

  @Transform(({ value }) => value)
  @IsOptional()
  rawJson?: unknown;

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
  @IsIn(['high', 'medium', 'low', 'unknown'])
  confidence?: DataConfidence;

  @Transform(({ value }) => value === true || value === 'true' || value === 1 || value === '1')
  @IsOptional()
  @IsBoolean()
  confirmedByUser?: boolean;
}
