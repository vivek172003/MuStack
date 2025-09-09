import { IsBoolean, IsInt, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateOptionDto {
  @ApiProperty()
  @IsInt()
  @IsOptional()
  questionID?: number;

  @ApiProperty()
  @IsString()
  @IsOptional()
  optionContent?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  optionExplanation?: string;

  @ApiProperty()
  @IsBoolean()
  @IsOptional()
  isCorrect?: boolean;

  @ApiProperty()
  @IsString()
  @IsOptional()
  comments?: string;

  @ApiProperty()
  @IsInt()
  @IsOptional()
  updatedBy?: number;
}