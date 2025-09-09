import { Module } from '@nestjs/common';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';
import { CoursesLookup } from './entity/courses.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserCourseMapping } from 'src/user-course-mapping/entity/employee-course.entity';
import { Notification } from 'src/notification/entity/notification.entity';
import { UserNotificationMapping } from 'src/user-notification-mapping/entity/user-notification.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { TopicCourseMapping } from 'src/topic_course_mapping/entity/topic_course_mapping.entity';
import { TopicLookup } from 'src/topics-lookup/entity/topics.entity';
import { Subtopic } from 'src/subtopics-lookup/entity/subtopics.entity';
import { UserNotificationService } from 'src/user-notification-mapping/user-notification.service';
import { ValidationService } from 'src/validations/validation.service';
import { UserNotificationMappingGateway } from 'src/user-notification-mapping/user-notification-mapping.gateway';



@Module({
  imports: [TypeOrmModule.forFeature([CoursesLookup,UserCourseMapping,UserDetails,Notification,UserNotificationMapping,TopicCourseMapping,TopicLookup,Subtopic])],
  controllers: [CoursesController],
  providers: [CoursesService,UserNotificationService,UserNotificationMappingGateway,ValidationService]
})
export class CoursesModule {}



