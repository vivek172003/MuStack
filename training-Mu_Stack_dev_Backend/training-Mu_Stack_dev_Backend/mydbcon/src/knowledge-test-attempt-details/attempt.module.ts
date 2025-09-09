import { Module } from '@nestjs/common';
import { KnowledgeTestController } from './attempt.controller';
import { KnowledgeTestService } from './attempt.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { KnowledgeTestAttemptDetails } from './entity/attempt.entity';
import { TopicLookup } from 'src/topics-lookup/entity/topics.entity';
import { UserTopicMapping } from 'src/user-topic-mapping/entity/employee-topic-map.entity';
import { Question } from 'src/questions/entity/questions.entity';
import { CoursesLookup } from 'src/courses-lookup/entity/courses.entity';
import { Options } from 'src/question-options/entity/options.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { UserCourseMapping } from 'src/user-course-mapping/entity/employee-course.entity';
import { TopicCourseMapping } from 'src/topic_course_mapping/entity/topic_course_mapping.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Question,KnowledgeTestAttemptDetails, TopicLookup, UserTopicMapping, CoursesLookup, Options, UserDetails, UserTopicMapping,TopicCourseMapping, UserCourseMapping])],
  controllers: [KnowledgeTestController],
  providers: [KnowledgeTestService]
})
export class AttemptModule {}
