import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ForumReply } from './entity/forum-replies.entity';
import { CreateForumReplyDto } from './dto/create-forum-replies.dto';
import { UpdateForumReplyDto } from './dto/update-forum-replies.dto';
import { Forum } from '../forum/entity/forum.entity';
import { UserDetails } from '../user-details/entity/employee.entity';
import { Notification } from 'src/notification/entity/notification.entity';
import { UserNotificationMapping } from 'src/user-notification-mapping/entity/user-notification.entity';
import { UserNotificationService } from 'src/user-notification-mapping/user-notification.service';

@Injectable()
export class ForumRepliesService {
  constructor(
    @InjectRepository(ForumReply)
    private readonly forumRepliesRepository: Repository<ForumReply>,
    @InjectRepository(Forum)
    private readonly forumRepository: Repository<Forum>,
    @InjectRepository(UserDetails)
    private readonly userRepository: Repository<UserDetails>,
    private readonly userNotificationService : UserNotificationService
  ) {}

  async getReplyById(replyId: number) {
    try {
      const reply = await this.forumRepliesRepository.findOne({
        where: { pk_forum_reply_id: replyId },
        relations: ['user']
      });
      
      if (!reply) {
        return null;
      }
      
      return {
        id: reply.pk_forum_reply_id,
        userId: reply.user?.pk_user_id,
        forumId: reply.forum?.pk_forum_id,
        replyText: reply.reply_text,
        createdDate: reply.created_date,
        updatedDate: reply.updated_date
      };
    } catch (error) {
      console.error(`Error fetching reply by ID: ${error.message}`);
      return null;
    }
  }

  async createForumReply(createForumReplyDto: CreateForumReplyDto) {
    try {
      const [forum, replier] = await Promise.all([
        this.forumRepository.findOne({
          where: { pk_forum_id: createForumReplyDto.forumId },
          relations: ['userDetails'],
        }),
        this.userRepository.findOne({
          where: { pk_user_id: createForumReplyDto.userId },
        }),
      ]);

      if (!forum) {
        return {
          message: `Forum with ID ${createForumReplyDto.forumId} not found`,
        };
      }

      if (!replier) {
        return {
          message: `User with ID ${createForumReplyDto.userId} not found`,
        };
      }

      const newReply = this.forumRepliesRepository.create({
        reply_text: createForumReplyDto.replyText,
        created_by: createForumReplyDto.createdBy,
        forum: forum,
        user: replier,
        updated_by: createForumReplyDto.updatedBy,
        comments: createForumReplyDto.comments,
      });

      const savedReply = await this.forumRepliesRepository.save(newReply);

      const result = await this.userNotificationService.createForumReplyNotification(forum,replier);

      const notificationId = result.responseBody.notificationId;

      
      return {
        message: 'replied to query successfully', forumReplyId: savedReply.pk_forum_reply_id,
        notificationId : notificationId
      };

    } catch (error) {
      return {
        message: 'Failed to create forum reply',
      };
    }
  }

  async getRepliesByForumId(forumId: number,userId: number) {
    try {
      const replies = await this.forumRepliesRepository.find({
        where: { forum: { pk_forum_id: forumId } },
        relations: ['user','upVote'] 
      });
  
      const formattedReplies = replies.map(reply => {
        
        const isLikedByUser = reply.upVote.some(
          upvote => upvote.fk_user_id === userId
        )

        return {
        replyDetails: {
          replyID: reply.pk_forum_reply_id,
          replyText: reply.reply_text,
          isLikedByUser: isLikedByUser
        },
        userDetails: {
          userID: reply.user?.pk_user_id,
          userName: reply.user?.employee_name
        },
        updatedDate: reply.updated_date
      }});
  
      return formattedReplies;
    } catch (error) {
      return {
        message: 'Failed to retrieve forum replies'
      };
    }
  }

