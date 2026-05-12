import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CalendarItemQueryDto {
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
  contentTaskId?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @IsIn(['planned', 'scheduled', 'published', 'cancelled'])
  status?: string;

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
