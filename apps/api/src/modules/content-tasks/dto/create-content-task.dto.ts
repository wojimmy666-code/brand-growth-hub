import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';
import type { ApprovalStatus, PublishStatus, ContentTaskStatus } from '@bgh/shared';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateContentTaskDto {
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
  @Length(1, 64)
  contentGoal?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 255)
  title?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 500)
  topic?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 500)
  targetAudience?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 5000)
  requirement?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @IsIn(['draft', 'planning', 'generated', 'editing', 'ready', 'published', 'reviewed', 'archived'])
  status?: ContentTaskStatus;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @IsIn(['not_published', 'scheduled', 'published', 'failed'])
  publishStatus?: PublishStatus;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @IsIn(['not_required', 'pending', 'approved', 'rejected'])
  approvalStatus?: ApprovalStatus;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  plannedPublishAt?: string;
}
