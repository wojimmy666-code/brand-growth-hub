import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class UpdateCalendarItemDto {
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
  @Length(1, 64)
  platform?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 10)
  plannedDate?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 5)
  plannedTime?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @IsIn(['planned', 'scheduled', 'published', 'cancelled'])
  status?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 1000)
  note?: string;
}
