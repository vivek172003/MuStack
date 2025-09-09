import { Injectable, NotFoundException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Question } from './entity/questions.entity';
import { TopicCourseMapping } from 'src/topic_course_mapping/entity/topic_course_mapping.entity';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Options } from 'src/question-options/entity/options.entity';
import { QuestionTypeMapping } from 'src/question-type-mapping/entity/question-type-mapping.entity';
import { UpdateQuestionDto } from './dto/update-questions.dto';
import { CreateOptionDto } from 'src/question-options/dto/create-options.dto';
import { CreateQuestionTypeMappingDto } from 'src/question-type-mapping/dto/create-question-type-mapping.dto';

@Injectable()
export class QuestionsService {
  constructor(
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    private readonly dataSource: DataSource,
  ) {}

  async getAllQuestions(fkCourseId?: number, fkTopicId?: number): Promise<any[]> {
    try {
      const query = this.questionRepository
        .createQueryBuilder('question')
        .leftJoinAndSelect('question.topicCourseMapping', 'topicCourseMapping')
        .leftJoinAndSelect('topicCourseMapping.courseLookup', 'courseLookup')
        .leftJoinAndSelect('topicCourseMapping.topicLookup', 'topicLookup')
        .leftJoinAndSelect('question.options', 'options')
        .leftJoinAndSelect('question.questionTypeMapping', 'questionTypeMapping')
        .leftJoinAndSelect('questionTypeMapping.questionType', 'questionType')
        .leftJoinAndSelect('question.createdByUser', 'createdByUser')
        .leftJoinAndSelect('question.updatedByUser', 'updatedByUser');
      
      if (fkCourseId) {
        query.andWhere('topicCourseMapping.fk_course_id = :fkCourseId', { fkCourseId });
      }
      
      if (fkTopicId) {
        query.andWhere('topicCourseMapping.fk_topic_id = :fkTopicId', { fkTopicId });
      }
      
      const questions = await query.getMany();
      
      const questionTypeMap = new Map();
      
      questions.forEach(question => {
        if (!question.questionTypeMapping || question.questionTypeMapping.length === 0) {
          return;
        }
        
        const typeMapping = question.questionTypeMapping[0];
        if (!typeMapping.questionType) {
          return;
        }
        
        const questionTypeID = typeMapping.fk_question_type_id;
        const questionTypeDescription = typeMapping.questionType.question_type_description;
        const topicID = question.topicCourseMapping?.fk_topic_id;
        const topicName = question.topicCourseMapping?.topicLookup?.topic_name;
        
        if (!topicID || !topicName) {
          return;
        }
        
        const cleanQuestion = {
          questionID: question.pk_question_id,
          questionText: question.question_text,
          isActive: question.is_active,
          createdBy: question.created_by,
          createdByName: question.createdByUser?.employee_name,
          createdDate: question.created_date,
          updatedBy: question.updated_by,
          updatedByName: question.updatedByUser?.employee_name,
          updatedDate: question.updated_date,
          comments: question.comments,
          options: question.options.map(option => ({
            optionID: option.pk_option_id,
            optionContent: option.option_content,
            optionExplanation: option.option_explanation,
            isCorrect: option.is_correct,
            comments: option.comments
          }))
        };
        
        if (!questionTypeMap.has(questionTypeID)) {
          questionTypeMap.set(questionTypeID, {
            questionTypeID,
            questionTypeDescription,
            topics: new Map()
          });
        }
        
        const questionType = questionTypeMap.get(questionTypeID);
        
        if (!questionType.topics.has(topicID)) {
          questionType.topics.set(topicID, {
            topicID,
            topicName,
            questions: []
          });
        }
        
        questionType.topics.get(topicID).questions.push(cleanQuestion);
      });
      
      return Array.from(questionTypeMap.values()).map(questionType => ({
        questionTypeID: questionType.questionTypeID,
        questionTypeDescription: questionType.questionTypeDescription,
        topics: Array.from(questionType.topics.values())
      }));
    } catch (error) {
      console.error('Error fetching questions:', error);
      throw new InternalServerErrorException({ error: 'An error occurred while fetching questions' });
    }
  }  

  private async getOrCreateTopicMapping(
    manager: EntityManager,
    courseID?: number,
    topicID?: number,
    topicCourseMappingID?: number,
    createdBy?: number
  ): Promise<TopicCourseMapping> {
    if (topicCourseMappingID) {
      const topic = await manager.findOne(TopicCourseMapping, {
        where: { pk_topic_course_mapping_id: topicCourseMappingID },
      });
      if (topic) return topic;
    }
  
    if (courseID && topicID) {
      let topic = await manager.findOne(TopicCourseMapping, {
        where: { fk_course_id: courseID, fk_topic_id: topicID },
      });
  
      if (!topic && createdBy !== undefined) {
        topic = manager.create(TopicCourseMapping, {
          fk_course_id: courseID,
          fk_topic_id: topicID,
          created_by: createdBy,
          created_date: new Date(),
        });
        topic = await manager.save(topic);
      }
  
      return topic;
    }
  
    throw new NotFoundException({ error: 'Valid courseID/topicID or topicCourseMappingID is required' });
  }

