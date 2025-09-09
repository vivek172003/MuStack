import { Module } from '@nestjs/common';
import { NotificationController } from './notification.controller';
import { NotificationService } from './notification.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification } from './entity/notification.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Notification, UserDetails])],
  controllers: [NotificationController],
  providers: [NotificationService], // Add NotificationGateway to providers

})
export class NotificationModule {}