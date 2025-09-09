import { Test, TestingModule } from '@nestjs/testing';
import { KnowledgeTestService } from './attempt.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Question } from 'src/questions/entity/questions.entity';
import { KnowledgeTestAttemptDetails } from './entity/attempt.entity';
import { UserTopicMapping } from 'src/user-topic-mapping/entity/employee-topic-map.entity';
import { CoursesLookup } from 'src/courses-lookup/entity/courses.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { UserCourseMapping } from 'src/user-course-mapping/entity/employee-course.entity';
import { TopicCourseMapping } from 'src/topic_course_mapping/entity/topic_course_mapping.entity';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';

describe('KnowledgeTestService', () => {
  let service: KnowledgeTestService;

  const mockQuestionRepository = {
    createQueryBuilder: jest.fn(),
    count: jest.fn(),
    query: jest.fn(), // Added query method
  };

  const mockAttemptRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockUserTopicMappingRepository = {
    findOne: jest.fn(),
  };

  const mockCourseRepository = {
    findOne: jest.fn(),
  };

  const mockUserRepository = {
    createQueryBuilder: jest.fn(),
    findOne: jest.fn(),
  };

  const mockUserCourseMappingRepository = {
    findOne: jest.fn(),
  };

  const mockTopicCourseMappingRepository = {
    findOne: jest.fn(),
    query: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        KnowledgeTestService,
        {
          provide: getRepositoryToken(Question),
          useValue: mockQuestionRepository,
        },
        {
          provide: getRepositoryToken(KnowledgeTestAttemptDetails),
          useValue: mockAttemptRepository,
        },
        {
          provide: getRepositoryToken(UserTopicMapping),
          useValue: mockUserTopicMappingRepository,
        },
        {
          provide: getRepositoryToken(CoursesLookup),
          useValue: mockCourseRepository,
        },
        {
          provide: getRepositoryToken(UserDetails),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(UserCourseMapping),
          useValue: mockUserCourseMappingRepository,
        },
        {
          provide: getRepositoryToken(TopicCourseMapping),
          useValue: mockTopicCourseMappingRepository,
        },
      ],
    }).compile();

    service = module.get<KnowledgeTestService>(KnowledgeTestService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getKnowledgeTestQuestions', () => {
    it('should return questions successfully', async () => {
      const userID = 1;
      const courseID = 1;
      const topicID = 1;

      // Mock user existence
      mockUserRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ pk_user_id: userID }),
      });

      // Mock course enrollment
      mockTopicCourseMappingRepository.query.mockResolvedValue([{ fk_user_id: userID, fk_course_id: courseID }]);

      // Mock topic-course mapping
      mockTopicCourseMappingRepository.findOne.mockResolvedValue({
        fk_topic_id: topicID,
        fk_course_id: courseID,
      });

      // Mock questions
      const rawResults = [
        {
          questionid: 1,
          questiontext: 'Test question 1',
          optionid: 1,
          optiontext: 'Option 1',
        },
        {
          questionid: 1,
          questiontext: 'Test question 1',
          optionid: 2,
          optiontext: 'Option 2',
        },
        {
          questionid: 2,
          questiontext: 'Test question 2',
          optionid: 3,
          optiontext: 'Option 3',
        },
      ];

      mockQuestionRepository.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue(rawResults),
      });

      const result = await service.getKnowledgeTestQuestions(courseID, topicID, userID);

      expect(mockUserRepository.createQueryBuilder).toHaveBeenCalled();
      expect(mockTopicCourseMappingRepository.query).toHaveBeenCalledWith(
        expect.any(String),
        [userID, courseID]
      );
      expect(mockTopicCourseMappingRepository.findOne).toHaveBeenCalledWith({
        where: { fk_topic_id: topicID, fk_course_id: courseID },
      });
      expect(mockQuestionRepository.createQueryBuilder).toHaveBeenCalled();
      expect(result).toEqual({
        statusMessage: 'Success',
        questions: [
          {
            questionID: 1,
            questionText: 'Test question 1',
            options: [
              { optionID: 1, optionText: 'Option 1' },
              { optionID: 2, optionText: 'Option 2' },
            ],
          },
          {
            questionID: 2,
            questionText: 'Test question 2',
            options: [{ optionID: 3, optionText: 'Option 3' }],
          },
        ],
      });
    });

    it('should throw NotFoundException if user does not exist', async () => {
      mockUserRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      });

      await expect(service.getKnowledgeTestQuestions(1, 1, 1)).rejects.toThrow(NotFoundException);
      await expect(service.getKnowledgeTestQuestions(1, 1, 1)).rejects.toThrow('User not found');
    });

    it('should throw ForbiddenException if user is not enrolled in course', async () => {
      mockUserRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ pk_user_id: 1 }),
      });

      mockTopicCourseMappingRepository.query.mockResolvedValue([]);

      await expect(service.getKnowledgeTestQuestions(1, 1, 1)).rejects.toThrow(ForbiddenException);
      await expect(service.getKnowledgeTestQuestions(1, 1, 1)).rejects.toThrow('User not enrolled in course');
    });

    it('should throw NotFoundException if topic-course mapping not found', async () => {
      mockUserRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ pk_user_id: 1 }),
      });

      mockTopicCourseMappingRepository.query.mockResolvedValue([{ fk_user_id: 1, fk_course_id: 1 }]);
      mockTopicCourseMappingRepository.findOne.mockResolvedValue(null);

      await expect(service.getKnowledgeTestQuestions(1, 1, 1)).rejects.toThrow(NotFoundException);
      await expect(service.getKnowledgeTestQuestions(1, 1, 1)).rejects.toThrow('Topic-course mapping not found');
    });

    it('should return Expectation Failed if no questions found', async () => {
      mockUserRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ pk_user_id: 1 }),
      });

      mockTopicCourseMappingRepository.query.mockResolvedValue([{ fk_user_id: 1, fk_course_id: 1 }]);
      mockTopicCourseMappingRepository.findOne.mockResolvedValue({
        fk_topic_id: 1,
        fk_course_id: 1,
      });

      mockQuestionRepository.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([]),
      });

      const result = await service.getKnowledgeTestQuestions(1, 1, 1);

      expect(result).toEqual({
        statusMessage: 'Expectation Failed',
      });
    });
  });

  describe('submitKnowledgeTest', () => {
    const validRequestBody = {
      courseID: 1,
      topicID: 1,
      createdBy: 1,
      attemptSnapshot: [
        { questionID: 1, selectedOptionID: 1 },
        { questionID: 2, selectedOptionID: 2 },
      ],
    };

    it('should submit test successfully', async () => {
      const userID = '1';

      // Mock user existence
      mockUserRepository.findOne.mockResolvedValue({ pk_user_id: 1 });

      // Mock user-course mapping
      mockUserCourseMappingRepository.findOne.mockResolvedValue({
        fk_user_id: 1,
        fk_course_id: 1,
      });

      // Mock user-topic mapping
      mockUserTopicMappingRepository.findOne.mockResolvedValue({
        pk_user_topic_map_id: 1,
        fk_user_id: 1,
        fk_topic_id: 1,
      });

      // Mock topic-course mapping
      mockTopicCourseMappingRepository.findOne.mockResolvedValue({
        pk_topic_course_mapping_id: 1,
        fk_course_id: 1,
        fk_topic_id: 1,
      });

      // Mock questions and options
      const questions = [
        {
          questionID: 1,
          questionText: 'Test question 1',
          correctOptionID: 1,
          correctOptionContent: 'Option 1',
          selectedOptionID: 1,
          selectedOptionContent: 'Option 1',
          selectedOptionExplanation: 'Correct answer',
        },
        {
          questionID: 2,
          questionText: 'Test question 2',
          correctOptionID: 3,
          correctOptionContent: 'Option 3',
          selectedOptionID: 2,
          selectedOptionContent: 'Option 2',
          selectedOptionExplanation: 'Incorrect answer',
        },
      ];

      mockQuestionRepository.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue(questions),
      });

      // Mock all options
      mockQuestionRepository.query.mockResolvedValue([
        { questionID: 1, optionId: 1, optionContent: 'Option 1' },
        { questionID: 1, optionId: 2, optionContent: 'Option 2' },
        { questionID: 2, optionId: 2, optionContent: 'Option 2' },
        { questionID: 2, optionId: 3, optionContent: 'Option 3' },
      ]);

      // Mock total marks
      mockQuestionRepository.count.mockResolvedValue(2);

      // Mock attempt save
      const savedAttempt = {
        pk_knowledge_test_attempt_id: 1,
        fk_user_topic_map_id: 1,
        attempt_snapshot: JSON.stringify([
          {
            questionID: 1,
            questionText: 'Test question 1',
            options: [
              { optionID: 1, optionText: 'Option 1' },
              { optionID: 2, optionText: 'Option 2' },
            ],
            selectedOptionID: 1,
            selectedOptionText: 'Option 1',
            selectedOptionExplanation: 'Correct answer',
            correctOptionID: 1,
            correctOptionText: 'Option 1',
            correctOptionExplanation: undefined,
          },
          {
            questionID: 2,
            questionText: 'Test question 2',
            options: [
              { optionID: 2, optionText: 'Option 2' },
              { optionID: 3, optionText: 'Option 3' },
            ],
            selectedOptionID: 2,
            selectedOptionText: 'Option 2',
            selectedOptionExplanation: 'Incorrect answer',
            correctOptionID: 3,
            correctOptionText: 'Option 3',
            correctOptionExplanation: undefined,
          },
        ]),
        marks_obtained: 1,
        total_marks: 2,
        created_by: 1,
        created_date: new Date(),
      };

      mockAttemptRepository.create.mockReturnValue(savedAttempt);
      mockAttemptRepository.save.mockResolvedValue(savedAttempt);

      const result = await service.submitKnowledgeTest(userID, validRequestBody);

      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { pk_user_id: validRequestBody.createdBy },
      });
      expect(mockUserCourseMappingRepository.findOne).toHaveBeenCalledWith({
        where: { fk_user_id: 1, fk_course_id: validRequestBody.courseID },
      });
      expect(mockUserTopicMappingRepository.findOne).toHaveBeenCalledWith({
        where: { fk_user_id: 1, fk_topic_id: validRequestBody.topicID },
      });
      expect(mockQuestionRepository.createQueryBuilder).toHaveBeenCalled();
      expect(mockQuestionRepository.query).toHaveBeenCalled();
      expect(mockAttemptRepository.create).toHaveBeenCalled();
      expect(mockAttemptRepository.save).toHaveBeenCalledWith(savedAttempt);
      expect(result).toEqual({
        statusMessage: 'Success',
        testAttemptId: 1,
        attemptSnapshot: [
          {
            questionID: 1,
            questionText: 'Test question 1',
            isCorrect: true,
            selectedOptionExplanation: 'Correct answer',
            correctOptionID: 1,
            correctOptionText: 'Option 1',
          },
          {
            questionID: 2,
            questionText: 'Test question 2',
            isCorrect: false,
            selectedOptionExplanation: 'Incorrect answer',
            correctOptionID: 3,
            correctOptionText: 'Option 3',
          },
        ],
        marksObtained: 1,
        totalMarks: 2,
      });
    });

    it('should throw BadRequestException for invalid request parameters', async () => {
      const invalidBodies = [
        { ...validRequestBody, courseID: undefined },
        { ...validRequestBody, topicID: undefined },
        { ...validRequestBody, attemptSnapshot: undefined }
        // { ...validRequestBody, courseID: -1 },
        // { ...validRequestBody, topicID: -1 }
      ];

      for (const body of invalidBodies) {
        await expect(service.submitKnowledgeTest('1', body as any)).rejects.toThrow(BadRequestException);
        await expect(service.submitKnowledgeTest('1', body as any)).rejects.toThrow('Invalid request parameters');
      }

      // Test invalid userID
      await expect(service.submitKnowledgeTest('', validRequestBody)).rejects.toThrow(BadRequestException);
      await expect(service.submitKnowledgeTest('', validRequestBody)).rejects.toThrow('Invalid request parameters');
    });

    it('should throw BadRequestException for invalid attemptSnapshot structure', async () => {
      const invalidSnapshots = [
        { courseID: 1, topicID: 1, attemptSnapshot: [null] }, // Non-object entry
        { courseID: 1, topicID: 1, attemptSnapshot: [{ selectedOptionID: 1 }] }, // Missing questionID
        { courseID: 1, topicID: 1, attemptSnapshot: [{ questionID: 1 }] }, // Missing selectedOptionID
        { courseID: 1, topicID: 1, attemptSnapshot: [{ questionID: '1', selectedOptionID: 1 }] }, // Non-numeric questionID
        { courseID: 1, topicID: 1, attemptSnapshot: [{ questionID: 1.5, selectedOptionID: 1 }] }, // Non-integer questionID
        { courseID: 1, topicID: 1, attemptSnapshot: [{ questionID: -1, selectedOptionID: 1 }] }, // Negative questionID
        { courseID: 1, topicID: 1, attemptSnapshot: [{ questionID: 1, selectedOptionID: '1' }] }, // Non-numeric selectedOptionID
        { courseID: 1, topicID: 1, attemptSnapshot: [{ questionID: 1, selectedOptionID: 1.5 }] }, // Non-integer selectedOptionID
        { courseID: 1, topicID: 1, attemptSnapshot: [{ questionID: 1, selectedOptionID: -1 }] }, // Negative selectedOptionID
      ];
    
      for (const body of invalidSnapshots) {
        await expect(service.submitKnowledgeTest('1', body as any)).rejects.toThrow(BadRequestException);
        await expect(service.submitKnowledgeTest('1', body as any)).rejects.toThrow('Invalid attempt snapshot');
      }
    });


    it('should throw NotFoundException if user does not exist', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      await expect(service.submitKnowledgeTest('1', validRequestBody)).rejects.toThrow(NotFoundException);
      await expect(service.submitKnowledgeTest('1', validRequestBody)).rejects.toThrow('User not found');
    });

    it('should throw NotFoundException if user is not mapped to course', async () => {
      mockUserRepository.findOne.mockResolvedValue({ pk_user_id: 1 });
      mockUserCourseMappingRepository.findOne.mockResolvedValue(null);

      await expect(service.submitKnowledgeTest('1', validRequestBody)).rejects.toThrow(NotFoundException);
      await expect(service.submitKnowledgeTest('1', validRequestBody)).rejects.toThrow('User is not mapped to this course');
    });

    it('should throw NotFoundException if user is not mapped to topic', async () => {
      mockUserRepository.findOne.mockResolvedValue({ pk_user_id: 1 });
      mockUserCourseMappingRepository.findOne.mockResolvedValue({
        fk_user_id: 1,
        fk_course_id: 1,
      });
      mockUserTopicMappingRepository.findOne.mockResolvedValue(null);

      await expect(service.submitKnowledgeTest('1', validRequestBody)).rejects.toThrow(NotFoundException);
      await expect(service.submitKnowledgeTest('1', validRequestBody)).rejects.toThrow('User is not mapped to this topic');
    });

    it('should handle edge cases with large numbers', async () => {
      const largeNumberBody = {
        courseID: Number.MAX_SAFE_INTEGER,
        topicID: Number.MAX_SAFE_INTEGER,
        createdBy: Number.MAX_SAFE_INTEGER,
        attemptSnapshot: [
          { questionID: Number.MAX_SAFE_INTEGER, selectedOptionID: Number.MAX_SAFE_INTEGER },
        ],
      };

      mockUserRepository.findOne.mockResolvedValue({ pk_user_id: Number.MAX_SAFE_INTEGER });
      mockUserCourseMappingRepository.findOne.mockResolvedValue({
        fk_user_id: 1,
        fk_course_id: Number.MAX_SAFE_INTEGER,
      });
      mockUserTopicMappingRepository.findOne.mockResolvedValue({
        pk_user_topic_map_id: 1,
        fk_user_id: 1,
        fk_topic_id: Number.MAX_SAFE_INTEGER,
      });
      mockTopicCourseMappingRepository.findOne.mockResolvedValue({
        pk_topic_course_mapping_id: 1,
        fk_course_id: Number.MAX_SAFE_INTEGER,
        fk_topic_id: Number.MAX_SAFE_INTEGER,
      });

      mockQuestionRepository.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([]),
      });

      mockQuestionRepository.query.mockResolvedValue([]);
      mockQuestionRepository.count.mockResolvedValue(0);

      const savedAttempt = {
        pk_knowledge_test_attempt_id: 1,
        fk_user_topic_map_id: 1,
        attempt_snapshot: JSON.stringify([]),
        marks_obtained: 0,
        total_marks: 0,
        created_by: 1,
        created_date: new Date(),
      };

      mockAttemptRepository.create.mockReturnValue(savedAttempt);
      mockAttemptRepository.save.mockResolvedValue(savedAttempt);

      const result = await service.submitKnowledgeTest('1', largeNumberBody);

      expect(result).toEqual({
        statusMessage: 'Success',
        testAttemptId: 1,
        attemptSnapshot: [],
        marksObtained: 0,
        totalMarks: 0,
      });
    });

    it('should handle partial answers correctly', async () => {
      const partialRequestBody = {
        ...validRequestBody,
        attemptSnapshot: [
          { questionID: 1, selectedOptionID: 1 },
          // Missing answer for questionID: 2
        ],
      };

      mockUserRepository.findOne.mockResolvedValue({ pk_user_id: 1 });
      mockUserCourseMappingRepository.findOne.mockResolvedValue({
        fk_user_id: 1,
        fk_course_id: 1,
      });
      mockUserTopicMappingRepository.findOne.mockResolvedValue({
        pk_user_topic_map_id: 1,
        fk_user_id: 1,
        fk_topic_id: 1,
      });
      mockTopicCourseMappingRepository.findOne.mockResolvedValue({
        pk_topic_course_mapping_id: 1,
        fk_course_id: 1,
        fk_topic_id: 1,
      });

      const questions = [
        {
          questionID: 1,
          questionText: 'Test question 1',
          correctOptionID: 1,
          correctOptionContent: 'Option 1',
          selectedOptionID: 1,
          selectedOptionContent: 'Option 1',
          selectedOptionExplanation: 'Correct answer',
        },
      ];

      mockQuestionRepository.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue(questions),
      });

      mockQuestionRepository.query.mockResolvedValue([
        { questionID: 1, optionId: 1, optionContent: 'Option 1' },
        { questionID: 1, optionId: 2, optionContent: 'Option 2' },
      ]);

      mockQuestionRepository.count.mockResolvedValue(2);

      const savedAttempt = {
        pk_knowledge_test_attempt_id: 1,
        fk_user_topic_map_id: 1,
        attempt_snapshot: JSON.stringify([
          {
            questionID: 1,
            questionText: 'Test question 1',
            options: [
              { optionID: 1, optionText: 'Option 1' },
              { optionID: 2, optionText: 'Option 2' },
            ],
            selectedOptionID: 1,
            selectedOptionText: 'Option 1',
            selectedOptionExplanation: 'Correct answer',
            correctOptionID: 1,
            correctOptionText: 'Option 1',
            correctOptionExplanation: undefined,
          },
        ]),
        marks_obtained: 1,
        total_marks: 2,
        created_by: 1,
        created_date: new Date(),
      };

      mockAttemptRepository.create.mockReturnValue(savedAttempt);
      mockAttemptRepository.save.mockResolvedValue(savedAttempt);

      const result = await service.submitKnowledgeTest('1', partialRequestBody);

      expect(result).toEqual({
        statusMessage: 'Success',
        testAttemptId: 1,
        attemptSnapshot: [
          {
            questionID: 1,
            questionText: 'Test question 1',
            isCorrect: true,
            selectedOptionExplanation: 'Correct answer',
            correctOptionID: 1,
            correctOptionText: 'Option 1',
          },
        ],
        marksObtained: 1,
        totalMarks: 2,
      });
    });
  });
});