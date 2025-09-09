import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ForumReply } from 'src/forum-replies/entity/forum-replies.entity';
import { Repository, DataSource } from 'typeorm';
import { ForumReplyUpvote } from './entity/forum_reply_upvotes.entity';
import { CreateForumReplyUpvoteDto } from './dto/create-forum_reply_upvotes.dto';
import { UpdateForumReplyUpvoteDto } from './dto/update-forum_reply_upvotes.dto';

@Injectable()
export class ForumReplyUpvotesService {
  constructor(
    @InjectRepository(ForumReply)
    private readonly forumReplyRepository: Repository<ForumReply>,
    @InjectRepository(ForumReplyUpvote)
    private readonly forumReplyUpvoteRepository: Repository<ForumReplyUpvote>,
    private readonly dataSource: DataSource,
  ) {}

  async create(createForumReplyUpvoteDto: CreateForumReplyUpvoteDto, userID: number) {
    try {
      // Validate forumReplyID
      if (!createForumReplyUpvoteDto.forumReplyID || createForumReplyUpvoteDto.forumReplyID <= 0) {
        throw new BadRequestException('Invalid forumReplyID');
      }

      // Check if user already liked this reply
      const alreadyUpvoted = await this.forumReplyUpvoteRepository.find({
        where: {
          fk_user_id: userID,
          fk_forum_reply_id: createForumReplyUpvoteDto.forumReplyID,
        },
      });

      if (alreadyUpvoted.length > 0) {
        return {
          message: 'You already liked this reply',
        };
      }

      // Find the reply
      const reply = await this.forumReplyRepository.findOne({
        where: { pk_forum_reply_id: createForumReplyUpvoteDto.forumReplyID },
      });

      if (!reply) {
        throw new NotFoundException('Reply not found');
      }

      // Increment like count
      reply.upvote_count = reply.upvote_count + 1;
      await this.forumReplyRepository.save(reply);

      // Create upvote record
      const createUpvote = this.forumReplyUpvoteRepository.create({
        fk_user_id: userID,
        fk_forum_reply_id: createForumReplyUpvoteDto.forumReplyID,
        created_date: new Date(),
      });

      await this.forumReplyUpvoteRepository.save(createUpvote);

      return {
        message: 'Successfully liked',
      };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Unable to like reply');
    }
  }

  async remove(updateForumReplyUpvoteDto: UpdateForumReplyUpvoteDto, userID: number) {
    try {
      // Validate forumReplyID
      if (!updateForumReplyUpvoteDto.forumReplyID || updateForumReplyUpvoteDto.forumReplyID <= 0) {
        throw new BadRequestException('Invalid forumReplyID');
      }

      // Find the upvote record
      const upvote = await this.forumReplyUpvoteRepository.findOne({
        where: {
          fk_forum_reply_id: updateForumReplyUpvoteDto.forumReplyID,
          fk_user_id: userID,
        },
      });

      if (!upvote) {
        throw new NotFoundException('No like found for this user and reply');
      }

      const queryRunner = this.dataSource.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();

      try {
        // Find the forum reply to update its counter
        const forumReply = await this.forumReplyRepository.findOne({
          where: {
            pk_forum_reply_id: updateForumReplyUpvoteDto.forumReplyID,
          },
        });

        if (!forumReply) {
          throw new NotFoundException('Forum reply not found');
        }

        // Decrement the counter, ensuring it doesn't go below 0
        if (forumReply.upvote_count > 0) {
          forumReply.upvote_count -= 1;
        }

        // Save the updated forum reply with decremented counter
        await queryRunner.manager.save(ForumReply, forumReply);

        // Remove the upvote record
        await queryRunner.manager.remove(ForumReplyUpvote, upvote);

        // Commit the transaction
        await queryRunner.commitTransaction();

        return {
          message: 'Successfully unliked',
        };
      } catch (error) {
        // Rollback in case of error
        await queryRunner.rollbackTransaction();
        throw error;
      } finally {
        // Release the query runner
        await queryRunner.release();
      }
    } catch (error) {
      console.error('Error in remove method:', error);
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Unable to unlike reply');
    }
  }
}