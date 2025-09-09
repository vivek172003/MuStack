import { Module } from '@nestjs/common';
import { ForumReplyUpvotesService } from './forum_reply_upvotes.service';
import { ForumReplyUpvotesController } from './forum_reply_upvotes.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { ForumReplyUpvote } from './entity/forum_reply_upvotes.entity';
import { ForumReply } from 'src/forum-replies/entity/forum-replies.entity';

@Module({
   imports: [TypeOrmModule.forFeature([ ForumReplyUpvote,UserDetails,ForumReply ])],
  providers: [ForumReplyUpvotesService],
  controllers: [ForumReplyUpvotesController]
})
export class ForumReplyUpvotesModule {}
