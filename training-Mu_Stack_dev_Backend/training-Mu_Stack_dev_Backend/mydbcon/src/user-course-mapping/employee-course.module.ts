import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmployeeCourseController } from './employee-course.controller';
import { EmployeeCourseService } from './employee-course.service';
import { UserCourseMapping } from './entity/employee-course.entity';
import { CoursesLookup } from '../courses-lookup/entity/courses.entity';
import { TopicLookup } from 'src/topics-lookup/entity/topics.entity';
import { UserNotificationService } from 'src/user-notification-mapping/user-notification.service';
import { ValidationService } from 'src/validations/validation.service';
import { UserNotificationMapping } from 'src/user-notification-mapping/entity/user-notification.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { Notification } from 'src/notification/entity/notification.entity';
import { UserNotificationMappingGateway } from 'src/user-notification-mapping/user-notification-mapping.gateway';


@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserCourseMapping,
      UserDetails,
      Notification,
      CoursesLookup,
      UserNotificationMapping,
      TopicLookup,
    ]),
  ],
  controllers: [EmployeeCourseController],
  providers: [EmployeeCourseService,UserNotificationService,ValidationService,UserNotificationMappingGateway],
  exports: [EmployeeCourseService],
})
export class EmployeeCourseModule {}