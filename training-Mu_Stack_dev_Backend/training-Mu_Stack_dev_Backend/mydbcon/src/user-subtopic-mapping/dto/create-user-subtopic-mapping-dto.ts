import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserSubtopicMappingDto {
  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  subtopicID: number;

  @IsBoolean()
  @IsOptional()
  isCompleted?: boolean;

  @IsInt()
  @IsOptional()
  createdBy: number;

  @IsOptional()
  @IsInt()
  updatedBy: number;

  @IsOptional()
  @IsString()
  comments: string;
}
