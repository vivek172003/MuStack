import { IsBoolean, IsInt, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateQuestionDto {
  @ApiProperty()
  @IsInt()
  @IsOptional()
  topicCourseMappingID?: number;

  @ApiProperty()
  @IsString()
  @IsOptional()
  questionText?: string;

  @ApiProperty()
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiProperty()
  @IsInt()
  @IsOptional()
  updatedBy?: number;

  @ApiProperty()
  @IsString()
  @IsOptional()
  comments?: string;
}