import { IsInt, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';


export class CreateForumDto {

  @IsOptional()
  @IsInt()
  userId: number;

  @ApiProperty()
  @IsNotEmpty()
  @MinLength(5)
  @IsString()
  forumTitle: string;


  @ApiProperty()
  @IsNotEmpty()
  @MinLength(25)
  @IsString()
  forumText: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsInt()
  courseId: number;


  @IsNotEmpty()
  @IsString()
  courseName: string;

  @IsOptional()
  @IsInt()
  createdBy: number;

  @IsOptional()
  @IsInt()
  updatedBy?: number;
}

 