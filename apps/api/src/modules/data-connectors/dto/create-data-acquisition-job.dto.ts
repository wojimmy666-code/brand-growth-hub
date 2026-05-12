import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';
import { DataSourceType, DataTargetType } from '../types';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateDataAcquisitionJobDto {
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 64)
  accountId?: string;

  @Transform(trimString)
  @IsString()
  @Length(1, 64)
  platform!: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  targetUrl?: string;

  @Transform(trimString)
  @IsString()
  @Length(1, 64)
  @IsIn([
    'own_account_profile',
    'own_account_contents',
    'competitor_profile',
    'competitor_contents',
    'platform_trend',
    'third_party_report'
  ])
  targetType!: DataTargetType;

  @Transform(trimString)
  @IsString()
  @Length(1, 64)
  @IsIn([
    'manual_input',
    'browser_observation',
    'official_api',
    'platform_export',
    'screenshot_analysis',
    'third_party_import',
    'internal_history',
    'url_resolution'
  ])
  sourceType!: DataSourceType;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 64)
  sourceMethod?: string;

  @Transform(({ value }) => value)
  @IsOptional()
  requestPayload?: unknown;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 64)
  requestedBy?: string;
}
