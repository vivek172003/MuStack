import { Test, TestingModule } from '@nestjs/testing';
import { QuizAttemptService } from './quiz-attempt-details.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QuizAttempt } from './entity/quiz-attempt-details.entity';
import { UserCourseMapping } from '../user-course-mapping/entity/employee-course.entity';
import { Question } from '../questions/entity/questions.entity';
import { UserDetails } from '../user-details/entity/employee.entity';
import { UserNotificationService } from '../user-notification-mapping/user-notification.service';
import { BadRequestException, NotFoundException, ForbiddenException, InternalServerErrorException } from '@nestjs/common';

describe('QuizAttemptService', () => {
  let service: QuizAttemptService;

  const mockQuizAttemptRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
  };

  const mockUserCourseMappingRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockQuestionRepository = {
    createQueryBuilder: jest.fn(),
    query: jest.fn(),
  };

  const mockUserRepository = {
    createQueryBuilder: jest.fn(),
  };

  const mockUserNotificationService = {
    createQuizResultNotification: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuizAttemptService,
        {
          provide: getRepositoryToken(QuizAttempt),
          useValue: mockQuizAttemptRepository,
        },
        {
          provide: getRepositoryToken(UserCourseMapping),
          useValue: mockUserCourseMappingRepository,
        },
        {
          provide: getRepositoryToken(Question),
          useValue: mockQuestionRepository,
        },
        {
          provide: getRepositoryToken(UserDetails),
          useValue: mockUserRepository,
        },
        {
          provide: UserNotificationService,
          useValue: mockUserNotificationService,
        },
      ],
    }).compile();

    service = module.get<QuizAttemptService>(QuizAttemptService);
  });

  describe('getFinalQuizQuestions', () => {
    const userId = 1;
    const courseId = 1;

    it('should return quiz questions successfully', async () => {
      mockUserRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ pk_user_id: 1 }),
      });

      mockUserCourseMappingRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ fk_user_id: 1, fk_course_id: 1 }),
      });

      mockQuestionRepository.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([
          {
            question_id: 1,
            question_text: 'What is 2+2?',
            option_id: 1,
            option_text: '4',
          },
        ]),
      });

      const result = await service.getFinalQuizQuestions(userId, courseId);
      expect(result).toEqual({
        statusMessage: 'Success',
        questions: [
          {
            questionID: 1,
            questionText: 'What is 2+2?',
            options: [{ optionID: 1, optionText: '4' }],
          },
        ],
      });
    });

    it('should throw NotFoundException if user does not exist', async () => {
      mockUserRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      });

      await expect(service.getFinalQuizQuestions(userId, courseId)).rejects.toThrowError(
        expect.objectContaining({
          message: expect.objectContaining({
            statusMessage: 'User not found',
          }),
        })
      );
    });

    it('should throw ForbiddenException if user is not enrolled', async () => {
      mockUserRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ pk_user_id: 1 }),
      });

      mockUserCourseMappingRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      });

      await expect(service.getFinalQuizQuestions(userId, courseId)).rejects.toThrowError(
        expect.objectContaining({
          message: expect.objectContaining({
            statusMessage: 'User is not enrolled in this course',
          }),
        })
      );
    });

    it('should return Expectation Failed if no questions found', async () => {
      mockUserRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ pk_user_id: 1 }),
      });

      mockUserCourseMappingRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ fk_user_id: 1, fk_course_id: 1 }),
      });

      mockQuestionRepository.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([]),
      });

      const result = await service.getFinalQuizQuestions(userId, courseId);
      expect(result).toEqual({ statusMessage: 'Expectation Failed' });
    });
  });

  describe('submitFinalQuizAttempt', () => {
    const userID = 1;
    const data = {
      courseID: 1,
      attemptSnapshot: [{ questionID: 1, selectedOptionID: 1 }],
    };

    it('should submit quiz attempt successfully', async () => {
      mockUserCourseMappingRepository.findOne.mockResolvedValue({
        pk_user_course_map_id: 1,
        fk_user_id: 1,
        fk_course_id: 1,
        course: { course_title: 'Test Course' },
      });

      mockQuestionRepository.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([
          {
            questionID: 1,
            questionText: 'What is 2+2?',
            correctOptionID: 1,
            correctOptionContent: '4',
            selectedOptionID: 1,
            selectedOptionContent: '4',
            selectedOptionExplanation: 'Correct',
          },
        ]),
      });

      mockQuestionRepository.query.mockResolvedValue([
        {
          questionID: 1,
          optionId: 1,
          optionContent: '4',
        },
      ]);

      mockQuizAttemptRepository.create.mockReturnValue({
        fk_user_course_map_id: 1,
        attempt_snapshot: JSON.stringify([
          {
            questionID: 1,
            questionText: 'What is 2+2?',
            options: [{ optionId: 1, optionContent: '4' }],
            selectedOptionID: 1,
            selectedOptionExplanation: 'Correct',
            correctOptionID: 1,
          },
        ]),
        marks_obtained: 1,
        total_marks: 1,
        created_by: 1,
        created_date: new Date(),
      });

      mockQuizAttemptRepository.save.mockResolvedValue({
        pk_quiz_attempt_id: 1,
        marks_obtained: 1,
        total_marks: 1,
      });

      mockUserNotificationService.createQuizResultNotification.mockResolvedValue(undefined);

      const result = await service.submitFinalQuizAttempt(userID, data);
      expect(result).toEqual({
        statusMessage: 'Final quiz submitted successfully',
        responseBody: {
          quizAttemptId: 1,
          marksObtained: 1,
          totalMarks: 1,
        },
      });
    });

    it('should throw BadRequestException if userID is missing', async () => {
      await expect(service.submitFinalQuizAttempt(undefined, data)).rejects.toThrowError(
        expect.objectContaining({
          message: expect.objectContaining({
            statusMessage: 'Bad Request',
          }),
        })
      );
    });

    it('should throw BadRequestException if courseID is missing', async () => {
      await expect(service.submitFinalQuizAttempt(userID, { ...data, courseID: undefined })).rejects.toThrowError(
        expect.objectContaining({
          message: expect.objectContaining({
            statusMessage: 'Bad Request',
          }),
        })
      );
    });

    it('should throw NotFoundException if user-course mapping does not exist', async () => {
      mockUserCourseMappingRepository.findOne.mockResolvedValue(null);
      await expect(service.submitFinalQuizAttempt(userID, data)).rejects.toThrowError(
        expect.objectContaining({
          message: expect.objectContaining({
            statusMessage: 'User is not mapped to this course.',
          }),
        })
      );
    });

    it('should handle notification service error', async () => {
      mockUserCourseMappingRepository.findOne.mockResolvedValue({
        pk_user_course_map_id: 1,
        fk_user_id: 1,
        fk_course_id: 1,
        course: { course_title: 'Test Course' },
      });

      mockQuestionRepository.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([
          {
            questionID: 1,
            questionText: 'What is 2+2?',
            correctOptionID: 1,
            correctOptionContent: '4',
            selectedOptionID: 1,
            selectedOptionContent: '4',
            selectedOptionExplanation: 'Correct',
          },
        ]),
      });

      mockQuestionRepository.query.mockResolvedValue([
        {
          questionID: 1,
          optionId: 1,
          optionContent: '4',
        },
      ]);

      mockQuizAttemptRepository.create.mockReturnValue({
        fk_user_course_map_id: 1,
        attempt_snapshot: JSON.stringify([
          {
            questionID: 1,
            questionText: 'What is 2+2?',
            options: [{ optionId: 1, optionContent: '4' }],
            selectedOptionID: 1,
            selectedOptionExplanation: 'Correct',
            correctOptionID: 1,
          },
        ]),
        marks_obtained: 1,
        total_marks: 1,
        created_by: 1,
        created_date: new Date(),
      });

      mockQuizAttemptRepository.save.mockResolvedValue({
        pk_quiz_attempt_id: 1,
        marks_obtained: 1,
        total_marks: 1,
      });

      mockUserNotificationService.createQuizResultNotification.mockRejectedValue(new Error('Notification error'));

      await expect(service.submitFinalQuizAttempt(userID, data)).rejects.toThrowError(
        expect.objectContaining({
          message: 'Notification error',
        })
      );
    });

    it('should handle course name as Unknown Course if course is undefined', async () => {
      mockUserCourseMappingRepository.findOne.mockResolvedValue({
        pk_user_course_map_id: 1,
        fk_user_id: 1,
        fk_course_id: 1,
        course: undefined,
      });

      mockQuestionRepository.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([
          {
            questionID: 1,
            questionText: 'What is 2+2?',
            correctOptionID: 1,
            correctOptionContent: '4',
            selectedOptionID: 1,
            selectedOptionContent: '4',
            selectedOptionExplanation: 'Correct',
          },
        ]),
      });

      mockQuestionRepository.query.mockResolvedValue([
        {
          questionID: 1,
          optionId: 1,
          optionContent: '4',
        },
      ]);

      mockQuizAttemptRepository.create.mockReturnValue({
        fk_user_course_map_id: 1,
        attempt_snapshot: JSON.stringify([
          {
            questionID: 1,
            questionText: 'What is 2+2?',
            options: [{ optionId: 1, optionContent: '4' }],
            selectedOptionID: 1,
            selectedOptionExplanation: 'Correct',
            correctOptionID: 1 
          },
        ]),
        marks_obtained: 1,
        total_marks: 1,
        created_by: 1,
        created_date: new Date(),
      });

      mockQuizAttemptRepository.save.mockResolvedValue({
        pk_quiz_attempt_id: 1,
        marks_obtained: 1,
        total_marks: 1,
      });

      mockUserNotificationService.createQuizResultNotification.mockResolvedValue(undefined);

      const result = await service.submitFinalQuizAttempt(userID, data);
      expect(mockUserNotificationService.createQuizResultNotification).toHaveBeenCalledWith(userID, 1, 1, 'Unknown Course');
      expect(result).toEqual({
        statusMessage: 'Final quiz submitted successfully',
        responseBody: {
          quizAttemptId: 1,
          marksObtained: 1,
          totalMarks: 1,
        },
      });
    });

    it('should handle empty questions array', async () => {
      mockUserCourseMappingRepository.findOne.mockResolvedValue({
        pk_user_course_map_id: 1,
        fk_user_id: 1,
        fk_course_id: 1,
        course: { course_title: 'Test Course' },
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

      mockQuizAttemptRepository.create.mockReturnValue({
        fk_user_course_map_id: 1,
        attempt_snapshot: JSON.stringify([]),
        marks_obtained: 0,
        total_marks: 0,
        created_by: 1,
        created_date: new Date(),
      });

      mockQuizAttemptRepository.save.mockResolvedValue({
        pk_quiz_attempt_id: 1,
        marks_obtained: 0,
        total_marks: 0,
      });

      mockUserNotificationService.createQuizResultNotification.mockResolvedValue(undefined);

      const result = await service.submitFinalQuizAttempt(userID, data);
      expect(result).toEqual({
        statusMessage: 'Final quiz submitted successfully',
        responseBody: {
          quizAttemptId: 1,
          marksObtained: 0,
          totalMarks: 0,
        },
      });
    });
  });

  describe('getQuizAttempts', () => {
    const userID = 1;
    const courseID = 1;

    it('should return quiz attempts successfully', async () => {
      mockUserCourseMappingRepository.find.mockResolvedValue([
        { pk_user_course_map_id: 1, fk_user_id: 1, fk_course_id: 1 },
      ]);

      mockQuizAttemptRepository.find.mockResolvedValue([
        {
          pk_quiz_attempt_id: 1,
          marks_obtained: 1,
          total_marks: 1,
          created_date: new Date('2025-05-03'),
        },
      ]);

      const result = await service.getQuizAttempts(userID, courseID);
      expect(result).toEqual({
        statusMessage: 'Success',
        attemptHistory: [
          {
            quizAttemptID: 1,
            marksObtained: 1,
            totalMarks: 1,
            createdDate: '5/3/2025',
          },
        ],
      });
    });

    it('should throw NotFoundException if user-course mapping not found', async () => {
      mockUserCourseMappingRepository.find.mockResolvedValue([]);
      await expect(service.getQuizAttempts(userID, courseID)).rejects.toThrowError(
        expect.objectContaining({
          message: expect.objectContaining({
            statusMessage: 'User-course mapping not found',
          }),
        })
      );
    });

    it('should return empty attempt history if no quiz attempts found', async () => {
      mockUserCourseMappingRepository.find.mockResolvedValue([
        { pk_user_course_map_id: 1, fk_user_id: 1, fk_course_id: 1 },
      ]);

      mockQuizAttemptRepository.find.mockResolvedValue([]);

      const result = await service.getQuizAttempts(userID, courseID);
      expect(result).toEqual({
        statusMessage: 'Success',
        attemptHistory: [],
      });
    });
  });

  describe('getQuizAttemptDetails', () => {
    const userID = 1;
    const courseID = 1;
    const quizAttemptID = 1;

    it('should return quiz attempt details successfully', async () => {
      mockUserCourseMappingRepository.find.mockResolvedValue([
        { pk_user_course_map_id: 1, fk_user_id: 1, fk_course_id: 1 },
      ]);

      mockQuizAttemptRepository.findOne.mockResolvedValue({
        pk_quiz_attempt_id: 1,
        attempt_snapshot: JSON.stringify([
          {
            questionText: 'What is 2+2?',
            options: [{ optionId: 1, optionContent: '4' }],
            selectedOptionID: 1,
            selectedOptionExplanation: 'Correct',
            correctOptionID: 1,
          },
        ]),
      });

      const result = await service.getQuizAttemptDetails(quizAttemptID, userID, courseID);
      expect(result).toEqual({
        statusMessage: 'Success',
        quizAttemptID: 1,
        quizSnapshot: [
          {
            questionText: 'What is 2+2?',
            options: [{ optionContent: '4' }],
            selectedOption: '4',
            selectedOptionExplanation: 'Correct',
            correctOption: '4',
          },
        ],
      });
    });

    it('should throw NotFoundException if user-course mapping not found', async () => {
      mockUserCourseMappingRepository.find.mockResolvedValue([]);
      await expect(service.getQuizAttemptDetails(quizAttemptID, userID, courseID)).rejects.toThrowError(
        expect.objectContaining({
          message: expect.objectContaining({
            statusMessage: 'User-course mapping not found',
          }),
        })
      );
    });

    it('should throw NotFoundException if quiz attempt not found', async () => {
      mockUserCourseMappingRepository.find.mockResolvedValue([
        { pk_user_course_map_id: 1, fk_user_id: 1, fk_course_id: 1 },
      ]);

      mockQuizAttemptRepository.findOne.mockResolvedValue(null);
      await expect(service.getQuizAttemptDetails(quizAttemptID, userID, courseID)).rejects.toThrowError(
        expect.objectContaining({
          message: expect.objectContaining({
            statusMessage: `Quiz attempt with ID ${quizAttemptID} not found`,
          }),
        })
      );
    });

    it('should handle empty attempt snapshot', async () => {
      mockUserCourseMappingRepository.find.mockResolvedValue([
        { pk_user_course_map_id: 1, fk_user_id: 1, fk_course_id: 1 },
      ]);

      mockQuizAttemptRepository.findOne.mockResolvedValue({
        pk_quiz_attempt_id: 1,
        attempt_snapshot: '',
      });

      const result = await service.getQuizAttemptDetails(quizAttemptID, userID, courseID);
      expect(result).toEqual({
        statusMessage: 'Success',
        quizAttemptID: 1,
        quizSnapshot: [],
      });
    });

    it('should handle malformed attempt snapshot JSON', async () => {
      mockUserCourseMappingRepository.find.mockResolvedValue([
        { pk_user_course_map_id: 1, fk_user_id: 1, fk_course_id: 1 },
      ]);

      mockQuizAttemptRepository.findOne.mockResolvedValue({
        pk_quiz_attempt_id: 1,
        attempt_snapshot: 'invalid_json',
      });

      await expect(service.getQuizAttemptDetails(quizAttemptID, userID, courseID)).rejects.toThrowError(SyntaxError);
    });
  });
});