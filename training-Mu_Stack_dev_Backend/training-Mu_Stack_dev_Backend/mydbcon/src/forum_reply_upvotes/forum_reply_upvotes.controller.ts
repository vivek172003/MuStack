import {
  Controller,
  Post,
  Body,
  Delete,
  UseGuards,
  Req,
  HttpStatus
} from '@nestjs/common';
import { UpdateForumReplyUpvoteDto } from './dto/update-forum_reply_upvotes.dto';
import { CreateForumReplyUpvoteDto } from './dto/create-forum_reply_upvotes.dto';
import { ForumReplyUpvotesService } from './forum_reply_upvotes.service';
import { AuthGuard } from '../auth/auth.guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';

@ApiTags("Upvotes")
@ApiBearerAuth()
@UseGuards(AuthGuard,PermissionsGuard)
@Controller('forum-reply-upvotes')
export class ForumReplyUpvotesController {
  constructor(
    private readonly forumReplyUpvotesService: ForumReplyUpvotesService,
  ) {}

  @Permissions(49)
  @Post()
  async create(@Body() createForumReplyUpvoteDto: CreateForumReplyUpvoteDto, @Req() request: any) {
    try {
      // Get user ID from the authenticated request
      const userID = request.user.userID;
      
      return await this.forumReplyUpvotesService.create(createForumReplyUpvoteDto,userID);
    } catch (error) {
      return {
        success: false,
        message: 'Failed to like reply: ' + error.message,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR
      };
    }
  }

  @Permissions(50)
  @Delete()
  async remove(@Body() updateForumReplyUpvoteDto: UpdateForumReplyUpvoteDto, @Req() request: any) {
    try {
      // Get user ID from the authenticated request
      const userID = request.user.userID;
      
      return await this.forumReplyUpvotesService.remove(updateForumReplyUpvoteDto,userID);
    } catch (error) {
      return {
        success: false,
        message: 'Failed to unlike reply: ' + error.message,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR
      };
    }
  }
}