import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateCompetitorAccountDto {
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(5, 2000)
  url?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 64)
  platform?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 128)
  accountName?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  profileUrl?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 128)
  handle?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  reason?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 32)
  relationType?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 32)
  @IsIn(['pending', 'confirmed', 'rejected'])
  confirmStatus?: string;

  @Transform(({ value }) => value)
  @IsOptional()
  extra?: unknown;
}
