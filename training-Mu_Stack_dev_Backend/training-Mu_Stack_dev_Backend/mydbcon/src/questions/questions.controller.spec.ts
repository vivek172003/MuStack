import { Test, TestingModule } from '@nestjs/testing';
import { QuestionsController } from './questions.controller';
import { QuestionsService } from './questions.service';
import { BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { CreateOptionDto } from '../question-options/dto/create-options.dto';
import { CreateQuestionTypeMappingDto } from '../question-type-mapping/dto/create-question-type-mapping.dto';
import { UpdateQuestionDto } from './dto/update-questions.dto';
import { AuthGuard } from '../auth/auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';

describe('QuestionsController', () => {
  let controller: QuestionsController;
  let service: QuestionsService;

  const mockQuestion = {
    questionID: 1,
    questionText: 'What is 2+2?',
    isActive: true,
    createdBy: 1,
    createdDate: new Date(),
    comments: 'Test question',
    topicCourseMapping: {
      topicCourseMappingID: 1,
      courseID: 1,
      topicID: 1,
      courseName: 'Math 101',
      topicName: 'Arithmetic',
    },
    options: [{ optionID: 1, optionContent: '4', isCorrect: true }],
    questionTypeMapping: [{ questionTypeMapID: 1, questionType: { questionTypeID: 1, description: 'Multiple Choice' } }],
  };

  const mockCreateQuestionDto = {
    topicCourseMappingID: 1,
    questionText: 'What is 2+2?',
    isActive: true,
    comments: 'Test question',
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

  // Mock service
  const mockQuestionsService = {
    createQuestions: jest.fn(),
    updateQuestion: jest.fn(),
    updateQuestionStatus: jest.fn(),
    getAllQuestions: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [QuestionsController],
      providers: [
        {
          provide: QuestionsService,
          useValue: mockQuestionsService,
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .compile();

    controller = module.get<QuestionsController>(QuestionsController);
    service = module.get<QuestionsService>(QuestionsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create questions successfully with questions array', async () => {
      const request = { user: { userID: 1 } };
      const body = {
        questions: [
          {
            question: { ...mockCreateQuestionDto, courseID: 1, topicID: 1, questionTypeID: 1 },
            options: [mockOptionDto],
            questionTypeMappings: [mockQuestionTypeMappingDto],
          },
        ],
      };

      mockQuestionsService.createQuestions.mockResolvedValue([1]); // Return questionIDs array

      const result = await controller.create(request, body);

      expect(mockQuestionsService.createQuestions).toHaveBeenCalledWith(1, expect.any(Array));
      expect(result.message).toBe('Created successfully');
      expect(result.questionIDs).toEqual([1]);
    });

    it('should create single question successfully', async () => {
      const request = { user: { userID: 1 } };
      const body = {
        question: { ...mockCreateQuestionDto, courseID: 1, topicID: 1, questionTypeID: 1 },
        options: [mockOptionDto],
        questionTypeMappings: [mockQuestionTypeMappingDto],
      };

      mockQuestionsService.createQuestions.mockResolvedValue([1]); // Return questionIDs array

      const result = await controller.create(request, body);

      expect(mockQuestionsService.createQuestions).toHaveBeenCalledWith(1, expect.any(Array));
      expect(result.message).toBe('Created successfully');
      expect(result.questionIDs).toEqual([1]);
    });

    it('should throw BadRequestException for missing question data', async () => {
      const request = { user: { userID: 1 } };
      const body = { questions: [{ options: [], questionTypeMappings: [] }] };

      await expect(controller.create(request, body)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for missing courseID', async () => {
      const request = { user: { userID: 1 } };
      const body = {
        questions: [
          {
            question: { ...mockCreateQuestionDto, courseID: undefined, topicID: 1, questionTypeID: 1 },
            options: [],
            questionTypeMappings: [],
          },
        ],
      };

      await expect(controller.create(request, body)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for missing topicID', async () => {
      const request = { user: { userID: 1 } };
      const body = {
        questions: [
          {
            question: { ...mockCreateQuestionDto, courseID: 1, topicID: undefined, questionTypeID: 1 },
            options: [],
            questionTypeMappings: [],
          },
        ],
      };

      await expect(controller.create(request, body)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for missing questionTypeID', async () => {
      const request = { user: { userID: 1 } };
      const body = {
        questions: [
          {
            question: { ...mockCreateQuestionDto, courseID: 1, topicID: 1, questionTypeID: undefined },
            options: [],
            questionTypeMappings: [],
          },
        ],
      };

      await expect(controller.create(request, body)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for empty question text', async () => {
      const request = { user: { userID: 1 } };
      const body = {
        questions: [
          {
            question: { ...mockCreateQuestionDto, questionText: '', courseID: 1, topicID: 1, questionTypeID: 1 },
            options: [],
            questionTypeMappings: [],
          },
        ],
      };

      await expect(controller.create(request, body)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for question text exceeding max length', async () => {
      const request = { user: { userID: 1 } };
      const body = {
        questions: [
          {
            question: {
              ...mockCreateQuestionDto,
              questionText: 'x'.repeat(2001),
              courseID: 1,
              topicID: 1,
              questionTypeID: 1,
            },
            options: [],
            questionTypeMappings: [],
          },
        ],
      };

      await expect(controller.create(request, body)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for duplicate options', async () => {
      const request = { user: { userID: 1 } };
      const body = {
        questions: [
          {
            question: { ...mockCreateQuestionDto, courseID: 1, topicID: 1, questionTypeID: 1 },
            options: [
              mockOptionDto,
              { ...mockOptionDto, optionContent: '4' },
            ],
            questionTypeMappings: [],
          },
        ],
      };

      await expect(controller.create(request, body)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for duplicate option error from service', async () => {
      const request = { user: { userID: 1 } };
      const body = {
        questions: [
          {
            question: { ...mockCreateQuestionDto, courseID: 1, topicID: 1, questionTypeID: 1 },
            options: [mockOptionDto],
            questionTypeMappings: [],
          },
        ],
      };

      mockQuestionsService.createQuestions.mockRejectedValue({ code: '23505' });

      await expect(controller.create(request, body)).rejects.toThrow(BadRequestException);
    });
  });

  describe('update', () => {
    it('should update question successfully', async () => {
      const request = { user: { userID: 1, employeeName: 'Test User' } };
      mockQuestionsService.updateQuestion.mockResolvedValue({
        message: 'Question updated successfully',
        question: mockQuestion,
      });

      const result = await controller.update(
        request,
        1, // questionID
        1, // courseID
        1, // topicID
        mockUpdateQuestionDto,
        [mockOptionDto],
        [mockQuestionTypeMappingDto],
      );

      expect(mockQuestionsService.updateQuestion).toHaveBeenCalledWith(
        1, // questionID
        mockUpdateQuestionDto,
        [mockOptionDto],
        [{ questionTypeID: 1, comments: 'Type mapping' }],
        1, // courseID
        1, // topicID
        1  // userID
      );
      expect(result.message).toBe('Updated successfully');
    });

    it('should throw BadRequestException for missing questionID', async () => {
      const request = { user: { userID: 1 } };
      await expect(
        controller.update(request, undefined, 1, 1, mockUpdateQuestionDto, [], []),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for missing courseID', async () => {
      const request = { user: { userID: 1 } };
      await expect(
        controller.update(request, 1, undefined, 1, mockUpdateQuestionDto, [], []),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for missing topicID', async () => {
      const request = { user: { userID: 1 } };
      await expect(
        controller.update(request, 1, 1, undefined, mockUpdateQuestionDto, [], []),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for missing question data', async () => {
      const request = { user: { userID: 1 } };
      await expect(controller.update(request, 1, 1, 1, undefined, [], [])).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException for empty question text', async () => {
      const request = { user: { userID: 1 } };
      const invalidDto = { ...mockUpdateQuestionDto, questionText: '' };
      await expect(controller.update(request, 1, 1, 1, invalidDto, [], [])).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException for duplicate options', async () => {
      const request = { user: { userID: 1 } };
      const options = [
        mockOptionDto,
        { ...mockOptionDto, optionContent: '4' },
      ];
      await expect(
        controller.update(request, 1, 1, 1, mockUpdateQuestionDto, options, []),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateStatus', () => {
    it('should update question status successfully', async () => {
      const request = { user: { userID: 1, employeeName: 'Test User' } };
      const body = { questionID: 1, isActive: false, comments: 'Status update' };
      mockQuestionsService.updateQuestionStatus.mockResolvedValue({
        message: 'Question status updated to inactive',
        question: mockQuestion,
      });

      const result = await controller.updateStatus(request, 1, body);

      expect(mockQuestionsService.updateQuestionStatus).toHaveBeenCalledWith(1, {
        ...body,
        updatedBy: 1
      });
      expect(result.message).toBe('Status updated successfully');
      expect(result.updatedBy).toBe('Test User');
    });

    it('should throw BadRequestException for missing questionID', async () => {
      const request = { user: { userID: 1 } };
      const body = { questionID: undefined, isActive: false };

      try {
        await controller.updateStatus(request, undefined, body);
        fail('Expected BadRequestException to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(BadRequestException);
        expect(error.response.error).toBe('questionID is required in request body');
      }
    });

    it('should throw BadRequestException for invalid isActive', async () => {
      const request = { user: { userID: 1 } };
      const body = { questionID: 1, isActive: 'invalid' as any }; // Type assertion to bypass TypeScript error

      try {
        await controller.updateStatus(request, 1, body);
        fail('Expected BadRequestException to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(BadRequestException);
        expect(error.response.error).toBe('isActive must be a boolean');
      }
    });

    it('should throw BadRequestException for comments exceeding max length', async () => {
      const request = { user: { userID: 1 } };
      const body = { questionID: 1, isActive: false, comments: 'x'.repeat(2001) };
      
      try {
        await controller.updateStatus(request, 1, body);
        fail('Expected BadRequestException to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(BadRequestException);
        expect(error.response.error).toBe('Comments exceeds maximum length of 2000 characters');
      }
    });
  });

  describe('getAll', () => {
    it('should retrieve all questions with filters', async () => {
      const request = { user: { userID: 1 } };
      mockQuestionsService.getAllQuestions.mockResolvedValue([
        {
          questionTypeID: 1,
          questionTypeDescription: 'Multiple Choice',
          topics: [{ topicID: 1, topicName: 'Arithmetic', questions: [mockQuestion] }],
        },
      ]);

      const result = await controller.getAll(request, 1, 1);

      expect(mockQuestionsService.getAllQuestions).toHaveBeenCalledWith(1, 1);
      expect(result).toHaveLength(1);
    });

    it('should retrieve all questions without filters', async () => {
      const request = { user: { userID: 1 } };
      mockQuestionsService.getAllQuestions.mockResolvedValue([]);

      const result = await controller.getAll(request);

      expect(mockQuestionsService.getAllQuestions).toHaveBeenCalledWith(undefined, undefined);
      expect(result).toEqual([]);
    });

    it('should throw InternalServerErrorException on service error', async () => {
      const request = { user: { userID: 1 } };
      mockQuestionsService.getAllQuestions.mockRejectedValue(new Error('Service error'));

      await expect(controller.getAll(request)).rejects.toThrow(InternalServerErrorException);
    });
  });
});