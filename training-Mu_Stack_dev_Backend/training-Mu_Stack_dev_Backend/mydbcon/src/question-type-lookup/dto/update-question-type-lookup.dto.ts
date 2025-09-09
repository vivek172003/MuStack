import { IsInt, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateQuestionTypeDto {
  @ApiProperty()
  @IsString()
  @IsOptional()
  questionTypeDescription?: string;

  @ApiProperty()
  @IsInt()
  @IsOptional()
  updatedBy?: number;

  @ApiProperty()
  @IsString()
  @IsOptional()
  comments?: string;
}