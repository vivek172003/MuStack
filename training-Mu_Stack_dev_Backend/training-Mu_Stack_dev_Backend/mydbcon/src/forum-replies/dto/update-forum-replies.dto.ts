import {ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString ,IsNotEmpty, MinLength} from 'class-validator';

export class UpdateForumReplyDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsInt()
  forumReplyId: number; 


  @ApiProperty()
  @IsOptional()
  @IsInt()
  forumId?: number; 

@ApiProperty()
  @IsOptional()
  @IsString()
  @MinLength(25)
  replyText?: string; 

  @ApiProperty()
  @IsOptional()
  @IsInt()
  updatedBy: number; 


  @ApiProperty()
  @IsOptional()
  @IsString()
  comments?: string; 
}

 