import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

const trimOptionalString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const toOptionalNumber = ({ value }: { value: unknown }) => {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  const parsed = Number(value);
  return Number.isNaN(parsed) ? value : parsed;
};

export class ProjectQueryDto {
  @Transform(trimOptionalString)
  @IsOptional()
  @IsString()
  keyword?: string;

  @Transform(trimOptionalString)
  @IsOptional()
  @IsString()
  industry?: string;

  @Transform(trimOptionalString)
  @IsOptional()
  @IsString()
  @IsIn(['active', 'archived'])
  status?: 'active' | 'archived';

  @Transform(toOptionalNumber)
  @IsOptional()
  @IsInt()
  @Min(1)
  page = 1;

  @Transform(toOptionalNumber)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize = 10;
}
