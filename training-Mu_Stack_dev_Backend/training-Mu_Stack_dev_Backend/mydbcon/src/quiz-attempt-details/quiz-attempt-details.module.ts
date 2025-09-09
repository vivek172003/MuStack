import { Module } from '@nestjs/common';
import { QuizAttemptController } from './quiz-attempt-details.controller';
import { QuizAttemptService } from './quiz-attempt-details.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuizAttempt } from './entity/quiz-attempt-details.entity';
import { Question } from 'src/questions/entity/questions.entity';
import { Options } from 'src/question-options/entity/options.entity';
import { UserCourseMapping } from 'src/user-course-mapping/entity/employee-course.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { CoursesLookup } from 'src/courses-lookup/entity/courses.entity';
import { TopicCourseMapping } from 'src/topic_course_mapping/entity/topic_course_mapping.entity';
import { Notification } from 'src/notification/entity/notification.entity';
import { UserNotificationMapping } from 'src/user-notification-mapping/entity/user-notification.entity';
import { UserNotificationService } from 'src/user-notification-mapping/user-notification.service';
import { UserNotificationMappingGateway } from 'src/user-notification-mapping/user-notification-mapping.gateway';

@Module({
  imports: [TypeOrmModule.forFeature([QuizAttempt, Question, Options, UserCourseMapping, UserDetails, CoursesLookup, TopicCourseMapping,Notification,UserNotificationMapping])],
  controllers: [QuizAttemptController],
  providers: [QuizAttemptService,UserNotificationService,UserNotificationMappingGateway]
})
export class QuizAttemptDetailsModule {}
