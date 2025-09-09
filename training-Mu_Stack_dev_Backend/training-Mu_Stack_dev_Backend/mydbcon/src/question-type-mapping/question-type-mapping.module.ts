import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuestionTypeMapping } from './entity/question-type-mapping.entity';
import { QuestionsModule } from 'src/questions/questions.module';
import { OptionsModule } from 'src/question-options/options.module';
import { QuestionsService } from 'src/questions/questions.service';
import { QuestionTypeLookupModule } from 'src/question-type-lookup/question-type-lookup.module';

@Module({
  imports: [TypeOrmModule.forFeature([QuestionTypeMapping]), QuestionsModule, OptionsModule,QuestionTypeLookupModule],
  controllers: [],
  providers: [QuestionsService]
})
export class QuestionTypeMappingModule {}
