import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QuestionType } from './entity/question-type-lookup.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Injectable()
export class QuestionTypeService {
  constructor(
    @InjectRepository(QuestionType)
    private readonly questionTypeRepository: Repository<QuestionType>,
    @InjectRepository(UserDetails)
        private readonly employeeRepository: Repository<UserDetails>,
  ) {}

  // Helper function to transform snake_case to camelCase for QuestionType fields
  public toCamelCase(questionType: QuestionType): any {
    return {
      questionTypeID: questionType.pk_question_type_id,
      questionTypeDescription: questionType.question_type_description,
      createdBy: questionType.created_by,
      createdDate: questionType.created_date,
      updatedBy: questionType.updated_by,
      updatedDate: questionType.updated_date,
      comments: questionType.comments,
      questionTypeMappings: questionType.questionTypeMappings ? questionType.questionTypeMappings.map(mapping => ({
        questionTypeMappingID: mapping.pk_question_type_map_id,
        questionID: mapping.fk_question_id,
        questionTypeID: mapping.fk_question_type_id,
        createdBy: mapping.created_by,
        createdDate: mapping.created_date,
        updatedBy: mapping.updated_by,
        updatedDate: mapping.updated_date,
        comments: mapping.comments
      })) : []
    };
  }

  async findAll(): Promise<any[]> {
    const questionTypes = await this.questionTypeRepository.find({ relations: ['questionTypeMappings'] });
    return questionTypes.map(questionType => this.toCamelCase(questionType));
  }
}