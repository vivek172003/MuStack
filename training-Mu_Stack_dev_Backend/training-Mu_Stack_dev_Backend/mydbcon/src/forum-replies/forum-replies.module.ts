import { Module } from '@nestjs/common';
import { ForumRepliesService } from './forum-replies.service';
import { ForumRepliesController } from './forum-replies.controller';
import { ForumReply } from './entity/forum-replies.entity';
import { Forum } from '../forum/entity/forum.entity';
import { UserDetails } from '../user-details/entity/employee.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification } from 'src/notification/entity/notification.entity';
import { UserNotificationMapping } from 'src/user-notification-mapping/entity/user-notification.entity';
import { UserNotificationService } from 'src/user-notification-mapping/user-notification.service';
import { ValidationService } from 'src/validations/validation.service';
import { UserNotificationMappingGateway } from 'src/user-notification-mapping/user-notification-mapping.gateway';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ForumReply, 
      Forum,
      UserDetails,
      Notification,
      UserNotificationMapping  // Add this line to make UserDetailsRepository available
    ])
  ],
  providers: [ForumRepliesService,UserNotificationService,ValidationService,UserNotificationMappingGateway],
  controllers: [ForumRepliesController]
})
export class ForumRepliesModule {}
 