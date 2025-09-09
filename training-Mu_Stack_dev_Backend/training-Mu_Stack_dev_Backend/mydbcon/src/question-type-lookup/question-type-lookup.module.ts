import { Module } from '@nestjs/common';
import { QuestionTypeController } from './question-type-lookup.controller';
import { QuestionTypeService } from './question-type-lookup.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuestionType } from './entity/question-type-lookup.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Module({
  imports: [TypeOrmModule.forFeature([QuestionType,UserDetails])],
  controllers: [QuestionTypeController],
  providers: [QuestionTypeService],
  exports:[QuestionTypeService],
})
export class QuestionTypeLookupModule {}
