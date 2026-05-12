import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class UpdateProjectDto {
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 128)
  name?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 64)
  industry?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  description?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 500)
  targetCustomer?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 500)
  mainProducts?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 500)
  brandKeywords?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @IsIn(['active', 'archived'])
  status?: 'active' | 'archived';
}
