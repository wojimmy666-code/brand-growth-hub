import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min, Length } from 'class-validator';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class ContentTaskQueryDto {
  @Transform(trimString)
  @IsOptional()
  @IsString()
  keyword?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  accountId?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 64)
  platform?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 64)
  contentType?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @IsIn(['draft', 'planning', 'generated', 'editing', 'ready', 'published', 'reviewed', 'archived'])
  status?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @IsIn(['not_published', 'scheduled', 'published', 'failed'])
  publishStatus?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @IsIn(['not_required', 'pending', 'approved', 'rejected'])
  approvalStatus?: string;

  @Transform(({ value }) => (value === undefined || value === null || value === '' ? undefined : Number(value)))
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @Transform(({ value }) => (value === undefined || value === null || value === '' ? undefined : Number(value)))
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}
