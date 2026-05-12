import { Transform } from 'class-transformer';
import { IsNumber, IsOptional, IsString, Length, Max, Min } from 'class-validator';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class GenerateOperationPlanDto {
  @Transform(({ value }) => (value === undefined || value === null || value === '' ? undefined : Number(value)))
  @IsOptional()
  @IsNumber()
  periodDays?: number;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 255)
  title?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 1000)
  objective?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  extraInstructions?: string;
}
