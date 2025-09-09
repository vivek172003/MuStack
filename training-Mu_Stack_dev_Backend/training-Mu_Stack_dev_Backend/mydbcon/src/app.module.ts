/* eslint-disable prettier/prettier */
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RolesModule } from './roles-lookup/roles.module';
import { RolesLookup } from './roles-lookup/entity/roles.entity';
import { FunctionModule } from './function-lookup/function.module';
import { CoursesModule } from './courses-lookup/courses.module';
import { CoursesLookup } from './courses-lookup/entity/courses.entity';
import { TopicsModule } from './topics-lookup/topics.module';
import { TopicLookup } from './topics-lookup/entity/topics.entity';
import { SubtopicsModule } from './subtopics-lookup/subtopics.module';
import { Subtopic } from './subtopics-lookup/entity/subtopics.entity';
import { MaterialsModule } from './reference-materials/materials.module';
import { ReferenceMaterial } from './reference-materials/entity/materials.entity';
import { ForumModule } from './forum/forum.module';
import { Forum } from './forum/entity/forum.entity';
import { ForumRepliesModule } from './forum-replies/forum-replies.module';
import { ForumReply } from './forum-replies/entity/forum-replies.entity';
import { Function } from './function-lookup/entity/function.entity';
import { QuestionsModule } from './questions/questions.module';
import { Question } from './questions/entity/questions.entity';
import { OptionsModule } from './question-options/options.module';
import { Options } from './question-options/entity/options.entity';
import { RoleFunctionModule } from './role-function-mapping/role-function.module';
import { RoleFunction } from './role-function-mapping/entity/role-function.entity';
import { AttemptModule } from './knowledge-test-attempt-details/attempt.module';
import { KnowledgeTestAttemptDetails } from './knowledge-test-attempt-details/entity/attempt.entity';
import { EmployeeRequestModule } from './user-request-mapping/employee-request.module';
import { UserRequestMapping } from './user-request-mapping/entity/employee-request.entity';
import { EmployeeModule } from './user-details/employee.module';
import { NotificationModule } from './notification/notification.module';
import { Notification } from './notification/entity/notification.entity';
import { UserDetails } from './user-details/entity/employee.entity';
import { EmployeeRoleModule } from './user-role-mapping/employee-role.module';
import { UserRoleMapping } from './user-role-mapping/entity/employee-role.entity';
import { EmployeeCourseModule } from './user-course-mapping/employee-course.module';
import { UserCourseMapping } from './user-course-mapping/entity/employee-course.entity';
import { NotesModule } from './notes-details/notes.module';
import { NotesDetails } from './notes-details/entity/notes.entity';
import { UserNotificationMapping } from './user-notification-mapping/entity/user-notification.entity';
import { UserNotificationModule } from './user-notification-mapping/user-notification.module';
import { EmployeeRequestStatusModule } from './request-status-lookup/employee-request-status.module';
import { RequestStatusLookup } from './request-status-lookup/entity/employee-request-status.entity';
import { EmployeeTopicMapModule } from './user-topic-mapping/employee-topic-map.module';
import { UserTopicMapping } from './user-topic-mapping/entity/employee-topic-map.entity';
import { TopicCourseMappingModule } from './topic_course_mapping/topic_course_mapping.module';
import { TopicCourseMapping } from './topic_course_mapping/entity/topic_course_mapping.entity';
import { UserSubtopicMappingModule } from './user-subtopic-mapping/user-subtopic-mapping.module';
import { QuestionTypeLookupModule } from './question-type-lookup/question-type-lookup.module';
import { QuestionTypeMappingModule } from './question-type-mapping/question-type-mapping.module';
import { QuizAttemptDetailsModule } from './quiz-attempt-details/quiz-attempt-details.module';
import { UserFlashcardDetailsModule } from './user-flashcard-details/user-flashcard-details.module';
import { UserFlashcardDetails } from './user-flashcard-details/entity/user-flashcard-details.entity';
import { UserSubtopicMapping } from './user-subtopic-mapping/entity/user-subtopic-mapping.entity';
import { QuestionTypeMapping } from './question-type-mapping/entity/question-type-mapping.entity';
import { QuestionType } from './question-type-lookup/entity/question-type-lookup.entity';
import { QuizAttempt } from './quiz-attempt-details/entity/quiz-attempt-details.entity';
import { ForumReplyUpvotesModule } from './forum_reply_upvotes/forum_reply_upvotes.module';
import { ForumReplyUpvote } from './forum_reply_upvotes/entity/forum_reply_upvotes.entity';
import { AuthModule } from './auth/auth.module';
import {CourseModule} from './excel-upload/course/course.module';

import { ValidationModule } from './validations/validation.module';
import { UserNotificationMappingGateway } from './user-notification-mapping/user-notification-mapping.gateway';

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forRootAsync({
      imports : [ConfigModule],
      useFactory : (configService : ConfigService) => ({
        type : 'postgres',
        host : configService.get('DB_HOST'),
        port : +configService.get('DB_PORT') || 5432,
        username : configService.get('DB_USERNAME') || 'enggexcellence_user',
        password : configService.get<string>('DB_PASSWORD') || 'Musigma@10',
        database : configService.get<string>('DB_DATABASE') || 'enggexcl',
        schema: configService.get('DB_SCHEMA') || 'mustack',
        entities: [
          RolesLookup,
          CoursesLookup, 
          TopicLookup, 
          Subtopic, 
          ReferenceMaterial, 
          Forum, 
          ForumReply, 
          Function, 
          Question, 
          Options, 
          RoleFunction, 
          KnowledgeTestAttemptDetails, 
          UserRequestMapping, 
          UserDetails, 
          UserRoleMapping, 
          UserCourseMapping, 
          NotesDetails, 
          Notification,
          UserNotificationMapping, 
          RequestStatusLookup, 
          UserTopicMapping,
          TopicCourseMapping,
          UserFlashcardDetails,
          UserSubtopicMapping,
          QuestionTypeMapping,
          QuestionType,
          QuizAttempt,
          ForumReplyUpvote
        ],
        synchronize : false
      }),
      inject : [ConfigService]
    }),
    RolesModule,
    FunctionModule, 
    NotesModule,
    CoursesModule,
    TopicsModule,
    SubtopicsModule,
    MaterialsModule,
    ForumModule, 
    ForumRepliesModule, 
    QuestionsModule, 
    OptionsModule,
    RoleFunctionModule,
    AttemptModule, 
    EmployeeRequestModule,
    EmployeeModule,
    NotificationModule,
    EmployeeRoleModule,
    EmployeeCourseModule,
    UserNotificationModule,
    EmployeeRequestStatusModule,
    EmployeeTopicMapModule,
    TopicCourseMappingModule,
    UserSubtopicMappingModule,
    QuestionTypeLookupModule,
    QuizAttemptDetailsModule,
    UserFlashcardDetailsModule,
    QuestionTypeMappingModule,
    ForumReplyUpvotesModule,
    AuthModule,
    CourseModule,
    ValidationModule,
    
  ],
  providers: [UserNotificationMappingGateway],
})
export class AppModule {}