import { IsInt, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateQuestionTypeMappingDto {
  @ApiProperty()
  @IsInt()
  @IsOptional()
  questionID?: number;

  @ApiProperty()
  @IsInt()
  @IsOptional()
  questionTypeID?: number;

  @ApiProperty()
  @IsInt()
  @IsOptional()
  updatedBy?: number;

  @ApiProperty()
  @IsString()
  @IsOptional()
  comments?: string;
}