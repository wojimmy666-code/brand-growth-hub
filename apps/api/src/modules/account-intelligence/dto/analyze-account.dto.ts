import { Transform, Type } from 'class-transformer';
import { IsArray, IsOptional, IsString, Length } from 'class-validator';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class AnalyzeAccountDto {
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 64)
  snapshotId?: string;

  @Transform(({ value }) => {
    if (!value) return undefined;
    return Array.isArray(value) ? value.map(String).filter(Boolean) : String(value).split(',').map((item) => item.trim()).filter(Boolean);
  })
  @IsOptional()
  @IsArray()
  competitorIds?: string[];

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 64)
  analysisScope?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  extraInstructions?: string;
}
