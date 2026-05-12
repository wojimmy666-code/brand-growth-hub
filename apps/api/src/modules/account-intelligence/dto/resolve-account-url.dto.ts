import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, Length, MinLength } from 'class-validator';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class ResolveAccountUrlDto {
  @Transform(trimString)
  @IsString()
  @MinLength(5)
  @Length(5, 2000)
  url!: string;

  @Transform(({ value }) => value === true || value === 'true' || value === 1 || value === '1')
  @IsOptional()
  @IsBoolean()
  createAccount?: boolean;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 128)
  accountName?: string;
}
