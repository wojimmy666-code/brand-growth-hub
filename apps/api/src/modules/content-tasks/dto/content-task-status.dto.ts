import { Transform } from 'class-transformer';
import { IsIn, IsString } from 'class-validator';
import type { ContentTaskStatus } from '@bgh/shared';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class ContentTaskStatusDto {
  @Transform(trimString)
  @IsString()
  @IsIn(['draft', 'planning', 'generated', 'editing', 'ready', 'published', 'reviewed', 'archived'])
  status!: ContentTaskStatus;
}
