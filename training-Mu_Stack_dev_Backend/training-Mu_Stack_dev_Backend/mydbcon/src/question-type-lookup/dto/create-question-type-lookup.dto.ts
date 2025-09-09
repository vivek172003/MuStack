import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateQuestionTypeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  questionTypeDescription: string;

  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  createdBy: number;


  @IsInt()
  @IsOptional()
  updatedBy?: number;

  @IsString()
  @IsOptional()
  comments?: string;
}