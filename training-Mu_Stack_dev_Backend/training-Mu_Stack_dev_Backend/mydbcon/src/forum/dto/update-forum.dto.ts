import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString,IsNotEmpty, MinLength } from 'class-validator';

export class UpdateForumDto {
  
  @ApiProperty()
  @IsNotEmpty()
  @IsInt()
  forumId: number;

  @ApiProperty()
  @IsOptional()
  @IsInt()
  userId?: number;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @MinLength(5)
  forumTitle?: string; // Maps to forum_title

  @ApiProperty()
  @IsOptional()
  @IsString()
  @MinLength(25)
  forumText?: string; // Maps to forum_text


  @ApiProperty()
  @IsOptional()
  @IsInt()
  courseId?: number;


  @ApiProperty()
  @IsOptional()
  @IsInt()
  updatedBy: number;

  @ApiProperty()
  @IsOptional()
  @IsString()
  comments?: string; 
}