  private async createOptions(
    manager: EntityManager,
    options: Partial<CreateOptionDto>[],
    questionId: number,
    createdBy: number
  ): Promise<void> {
    if (!options || options.length === 0) return;
  
    const entities = options.map(opt =>
      manager.create(Options, {
        fk_question_id: questionId,
        option_content: opt.optionContent,
        option_explanation: opt.optionExplanation,
        is_correct: opt.isCorrect ?? false,
        created_by: createdBy,
        created_date: new Date(),
        is_active: true,
        comments: opt.comments,
      })
    );
  
    await manager.save(Options, entities);
  }
  
  private async createQuestionTypeMappings(
    manager: EntityManager,
    mappings: Partial<CreateQuestionTypeMappingDto>[],
    questionId: number,
    createdBy: number
  ): Promise<void> {
    if (!mappings || mappings.length === 0) return;
  
    const entities = mappings.map(mapping => {
      if (!mapping.questionTypeID) {
        throw new BadRequestException({ error: 'questionTypeID is required' });
      }
  
      return manager.create(QuestionTypeMapping, {
        fk_question_id: questionId,
        fk_question_type_id: mapping.questionTypeID,
        created_by: createdBy,
        created_date: new Date(),
        is_active: true,
        comments: mapping.comments,
      });
    });
  
    await manager.save(QuestionTypeMapping, entities);
  }

  async createQuestions(userID: number, questions: any[]): Promise<number[]> {
    try {
      const questionIDs: number[] = [];
      await this.dataSource.transaction(async (manager) => {
        for (const item of questions) {
          const topic = await this.getOrCreateTopicMapping(
            manager,
            item.question.courseID,
            item.question.topicID,
            item.question.topicCourseMappingID,
            userID
          );
  
          const questionData = manager.create(Question, {
            fk_topic_course_mapping_id: topic.pk_topic_course_mapping_id,
            question_text: item.question.questionText,
            created_by: userID,
            created_date: new Date(),
            is_active: item.question.isActive ?? true,
            comments: item.question.comments,
          });
  
          const savedQuestion = await manager.save(Question, questionData);
          questionIDs.push(savedQuestion.pk_question_id);
  
          await this.createQuestionTypeMappings(manager, item.questionTypeMappings, savedQuestion.pk_question_id, userID);
          await this.createOptions(manager, item.options, savedQuestion.pk_question_id, userID);
        }
      });
      return questionIDs;
    } catch (error) {
      console.error('Error in createQuestions:', error);
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException({ error: 'An error occurred while creating the questions' });
    }
  }

  async updateQuestion(
    questionId: number,
    data: UpdateQuestionDto,
    options?: Partial<CreateOptionDto>[],
    questionTypeMappings?: Partial<CreateQuestionTypeMappingDto>[],
    courseID?: number,
    topicID?: number,
    updatedBy?: number
  ): Promise<void> {
    try {
      await this.dataSource.transaction(async (manager) => {
        const question = await manager.findOne(Question, {
          where: { pk_question_id: questionId },
          relations: ['topicCourseMapping'],
        });
    
        if (!question) {
          throw new NotFoundException('Question not found');
        }
    
        const effectiveUpdatedBy = updatedBy ?? question.created_by;
    
        let newMapping = question.topicCourseMapping;
        if (courseID !== undefined && topicID !== undefined) {
          // Check if we need a new mapping
          if (!newMapping || courseID !== newMapping.fk_course_id || topicID !== newMapping.fk_topic_id) {
            // First check if the mapping already exists
            let existingMapping = await manager.findOne(TopicCourseMapping, {
              where: { fk_course_id: courseID, fk_topic_id: topicID },
            });
            
            // If not, create a new one
            if (!existingMapping) {
              existingMapping = manager.create(TopicCourseMapping, {
                fk_course_id: courseID,
                fk_topic_id: topicID,
                created_by: effectiveUpdatedBy,
                created_date: new Date(),
              });
              await manager.save(existingMapping);
            }
            
            newMapping = existingMapping;
          }
        }
    
        await manager.update(Question, { pk_question_id: questionId }, {
          fk_topic_course_mapping_id: newMapping?.pk_topic_course_mapping_id ?? question.fk_topic_course_mapping_id,
          question_text: data.questionText ?? question.question_text,
          is_active: data.isActive ?? question.is_active,
          updated_by: effectiveUpdatedBy,
          updated_date: new Date(),
          comments: data.comments ?? question.comments,
        });
    
        if (options !== undefined) {
          await manager.delete(Options, { fk_question_id: questionId });
          await this.createOptions(manager, options, questionId, effectiveUpdatedBy);
        }
    
        if (questionTypeMappings !== undefined) {
          await manager.delete(QuestionTypeMapping, { fk_question_id: questionId });
          await this.createQuestionTypeMappings(manager, questionTypeMappings, questionId, effectiveUpdatedBy);
        }
      });
    } catch (error) {
      console.error('Error in updateQuestion:', error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException({ error: 'An error occurred while updating the question' });
    }
  }

  async updateQuestionStatus(
    questionId: number, 
    statusData: { isActive: boolean; updatedBy?: number; comments?: string }
  ): Promise<void> {
    try {
      const question = await this.questionRepository.findOne({
        where: { pk_question_id: questionId },
      });
  
      if (!question) {
        throw new NotFoundException({ error: `Question with ID ${questionId} not found` });
      }
  
      await this.questionRepository.update(questionId, {
        is_active: statusData.isActive,
        updated_by: statusData.updatedBy ?? question.updated_by,
        updated_date: new Date(),
        comments: statusData.comments ?? question.comments,
      });
    } catch (error) {
      console.error('Error updating question status:', error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException({ error: 'An error occurred while updating the question status' });
    }
  }  
}