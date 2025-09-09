import { 
  Controller,  
  Post, 
  Body, 
  Delete, 
  Put, 
  UseGuards, 
  Req,
  BadRequestException
} from '@nestjs/common';
import { ForumRepliesService } from './forum-replies.service';
import { CreateForumReplyDto } from './dto/create-forum-replies.dto';
import { UpdateForumReplyDto } from './dto/update-forum-replies.dto';
import { AuthGuard } from '../auth/auth.guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';
import { ValidationService } from 'src/validations/validation.service';

@ApiTags("Replies")
@ApiBearerAuth()
@UseGuards(AuthGuard,PermissionsGuard)
@Controller('forum-replies')
export class ForumRepliesController {
  constructor(private readonly forumRepliesService: ForumRepliesService, private readonly validationService:ValidationService) {}


  @Permissions(23)
  @Post()
  async create(@Body() createForumReplyDto: CreateForumReplyDto, @Req() request: any) {
    const userID = request.user.userID;
    
    // 1. Validate forumId
    if (!createForumReplyDto.forumId) {
      throw new BadRequestException('forumId is required');
    }

    // 2. Validate replyText
    if (!createForumReplyDto.replyText) {
      throw new BadRequestException('replyText is required');
    }

    const replyTextValidation = this.validationService.validateForumText(createForumReplyDto.replyText);
    if (!replyTextValidation.valid) {
      throw new BadRequestException(replyTextValidation.message || 'Invalid replyText');
    }

    // 4. Create the forum reply
    const result = await this.forumRepliesService.createForumReply({
      ...createForumReplyDto,
      userId: userID,
      createdBy: userID,
      updatedBy: userID
    });
    
    return result;
  }


  @Permissions(44)
  @Put()
  async update(@Body() updateForumReplyDto: UpdateForumReplyDto, @Req() request: any) {
    const userID = request.user.userID;
    
    // Validate that we have the required fields
    if (!updateForumReplyDto.forumReplyId) {
      return { success: false, message: 'Reply ID is required' };
    }

    // 2. Validate replyText
    if (!updateForumReplyDto.replyText) {
      throw new BadRequestException('replyText is required');
    }

    const replyTextValidation = this.validationService.validateForumText(updateForumReplyDto.replyText);
    if (!replyTextValidation.valid) {
      throw new BadRequestException(replyTextValidation.message || 'Invalid replyText');
    }
    
    // Ensure numeric values are actually numbers
    updateForumReplyDto.forumReplyId = Number(updateForumReplyDto.forumReplyId);
    
    // Add the user ID to the DTO
    const completeDto = {
      ...updateForumReplyDto,
      updatedBy: userID
    };
    
    const result = await this.forumRepliesService.updateForumReply(completeDto);
    return result;
  }

  // Change from @Delete(':id') to @Delete()
@Permissions(48)
@Delete()
async remove(@Body() deleteReplyDto: { forumReplyId: number }, @Req() request: any) {
  const userID = request.user.userID;
  
  if (!deleteReplyDto.forumReplyId) {
    return { success: false, message: 'Reply ID is required' };
  }
  
  // First check if the reply exists and belongs to the current user
  const reply = await this.forumRepliesService.getReplyById(deleteReplyDto.forumReplyId);
  
  if (!reply) {
    return { success: false, message: 'Reply not found' };
  }
  
  // Check if user is authorized to delete this reply
  if (reply.userId !== userID && request.user.role !== 'Admin') {
    return { success: false, message: 'You are not authorized to delete this reply' };
  }
  
  const result = await this.forumRepliesService.deleteForumReply(deleteReplyDto.forumReplyId);
  return result;
}
}
