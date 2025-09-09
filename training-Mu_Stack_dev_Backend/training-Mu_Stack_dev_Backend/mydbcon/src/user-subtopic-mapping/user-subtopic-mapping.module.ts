import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserSubtopicMappingController } from './user-subtopic-mapping.controller';
import { UserSubtopicMappingService } from './user-subtopic-mapping.service';
import { UserSubtopicMapping } from './entity/user-subtopic-mapping.entity';
import { UserDetails } from '../user-details/entity/employee.entity';
import { UserCourseMapping } from '../user-course-mapping/entity/employee-course.entity';
import { TopicCourseMapping } from 'src/topic_course_mapping/entity/topic_course_mapping.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserSubtopicMapping,
      UserDetails,
      UserCourseMapping,
      TopicCourseMapping
    ])
  ],
  controllers: [UserSubtopicMappingController],
  providers: [UserSubtopicMappingService],
  exports: [UserSubtopicMappingService]
})
export class UserSubtopicMappingModule {}