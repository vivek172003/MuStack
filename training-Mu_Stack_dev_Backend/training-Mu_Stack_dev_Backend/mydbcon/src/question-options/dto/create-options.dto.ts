import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateOptionDto {
  @ApiProperty({ required: false })
  @IsInt()
  @IsOptional()
  questionID?: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  optionContent: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  optionExplanation: string;

  @ApiProperty()
  @IsBoolean()
  @IsOptional()
  isCorrect?: boolean;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  comments?: string;

  @ApiProperty({ required: false })
  @IsInt()
  createdBy: number;

  @ApiProperty({ required: false })
  @IsInt()
  @IsOptional()
  updatedBy?: number;
}