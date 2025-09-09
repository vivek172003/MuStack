import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserFlashcardDetailsService } from './user-flashcard-details.service';
import { UserFlashcardDetailsController } from './user-flashcard-details.controller';
import { UserFlashcardDetails } from './entity/user-flashcard-details.entity';
import { Question } from 'src/questions/entity/questions.entity';
import { Options } from 'src/question-options/entity/options.entity';
import { TopicCourseMapping } from 'src/topic_course_mapping/entity/topic_course_mapping.entity';
import { QuestionType } from 'src/question-type-lookup/entity/question-type-lookup.entity';
import { QuestionTypeMapping } from 'src/question-type-mapping/entity/question-type-mapping.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { UserCourseMapping } from 'src/user-course-mapping/entity/employee-course.entity';

@Module({
  imports: [TypeOrmModule.forFeature([UserFlashcardDetails, Question, UserCourseMapping,Options,UserDetails, TopicCourseMapping, QuestionTypeMapping, QuestionType])],
  controllers: [UserFlashcardDetailsController],
  providers: [UserFlashcardDetailsService],
  exports: [UserFlashcardDetailsService],
})
export class UserFlashcardDetailsModule {}
