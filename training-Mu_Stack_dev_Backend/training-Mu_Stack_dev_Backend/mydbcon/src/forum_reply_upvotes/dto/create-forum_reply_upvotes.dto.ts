import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsInt } from 'class-validator';

export class CreateForumReplyUpvoteDto {
  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  forumReplyID: number;
}
