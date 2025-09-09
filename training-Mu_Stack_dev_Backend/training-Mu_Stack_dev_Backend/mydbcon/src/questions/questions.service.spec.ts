import { Test, TestingModule } from '@nestjs/testing';
import { QuestionsService } from './questions.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Question } from './entity/questions.entity';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { TopicCourseMapping } from '../topic_course_mapping/entity/topic_course_mapping.entity';
import { Options } from '../question-options/entity/options.entity';
import { QuestionTypeMapping } from '../question-type-mapping/entity/question-type-mapping.entity';
import { UpdateQuestionDto } from './dto/update-questions.dto';
import { CreateOptionDto } from '../question-options/dto/create-options.dto';
import { CreateQuestionTypeMappingDto } from '../question-type-mapping/dto/create-question-type-mapping.dto';
import { BadRequestException, InternalServerErrorException, NotFoundException } from '@nestjs/common';

describe('QuestionsService', () => {
  let service: QuestionsService;
  let questionRepository: Repository<Question>;
  let dataSource: DataSource;
  let entityManager: EntityManager;

  // Mock data
  const mockQuestion = {
    pk_question_id: 1,
    fk_topic_course_mapping_id: 1,
    question_text: 'What is 2+2?',
    is_active: true,
    created_by: 1,
    created_date: new Date(),
    updated_by: null,
    updated_date: null,
    comments: 'Test question',
    topicCourseMapping: {
      pk_topic_course_mapping_id: 1,
      fk_course_id: 1,
      fk_topic_id: 1,
      created_by: 1,
      created_date: new Date(),
      comments: 'Test mapping',
      courseLookup: { course_title: 'Math 101' },
      topicLookup: { topic_name: 'Arithmetic' },
    },
    options: [
      {
        pk_option_id: 1,
        fk_question_id: 1,
        option_content: '4',
        option_explanation: 'Correct answer',
        is_correct: true,
        comments: 'Option 1',
      },
    ],
    questionTypeMapping: [
      {
        pk_question_type_map_id: 1,
        fk_question_id: 1,
        fk_question_type_id: 1,
        created_by: 1,
        created_date: new Date(),
        comments: 'Type mapping',
        questionType: {
          pk_question_type_id: 1,
          question_type_description: 'Multiple Choice',
          created_by: 1,
          created_date: new Date(),
        },
      },
    ],
    createdByUser: { employee_name: 'John Doe' },
    updatedByUser: null,
  };

  const mockUpdateQuestionDto: UpdateQuestionDto = {
    questionText: 'Updated question text',
    isActive: true,
    comments: 'Updated comments',
  };

  const mockOptionDto: Partial<CreateOptionDto> = {
    optionContent: '4',
    optionExplanation: 'Correct answer',
    isCorrect: true,
    comments: 'Option 1',
  };

  const mockQuestionTypeMappingDto: Partial<CreateQuestionTypeMappingDto> = {
    questionTypeID: 1,
    comments: 'Type mapping',
  };

  // Mock repository and data source
  const mockQuestionRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    createQueryBuilder: jest.fn(() => ({
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
    })),
  };

  const mockEntityManager = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockDataSource = {
    transaction: jest.fn((cb) => cb(mockEntityManager)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestionsService,
        {
          provide: getRepositoryToken(Question),
          useValue: mockQuestionRepository,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
      ],
    }).compile();

    service = module.get<QuestionsService>(QuestionsService);
    questionRepository = module.get<Repository<Question>>(getRepositoryToken(Question));
    dataSource = module.get<DataSource>(DataSource);
    entityManager = mockEntityManager as any;
    jest.clearAllMocks();
  });

  describe('createQuestions', () => {
    it('should create questions successfully with topicCourseMappingID', async () => {
      const questions = [
        {
          question: {
            topicCourseMappingID: 1,
            questionText: 'What is 2+2?',
            isActive: true,
            comments: 'Test question',
          },
          options: [mockOptionDto],
          questionTypeMappings: [mockQuestionTypeMappingDto],
        },
      ];

      mockEntityManager.findOne.mockResolvedValueOnce(mockQuestion.topicCourseMapping);
      mockEntityManager.create
        .mockReturnValueOnce(mockQuestion)
        .mockReturnValueOnce(mockQuestion.questionTypeMapping[0])
        .mockReturnValueOnce(mockQuestion.options[0]);
      mockEntityManager.save
        .mockResolvedValueOnce(mockQuestion)
        .mockResolvedValueOnce([mockQuestion.questionTypeMapping[0]])
        .mockResolvedValueOnce([mockQuestion.options[0]]);

      const result = await service.createQuestions(1, questions);

      expect(mockEntityManager.findOne).toHaveBeenCalledWith(TopicCourseMapping, {
        where: { pk_topic_course_mapping_id: 1 },
      });
      expect(mockEntityManager.create).toHaveBeenCalledTimes(3);
      expect(mockEntityManager.save).toHaveBeenCalledTimes(3);
      expect(result).toEqual([1]);
    });

    it('should create questions successfully with courseID and topicID', async () => {
      const questions = [
        {
          question: {
            courseID: 1,
            topicID: 1,
            questionText: 'What is 2+2?',
            isActive: true,
            comments: 'Test question',
          },
          options: [mockOptionDto],
          questionTypeMappings: [mockQuestionTypeMappingDto],
        },
      ];

      // First find existing mapping - return null to create a new one
      mockEntityManager.findOne.mockResolvedValueOnce(null);
      
      // Then create new mapping
      const newTopicMapping = {
        ...mockQuestion.topicCourseMapping,
        pk_topic_course_mapping_id: 2,
      };
      
      // Mock the create and save of the mapping
      mockEntityManager.create
        .mockReturnValueOnce(newTopicMapping)
        .mockReturnValueOnce(mockQuestion)
        .mockReturnValueOnce(mockQuestion.questionTypeMapping[0])
        .mockReturnValueOnce(mockQuestion.options[0]);
      mockEntityManager.save
        .mockResolvedValueOnce(newTopicMapping)
        .mockResolvedValueOnce({ ...mockQuestion, fk_topic_course_mapping_id: 2 })
        .mockResolvedValueOnce([mockQuestion.questionTypeMapping[0]])
        .mockResolvedValueOnce([mockQuestion.options[0]]);

      const result = await service.createQuestions(1, questions);

      expect(mockEntityManager.findOne).toHaveBeenCalledWith(TopicCourseMapping, {
        where: { fk_course_id: 1, fk_topic_id: 1 },
      });
      expect(mockEntityManager.create).toHaveBeenCalledTimes(4);
      expect(mockEntityManager.save).toHaveBeenCalledTimes(4);
      expect(result).toEqual([1]);
    });

    it('should throw NotFoundException if topic mapping not found and no course/topic IDs', async () => {
      const questions = [
        {
          question: {
            questionText: 'What is 2+2?',
            isActive: true,
            comments: 'Test question',
          },
          options: [mockOptionDto],
          questionTypeMappings: [mockQuestionTypeMappingDto],
        },
      ];

      await expect(service.createQuestions(1, questions)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if questionTypeID is missing', async () => {
      const questions = [
        {
          question: {
            topicCourseMappingID: 1,
            questionText: 'What is 2+2?',
            isActive: true,
            comments: 'Test question',
          },
          options: [mockOptionDto],
          questionTypeMappings: [{ comments: 'Test' }], // Missing questionTypeID
        },
      ];

      mockEntityManager.findOne.mockResolvedValueOnce(mockQuestion.topicCourseMapping);
      mockEntityManager.create.mockReturnValueOnce(mockQuestion);
      mockEntityManager.save.mockResolvedValueOnce(mockQuestion);

      await expect(service.createQuestions(1, questions)).rejects.toThrow(BadRequestException);
    });

    it('should handle empty options and mappings', async () => {
      const questions = [
        {
          question: {
            topicCourseMappingID: 1,
            questionText: 'What is 2+2?',
            isActive: true,
            comments: 'Test question',
          },
          options: [],
          questionTypeMappings: [],
        },
      ];

      mockEntityManager.findOne.mockResolvedValueOnce(mockQuestion.topicCourseMapping);
      mockEntityManager.create.mockReturnValueOnce(mockQuestion);
      mockEntityManager.save.mockResolvedValueOnce(mockQuestion);

      const result = await service.createQuestions(1, questions);

      expect(mockEntityManager.findOne).toHaveBeenCalledTimes(1);
      expect(mockEntityManager.create).toHaveBeenCalledTimes(1);
      expect(mockEntityManager.save).toHaveBeenCalledTimes(1);
      expect(result).toEqual([1]);
    });

    it('should throw InternalServerErrorException on database error', async () => {
      const questions = [
        {
          question: {
            topicCourseMappingID: 1,
            questionText: 'What is 2+2?',
            isActive: true,
            comments: 'Test question',
          },
          options: [mockOptionDto],
          questionTypeMappings: [mockQuestionTypeMappingDto],
        },
      ];

      mockEntityManager.findOne.mockResolvedValueOnce(mockQuestion.topicCourseMapping);
      mockEntityManager.create.mockReturnValueOnce(mockQuestion);
      mockEntityManager.save.mockRejectedValueOnce(new Error('DB error'));

      await expect(service.createQuestions(1, questions)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('getAllQuestions', () => {
    it('should return questions organized by type and topic', async () => {
      const validQuestion = {
        ...mockQuestion,
        questionTypeMapping: [
          {
            ...mockQuestion.questionTypeMapping[0],
            questionType: {
              ...mockQuestion.questionTypeMapping[0].questionType,
            },
          },
        ],
        topicCourseMapping: {
          ...mockQuestion.topicCourseMapping,
          courseLookup: { ...mockQuestion.topicCourseMapping.courseLookup },
          topicLookup: { ...mockQuestion.topicCourseMapping.topicLookup },
        },
      };
      
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([validQuestion]),
      };
      
      mockQuestionRepository.createQueryBuilder.mockReturnValue(queryBuilder);

      const result = await service.getAllQuestions(1, 1);

      expect(mockQuestionRepository.createQueryBuilder).toHaveBeenCalledWith('question');
      expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('question.topicCourseMapping', 'topicCourseMapping');
      expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('topicCourseMapping.courseLookup', 'courseLookup');
      expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('topicCourseMapping.topicLookup', 'topicLookup');
      expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('question.options', 'options');
      expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('question.questionTypeMapping', 'questionTypeMapping');
      expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('questionTypeMapping.questionType', 'questionType');
      expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('question.createdByUser', 'createdByUser');
      expect(queryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('question.updatedByUser', 'updatedByUser');
      expect(queryBuilder.andWhere).toHaveBeenCalledWith('topicCourseMapping.fk_course_id = :fkCourseId', { fkCourseId: 1 });
      expect(queryBuilder.andWhere).toHaveBeenCalledWith('topicCourseMapping.fk_topic_id = :fkTopicId', { fkTopicId: 1 });
      
      expect(result).toHaveLength(1);
      expect(result[0].questionTypeID).toBe(1);
      expect(result[0].topics[0].topicID).toBe(1);
    });

    it('should handle questions with missing type mappings', async () => {
      const questionWithoutType = {
        ...mockQuestion,
        questionTypeMapping: [],
        topicCourseMapping: {
          ...mockQuestion.topicCourseMapping,
          courseLookup: { ...mockQuestion.topicCourseMapping.courseLookup },
          topicLookup: { ...mockQuestion.topicCourseMapping.topicLookup },
        },
      };
      
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([questionWithoutType]),
      };
      
      mockQuestionRepository.createQueryBuilder.mockReturnValue(queryBuilder);

      const result = await service.getAllQuestions();

      expect(result).toHaveLength(0);
    });

    it('should handle questions with missing topic information', async () => {
      const questionWithoutTopic = {
        ...mockQuestion,
        questionTypeMapping: [
          {
            ...mockQuestion.questionTypeMapping[0],
            questionType: {
              ...mockQuestion.questionTypeMapping[0].questionType,
            },
          },
        ],
        topicCourseMapping: null,
      };
      
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([questionWithoutTopic]),
      };
      
      mockQuestionRepository.createQueryBuilder.mockReturnValue(queryBuilder);

      const result = await service.getAllQuestions();

      expect(result).toHaveLength(0);
    });

    it('should throw InternalServerErrorException on database failure', async () => {
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockRejectedValue(new Error('DB error')),
      };
      
      mockQuestionRepository.createQueryBuilder.mockReturnValue(queryBuilder);

      await expect(service.getAllQuestions()).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('updateQuestion', () => {
    it('should update question successfully with new course and topic', async () => {
      // First find the question to update
      mockEntityManager.findOne.mockResolvedValueOnce({
        ...mockQuestion,
        topicCourseMapping: mockQuestion.topicCourseMapping
      });
      
      // Then check if we need a new mapping - should find none
      mockEntityManager.findOne.mockResolvedValueOnce(null);
      
      // Create new mapping
      const newMapping = {
        pk_topic_course_mapping_id: 2,
        fk_course_id: 2,
        fk_topic_id: 2,
        created_by: 1,
        created_date: new Date(),
        comments: 'New mapping',
      };
      
      // Mock create and save of the new mapping
      mockEntityManager.create.mockReturnValueOnce(newMapping);
      mockEntityManager.save.mockResolvedValueOnce(newMapping);
      
      // Update question
      mockEntityManager.update.mockResolvedValueOnce({ affected: 1 });
      
      // Delete old options and mappings
      mockEntityManager.delete.mockResolvedValueOnce({ affected: 1 });
      mockEntityManager.delete.mockResolvedValueOnce({ affected: 1 });
      
      // Create new options and mappings
      mockEntityManager.create
        .mockReturnValueOnce(mockQuestion.options[0])
        .mockReturnValueOnce(mockQuestion.questionTypeMapping[0]);
      mockEntityManager.save
        .mockResolvedValueOnce([mockQuestion.options[0]])
        .mockResolvedValueOnce([mockQuestion.questionTypeMapping[0]]);

      await service.updateQuestion(
        1,
        mockUpdateQuestionDto,
        [mockOptionDto],
        [mockQuestionTypeMappingDto],
        2,
        2,
        1
      );

      // Verify it found the question
      expect(mockEntityManager.findOne).toHaveBeenCalledWith(Question, {
        where: { pk_question_id: 1 },
        relations: ['topicCourseMapping'],
      });
      
      // Verify it looked for existing mapping
      expect(mockEntityManager.findOne).toHaveBeenCalledWith(TopicCourseMapping, {
        where: { fk_course_id: 2, fk_topic_id: 2 },
      });
      
      // Verify it updated the question
      expect(mockEntityManager.update).toHaveBeenCalledWith(
        Question,
        { pk_question_id: 1 },
        expect.objectContaining({
          fk_topic_course_mapping_id: 2,
          question_text: mockUpdateQuestionDto.questionText,
          is_active: mockUpdateQuestionDto.isActive,
          comments: mockUpdateQuestionDto.comments,
        })
      );
      
      // Verify it deleted old options and mappings
      expect(mockEntityManager.delete).toHaveBeenCalledWith(Options, { fk_question_id: 1 });
      expect(mockEntityManager.delete).toHaveBeenCalledWith(QuestionTypeMapping, { fk_question_id: 1 });
    });

    it('should update question without changing topic', async () => {
      mockEntityManager.findOne.mockResolvedValueOnce({
        ...mockQuestion,
        topicCourseMapping: mockQuestion.topicCourseMapping
      });
      mockEntityManager.update.mockResolvedValueOnce({ affected: 1 });
      mockEntityManager.delete
        .mockResolvedValueOnce({ affected: 1 })
        .mockResolvedValueOnce({ affected: 1 });
      mockEntityManager.create
        .mockReturnValueOnce(mockQuestion.options[0])
        .mockReturnValueOnce(mockQuestion.questionTypeMapping[0]);
      mockEntityManager.save
        .mockResolvedValueOnce([mockQuestion.options[0]])
        .mockResolvedValueOnce([mockQuestion.questionTypeMapping[0]]);

      await service.updateQuestion(
        1, 
        mockUpdateQuestionDto, 
        [mockOptionDto], 
        [mockQuestionTypeMappingDto], 
        undefined, 
        undefined, 
        1
      );

      expect(mockEntityManager.findOne).toHaveBeenCalledTimes(1);
      expect(mockEntityManager.update).toHaveBeenCalledWith(
        Question,
        { pk_question_id: 1 },
        expect.objectContaining({
          fk_topic_course_mapping_id: mockQuestion.fk_topic_course_mapping_id,
          question_text: mockUpdateQuestionDto.questionText,
          is_active: mockUpdateQuestionDto.isActive,
          comments: mockUpdateQuestionDto.comments,
        })
      );
    });

    it('should handle empty options and mappings', async () => {
      mockEntityManager.findOne.mockResolvedValueOnce({
        ...mockQuestion,
        topicCourseMapping: mockQuestion.topicCourseMapping
      });
      mockEntityManager.update.mockResolvedValueOnce({ affected: 1 });
      mockEntityManager.delete
        .mockResolvedValueOnce({ affected: 0 })
        .mockResolvedValueOnce({ affected: 0 });

      await service.updateQuestion(1, mockUpdateQuestionDto, [], [], undefined, undefined, 1);

      expect(mockEntityManager.findOne).toHaveBeenCalledTimes(1);
      expect(mockEntityManager.create).toHaveBeenCalledTimes(0);
      expect(mockEntityManager.save).toHaveBeenCalledTimes(0);
      expect(mockEntityManager.update).toHaveBeenCalledTimes(1);
      expect(mockEntityManager.delete).toHaveBeenCalledTimes(2);
    });

    it('should throw NotFoundException if question not found', async () => {
      mockEntityManager.findOne.mockResolvedValueOnce(null);

      await expect(service.updateQuestion(1, mockUpdateQuestionDto, [], [], undefined, undefined, 1)).rejects.toThrow(NotFoundException);
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockEntityManager.findOne.mockResolvedValueOnce(mockQuestion);
      mockEntityManager.update.mockRejectedValueOnce(new Error('DB error'));

      await expect(service.updateQuestion(1, mockUpdateQuestionDto, [], [], undefined, undefined, 1)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('updateQuestionStatus', () => {
    it('should update question status successfully', async () => {
      mockQuestionRepository.findOne.mockResolvedValueOnce(mockQuestion);
      mockQuestionRepository.update.mockResolvedValueOnce({ affected: 1 });

      await service.updateQuestionStatus(1, { isActive: false, updatedBy: 2, comments: 'Status update' });

      expect(mockQuestionRepository.findOne).toHaveBeenCalledWith({
        where: { pk_question_id: 1 },
      });
      expect(mockQuestionRepository.update).toHaveBeenCalledWith(1, {
        is_active: false,
        updated_by: 2,
        updated_date: expect.any(Date),
        comments: 'Status update',
      });
    });

    it('should update status without updatedBy or comments', async () => {
      mockQuestionRepository.findOne.mockResolvedValueOnce(mockQuestion);
      mockQuestionRepository.update.mockResolvedValueOnce({ affected: 1 });

      await service.updateQuestionStatus(1, { isActive: false });

      expect(mockQuestionRepository.findOne).toHaveBeenCalledTimes(1);
      expect(mockQuestionRepository.update).toHaveBeenCalledWith(1, {
        is_active: false,
        updated_by: null, // The original value from mockQuestion
        updated_date: expect.any(Date),
        comments: mockQuestion.comments,
      });
    });

    it('should throw NotFoundException if question not found', async () => {
      mockQuestionRepository.findOne.mockResolvedValueOnce(null);

      await expect(service.updateQuestionStatus(1, { isActive: false })).rejects.toThrow(NotFoundException);
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockQuestionRepository.findOne.mockResolvedValueOnce(mockQuestion);
      mockQuestionRepository.update.mockRejectedValueOnce(new Error('DB error'));

      await expect(service.updateQuestionStatus(1, { isActive: false })).rejects.toThrow(InternalServerErrorException);
    });
  });
});