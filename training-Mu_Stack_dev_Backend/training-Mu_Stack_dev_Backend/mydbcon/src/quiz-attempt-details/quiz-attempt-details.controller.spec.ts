import { Test, TestingModule } from '@nestjs/testing';
import { QuizAttemptController } from './quiz-attempt-details.controller';
import { QuizAttemptService } from './quiz-attempt-details.service';
import { BadRequestException, NotFoundException, ForbiddenException, InternalServerErrorException } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';

describe('QuizAttemptController', () => {
  let controller: QuizAttemptController;
  let service: QuizAttemptService;

  const mockQuizAttemptService = {
    getFinalQuizQuestions: jest.fn(),
    submitFinalQuizAttempt: jest.fn(),
    getQuizAttempts: jest.fn(),
    getQuizAttemptDetails: jest.fn(),
  };

  const mockAuthGuard = {
    canActivate: jest.fn(() => true),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [QuizAttemptController],
      providers: [
        {
          provide: QuizAttemptService,
          useValue: mockQuizAttemptService,
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue(mockAuthGuard)
      .compile();

    controller = module.get<QuizAttemptController>(QuizAttemptController);
    service = module.get<QuizAttemptService>(QuizAttemptService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getFinalQuizQuestions', () => {
    const mockRequest = { user: { userID: '1' } };
    const courseID = 1;

    it('should return quiz questions successfully', async () => {
      const mockResult = {
        statusMessage: 'Success',
        questions: [
          {
            questionID: 1,
            questionText: 'What is 2+2?',
            options: [{ optionID: 1, optionText: '4' }],
          },
        ],
      };
      mockQuizAttemptService.getFinalQuizQuestions.mockResolvedValue(mockResult);

      const result = await controller.getFinalQuizQuestions(mockRequest, courseID);
      expect(result).toEqual(mockResult);
      expect(service.getFinalQuizQuestions).toHaveBeenCalledWith(1, 1);
      expect(mockAuthGuard.canActivate).toHaveBeenCalled();
    });

    it('should throw BadRequestException if courseID is missing', async () => {
      await expect(controller.getFinalQuizQuestions(mockRequest, undefined)).rejects.toThrowError(BadRequestException);
    });

    it('should throw BadRequestException if courseID is invalid', async () => {
      await expect(controller.getFinalQuizQuestions(mockRequest, NaN)).rejects.toThrowError(BadRequestException);
    });

    it('should throw NotFoundException if user does not exist', async () => {
      mockQuizAttemptService.getFinalQuizQuestions.mockRejectedValue(
        new NotFoundException({ statusMessage: 'User not found' })
      );
      await expect(controller.getFinalQuizQuestions(mockRequest, courseID)).rejects.toThrowError(
        expect.objectContaining({
          message: expect.objectContaining({
            statusMessage: 'User not found',
          }),
        })
      );
    });

    it('should throw ForbiddenException if user is not enrolled', async () => {
      mockQuizAttemptService.getFinalQuizQuestions.mockRejectedValue(
        new ForbiddenException({ statusMessage: 'User is not enrolled in this course' })
      );
      await expect(controller.getFinalQuizQuestions(mockRequest, courseID)).rejects.toThrowError(
        expect.objectContaining({
          message: expect.objectContaining({
            statusMessage: 'User is not enrolled in this course',
          }),
        })
      );
    });

    it('should return Expectation Failed if no questions found', async () => {
      const mockResult = { statusMessage: 'Expectation Failed' };
      mockQuizAttemptService.getFinalQuizQuestions.mockResolvedValue(mockResult);

      const result = await controller.getFinalQuizQuestions(mockRequest, courseID);
      expect(result).toEqual(mockResult);
    });
  });

  describe('submitFinalQuizAttempt', () => {
    const mockRequest = { user: { userID: '1' } };
    const mockData = {
      courseID: 1,
      attemptSnapshot: [{ questionID: 1, selectedOptionID: 1 }],
    };

    it('should submit quiz attempt successfully', async () => {
      const mockResult = {
        statusMessage: 'Final quiz submitted successfully',
        responseBody: {
          quizAttemptId: 1,
          marksObtained: 1,
          totalMarks: 1,
        },
      };
      mockQuizAttemptService.submitFinalQuizAttempt.mockResolvedValue(mockResult);

      const result = await controller.submitFinalQuizAttempt(mockRequest, mockData as any);
      expect(result).toEqual(mockResult);
      expect(service.submitFinalQuizAttempt).toHaveBeenCalledWith(1, mockData);
      expect(mockAuthGuard.canActivate).toHaveBeenCalled();
    });

    it('should throw BadRequestException if courseID is missing', async () => {
      const invalidData = { ...mockData, courseID: undefined };
      await expect(controller.submitFinalQuizAttempt(mockRequest, invalidData as any)).rejects.toThrowError(BadRequestException);
    });

    it('should throw BadRequestException if attemptSnapshot is not an array', async () => {
      const invalidData = { ...mockData, attemptSnapshot: { questionID: 1, selectedOptionID: 1 } };
      await expect(controller.submitFinalQuizAttempt(mockRequest, invalidData as any)).rejects.toThrowError(BadRequestException);
    });

    it('should throw BadRequestException if attemptSnapshot has invalid objects', async () => {
      const invalidData = {
        courseID: 1,
        attemptSnapshot: [{ questionID: 'invalid', selectedOptionID: 1 }],
      };
      await expect(controller.submitFinalQuizAttempt(mockRequest, invalidData as any)).rejects.toThrowError(BadRequestException);
    });

    it('should throw NotFoundException if user-course mapping does not exist', async () => {
      mockQuizAttemptService.submitFinalQuizAttempt.mockRejectedValue(
        new NotFoundException({ statusMessage: 'User is not mapped to this course.' })
      );
      await expect(controller.submitFinalQuizAttempt(mockRequest, mockData as any)).rejects.toThrowError(
        expect.objectContaining({
          message: expect.objectContaining({
            statusMessage: 'User is not mapped to this course.',
          }),
        })
      );
    });

    it('should throw InternalServerErrorException if notification service fails', async () => {
      mockQuizAttemptService.submitFinalQuizAttempt.mockRejectedValue(
        new InternalServerErrorException('Notification error')
      );
      await expect(controller.submitFinalQuizAttempt(mockRequest, mockData as any)).rejects.toThrowError(
        expect.objectContaining({
          message: 'Notification error',
        })
      );
    });
  });

  describe('getQuizAttempts', () => {
    const mockRequest = { user: { userID: '1' } };
    const courseID = 1;

    it('should return quiz attempts successfully', async () => {
      const mockResult = {
        statusMessage: 'Success',
        attemptHistory: [
          {
            quizAttemptID: 1,
            marksObtained: 1,
            totalMarks: 1,
            createdDate: '2025-05-03',
          },
        ],
      };
      mockQuizAttemptService.getQuizAttempts.mockResolvedValue(mockResult);

      const result = await controller.getQuizAttempts(mockRequest, courseID);
      expect(result).toEqual(mockResult);
      expect(service.getQuizAttempts).toHaveBeenCalledWith(1, 1);
      expect(mockAuthGuard.canActivate).toHaveBeenCalled();
    });

    it('should throw BadRequestException if courseID is missing', async () => {
      await expect(controller.getQuizAttempts(mockRequest, undefined)).rejects.toThrowError(BadRequestException);
    });

    it('should throw BadRequestException if courseID is invalid', async () => {
      await expect(controller.getQuizAttempts(mockRequest, NaN)).rejects.toThrowError(BadRequestException);
    });

    it('should throw NotFoundException if user-course mapping not found', async () => {
      mockQuizAttemptService.getQuizAttempts.mockRejectedValue(
        new NotFoundException({ statusMessage: 'User-course mapping not found' })
      );
      await expect(controller.getQuizAttempts(mockRequest, courseID)).rejects.toThrowError(
        expect.objectContaining({
          message: expect.objectContaining({
            statusMessage: 'User-course mapping not found',
          }),
        })
      );
    });

    it('should return empty attempt history if no quiz attempts found', async () => {
      const mockResult = {
        statusMessage: 'Success',
        attemptHistory: [],
      };
      mockQuizAttemptService.getQuizAttempts.mockResolvedValue(mockResult);

      const result = await controller.getQuizAttempts(mockRequest, courseID);
      expect(result).toEqual(mockResult);
    });
  });

  describe('getQuizAttemptDetails', () => {
    const mockRequest = { user: { userID: '1' } };
    const quizAttemptID = 1;
    const courseID = 1;

    it('should return quiz attempt details successfully', async () => {
      const mockResult = {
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
      };
      mockQuizAttemptService.getQuizAttemptDetails.mockResolvedValue(mockResult);

      const result = await controller.getQuizAttemptDetails(quizAttemptID, mockRequest, courseID);
      expect(result).toEqual(mockResult);
      expect(service.getQuizAttemptDetails).toHaveBeenCalledWith(1, 1, 1);
      expect(mockAuthGuard.canActivate).toHaveBeenCalled();
    });

    it('should throw BadRequestException if quizAttemptID is missing', async () => {
      await expect(controller.getQuizAttemptDetails(undefined, mockRequest, courseID)).rejects.toThrowError(BadRequestException);
    });

    it('should throw BadRequestException if courseID is missing', async () => {
      await expect(controller.getQuizAttemptDetails(quizAttemptID, mockRequest, undefined)).rejects.toThrowError(
        BadRequestException
      );
    });

    it('should throw BadRequestException if quizAttemptID is invalid', async () => {
      await expect(controller.getQuizAttemptDetails(NaN, mockRequest, courseID)).rejects.toThrowError(BadRequestException);
    });

    it('should throw BadRequestException if courseID is invalid', async () => {
      await expect(controller.getQuizAttemptDetails(quizAttemptID, mockRequest, NaN)).rejects.toThrowError(BadRequestException);
    });

    it('should throw NotFoundException if user-course mapping not found', async () => {
      mockQuizAttemptService.getQuizAttemptDetails.mockRejectedValue(
        new NotFoundException({ statusMessage: 'User-course mapping not found' })
      );
      await expect(controller.getQuizAttemptDetails(quizAttemptID, mockRequest, courseID)).rejects.toThrowError(
        expect.objectContaining({
          message: expect.objectContaining({
            statusMessage: 'User-course mapping not found',
          }),
        })
      );
    });

    it('should throw NotFoundException if quiz attempt not found', async () => {
      mockQuizAttemptService.getQuizAttemptDetails.mockRejectedValue(
        new NotFoundException({ statusMessage: `Quiz attempt with ID ${quizAttemptID} not found` })
      );
      await expect(controller.getQuizAttemptDetails(quizAttemptID, mockRequest, courseID)).rejects.toThrowError(
        expect.objectContaining({
          message: expect.objectContaining({
            statusMessage: `Quiz attempt with ID ${quizAttemptID} not found`,
          }),
        })
      );
    });

    it('should handle empty quiz snapshot', async () => {
      const mockResult = {
        statusMessage: 'Success',
        quizAttemptID: 1,
        quizSnapshot: [],
      };
      mockQuizAttemptService.getQuizAttemptDetails.mockResolvedValue(mockResult);

      const result = await controller.getQuizAttemptDetails(quizAttemptID, mockRequest, courseID);
      expect(result).toEqual(mockResult);
    });
  });
});