  async getRepliesByUserId(userId: number, page: number = 1, limit: number = 10) {
    try {
      // Ensure pagination parameters are valid
      page = page < 1 ? 1 : page;
      limit = limit < 1 ? 10 : limit;
  
      // Calculate skip value for pagination
      const skip = (page - 1) * limit;
  
      // Get total count for pagination
      const totalCount = await this.forumRepliesRepository.count({
        where: { user: { pk_user_id: userId } }
      });
  
      // Calculate total pages
      const totalPages = Math.ceil(totalCount / limit);
      
      // Query the database with pagination
      const replies = await this.forumRepliesRepository.find({
        where: { user: { pk_user_id: userId } },
        relations: ['forum', 'forum.userDetails', 'forum.course', 'user', 'upVote'],
        order: { created_date: 'DESC' },
        skip: skip,
        take: limit
      });
  
      if (!replies.length && totalCount > 0) {
        // If no replies found but there are replies in other pages,
        // adjust to the last page
        if (page > totalPages) {
          return this.getRepliesByUserId(userId, totalPages, limit);
        }
      }
  
      // Process replies same as before
      const forumsMap = new Map<number, any>();
      
      replies.forEach(reply => {
        const isLikedByUser = reply.upVote.some(
          upvote => upvote.fk_user_id === userId
        );
  
        const forum = reply.forum;
        if (!forumsMap.has(forum.pk_forum_id)) {
          forumsMap.set(forum.pk_forum_id, {
            forumID: forum.pk_forum_id,
            courseID: forum.fk_course_id,
            createdDate: forum.created_date,
            courseName: forum.course?.course_title,
            forumTitle: forum.forum_title,
            forumText: forum.forum_text,
            userID: forum.userDetails?.pk_user_id,
            userName: forum.userDetails?.employee_name,
            replies: []
          });
        }
        
        forumsMap.get(forum.pk_forum_id).replies.push({
          replyID: reply.pk_forum_reply_id,
          replyText: reply.reply_text,
          userID: reply.user?.pk_user_id,
          userName: reply.user?.employee_name,
          replyDate: reply.created_date,
          isLikedByUser,
          counter: reply.upvote_count,
        });
      });
  
      const result = Array.from(forumsMap.values());
      
      // Return with pagination metadata
      return {
        forums: result,
        meta: {
          totalItems: totalCount,
          totalPages: totalPages,
          currentPage: page,
          itemsPerPage: limit
        }
      };
    } catch (error) {
      console.error('Error in getRepliesByUserId:', error);
      return {
        message: 'Failed to retrieve user replies',
        error: error.message
      };
    }
  }
  async updateForumReply(updateForumReplyDto: UpdateForumReplyDto) {
    try {
      const reply = await this.forumRepliesRepository.findOne({
        where: { pk_forum_reply_id: updateForumReplyDto.forumReplyId },
        relations: ['user']
      });

      if (!reply) {
        return {
          message: `Forum Reply ID ${updateForumReplyDto.forumReplyId} not found`
        };
      }

      if (updateForumReplyDto.forumId) {
        const forum = await this.forumRepository.findOne({
          where: { pk_forum_id: updateForumReplyDto.forumId }
        });
        if (!forum) {
          return {
            message: `Forum ID ${updateForumReplyDto.forumId} not found`
          };
        }
        reply.forum = forum;
      }

      if (updateForumReplyDto.replyText) {
        reply.reply_text = updateForumReplyDto.replyText;
      }

      reply.updated_by = updateForumReplyDto.updatedBy;
      if (updateForumReplyDto.comments !== undefined) {
        reply.comments = updateForumReplyDto.comments;
      }

      await this.forumRepliesRepository.save(reply);

      return {
        message: 'Reply updated successfully',
        updatedReply: {
          replyDetails: {
            replyID: reply.pk_forum_reply_id,
            replyText: reply.reply_text,
          },
          userDetails: {
            userID: reply.user?.pk_user_id,
            userName: reply.user?.employee_name
          },
          updatedDate: reply.updated_date
        }
      };
    } catch (error) {
      return {
        message: 'Failed to update forum reply'
      };
    }
  }

  async deleteForumReply(forumReplyId: number) {
    try {
      const reply = await this.forumRepliesRepository.findOne({
        where: { pk_forum_reply_id: forumReplyId }
      });

      if (!reply) {
        return {
          message: `Forum Reply ID ${forumReplyId} not found`
        };
      }

      await this.forumRepliesRepository.remove(reply);

      return {
        message: 'Reply deleted successfully',
        deletedReplyId: forumReplyId
      };
    } catch (error) {
      return {
        message: 'Failed to delete forum reply'
      };
    }
  }

  async getAllForumReplies(userId: number) {
    try {
      const replies = await this.forumRepliesRepository.find({
        relations: ['forum', 'user','upVote']
      });
  
      const formattedReplies = replies.map(reply => 
        
        {
          const isLikedByUser = reply.upVote.some(
            upvote => upvote.fk_user_id === userId
          )

          return{
        replyDetails: {
          replyID: reply.pk_forum_reply_id,
          replyText: reply.reply_text,
          isLikedByUser,
          likeCount: reply.upvote_count
        },
        userDetails: {
          userID: reply.user?.pk_user_id,
          userName: reply.user?.employee_name
        },
        updatedDate: reply.updated_date,
        forumID: reply.forum?.pk_forum_id,
        forumTitle: reply.forum?.forum_title,
        createdDate: reply.forum?.created_date  
      }});
  
      return formattedReplies;
    } catch (error) {
      return {
        message: 'Failed to retrieve forum replies'
      };
    }
  }
}

