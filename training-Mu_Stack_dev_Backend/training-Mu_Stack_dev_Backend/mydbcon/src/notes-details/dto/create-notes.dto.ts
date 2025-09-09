

import { IsNotEmpty, IsOptional, IsString, IsInt } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateNoteDto {
  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  courseId: number;

  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  topicId: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  noteTitle: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  noteText: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  comments?: string;
}