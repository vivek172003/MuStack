import { Module} from '@nestjs/common';
import { QuestionsService } from './questions.service';
import { QuestionsController } from './questions.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Question } from './entity/questions.entity';
import { TopicLookup } from 'src/topics-lookup/entity/topics.entity';
import { TopicCourseMapping } from '../topic_course_mapping/entity/topic_course_mapping.entity';
import { QuestionTypeMapping } from 'src/question-type-mapping/entity/question-type-mapping.entity';
import { Options } from 'src/question-options/entity/options.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Question, TopicLookup,TopicCourseMapping, Options, QuestionTypeMapping])],
  providers: [QuestionsService],
  controllers: [QuestionsController],
  exports: [TypeOrmModule, QuestionsService], // Export for other modules
})
export class QuestionsModule {}
