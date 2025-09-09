import { Module } from '@nestjs/common';
import { TopicCourseMapping } from './entity/topic_course_mapping.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { CoursesLookup } from 'src/courses-lookup/entity/courses.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TopicLookup } from 'src/topics-lookup/entity/topics.entity';


@Module({
  imports: [TypeOrmModule.forFeature([TopicCourseMapping, UserDetails, CoursesLookup,TopicLookup])],
  exports:[TypeOrmModule]
})
export class TopicCourseMappingModule {}
