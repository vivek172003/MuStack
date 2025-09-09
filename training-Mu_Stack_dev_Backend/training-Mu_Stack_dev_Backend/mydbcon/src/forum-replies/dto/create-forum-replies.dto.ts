import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsInt, IsString, IsOptional, MinLength } from 'class-validator';

export class CreateForumReplyDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsInt()
  forumId: number; 


  @ApiProperty()
  @IsOptional()
  @IsInt()
  userId: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @MinLength(25)
  replyText: string;

  @ApiProperty()
  @IsOptional()
  @IsInt()
  createdBy: number;

 @ApiProperty()
  @IsInt()
  @IsOptional()
  updatedBy: number;


  @ApiProperty()
  @IsString()
  @IsOptional()
  comments: string;
}

 