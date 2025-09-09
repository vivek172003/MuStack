import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CourseController } from './course.controller';
import { CoursesLookup } from '../../courses-lookup/entity/courses.entity';
import { TopicLookup } from 'src/topics-lookup/entity/topics.entity';
import { Subtopic } from 'src/subtopics-lookup/entity/subtopics.entity';
import { TopicCourseMapping } from 'src/topic_course_mapping/entity/topic_course_mapping.entity';
import { DataExtractionService } from './data-extraction.service';
import { DataProcessingService } from './data-processing.service';
import { DataStorageService } from './data-storage.service';
import { ExcelHandlingService } from './excel-handling.service';

@Module({
  imports: [
    // Register all required entities directly in this module
    TypeOrmModule.forFeature([
      CoursesLookup,
      TopicLookup,
      Subtopic,
      TopicCourseMapping
    ]),
    // These modules might be needed for other services in your module

  ],
  controllers: [CourseController],
  providers: [
    DataExtractionService,
    DataProcessingService,
    DataStorageService,
    ExcelHandlingService
  ],
  exports: [
    DataExtractionService,
    DataProcessingService,
    DataStorageService,
    ExcelHandlingService,
    // Export TypeORM repositories if other modules need them
    TypeOrmModule
  ],
})
export class CourseModule {}