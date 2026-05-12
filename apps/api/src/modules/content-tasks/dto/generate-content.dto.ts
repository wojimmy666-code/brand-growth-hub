import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsNumber, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import { MVP_AI_TASK_TYPES, type AiTaskType } from '@bgh/shared';

const trimString = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class GenerateContentDto {
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 64)
  @IsIn(MVP_AI_TASK_TYPES)
  taskType?: AiTaskType;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 128)
  promptTemplateCode?: string;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(1, 128)
  modelName?: string;

  @Transform(({ value }) => (value === undefined || value === null || value === '' ? undefined : Number(value)))
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(2)
  temperature?: number;

  @Transform(({ value }) => value === true || value === 'true' || value === 1 || value === '1')
  @IsOptional()
  @IsBoolean()
  requireJson?: boolean;

  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  extraInstructions?: string;
}
