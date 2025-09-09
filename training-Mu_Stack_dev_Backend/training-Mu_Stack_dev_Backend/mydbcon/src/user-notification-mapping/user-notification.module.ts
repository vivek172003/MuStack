import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserNotificationMapping } from './entity/user-notification.entity';
import { UserNotificationService } from './user-notification.service';
import { UserNotificationController } from './user-notification.controller';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { Notification } from 'src/notification/entity/notification.entity';
import { UserNotificationMappingGateway } from './user-notification-mapping.gateway';


@Module({
  imports: [
    TypeOrmModule.forFeature([UserNotificationMapping, UserDetails, Notification]),
  ],
  controllers: [UserNotificationController],
  providers: [UserNotificationService, UserNotificationMappingGateway],
  exports: [UserNotificationService],
})
export class UserNotificationModule {}