import { Test, TestingModule } from '@nestjs/testing';
import { KnowledgeTestController } from './attempt.controller';
import { KnowledgeTestService } from './attempt.service';
import { AuthGuard } from 'src/auth/auth.guard';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { BadRequestException, ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { UpdateAttemptDto } from './dto/update-attempt.dto';
import { validate } from 'class-validator';

describe('KnowledgeTestController', () => {
  let controller: KnowledgeTestController;
  let service: jest.Mocked<KnowledgeTestService>;

  const mockKnowledgeTestService = {
    getKnowledgeTestQuestions: jest.fn(),
    submitKnowledgeTest: jest.fn(),
    getQuestionCount: jest.fn(),
  };

  const mockRequest = {
    user: {
      userID: '1',
    },
  };

  const validRequestBody: UpdateAttemptDto = {
    topicID: 1,
    courseID: 1,
    attemptSnapshot: [
      { questionID: 1, selectedOptionID: 1 },
      { questionID: 2, selectedOptionID: 2 },
    ],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [KnowledgeTestController],
      providers: [
        {
          provide: KnowledgeTestService,
          useValue: mockKnowledgeTestService,
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .compile();

    controller = module.get<KnowledgeTestController>(KnowledgeTestController);
    service = module.get<KnowledgeTestService>(KnowledgeTestService) as jest.Mocked<KnowledgeTestService>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getKnowledgeTestQuestions', () => {
    const mockResponse = {
      statusMessage: 'Success',
      questions: [
        {
          questionID: 1,
          questionText: 'Test question',
          options: [{ optionID: 1, optionText: 'Option 1' }],
        },
      ],
    };

    it('should return questions successfully', async () => {
      mockKnowledgeTestService.getKnowledgeTestQuestions.mockResolvedValue(mockResponse);

      const result = await controller.getKnowledgeTestQuestions(mockRequest, '1', '1');

      expect(service.getKnowledgeTestQuestions).toHaveBeenCalledWith(1, 1, 1);
      expect(result).toEqual(mockResponse);
    });

    it('should throw BadRequestException for invalid input', async () => {
      const invalidInputs = [
        { courseID: 'invalid', topicID: '1' }, // Invalid courseID
        { courseID: '1', topicID: 'invalid' }, // Invalid topicID
        { courseID: '', topicID: '1' }, // Empty courseID
        { courseID: '1', topicID: '' }, // Empty topicID
        { courseID: null, topicID: '1' }, // Null courseID
        { courseID: '1', topicID: null }, // Null topicID
        { courseID: undefined, topicID: '1' }, // Undefined courseID
        { courseID: '1', topicID: undefined }, // Undefined topicID
      ];

      for (const { courseID, topicID } of invalidInputs) {
        await expect(
          controller.getKnowledgeTestQuestions(mockRequest, courseID as string, topicID as string),
        ).rejects.toThrow(BadRequestException);
      }
    });

    it('should throw BadRequestException for invalid userID', async () => {
      await expect(
        controller.getKnowledgeTestQuestions({ user: { userID: 'invalid' } }, '1', '1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw UnauthorizedException when AuthGuard fails', async () => {
      const module: TestingModule = await Test.createTestingModule({
        controllers: [KnowledgeTestController],
        providers: [
          {
            provide: KnowledgeTestService,
            useValue: mockKnowledgeTestService,
          },
        ],
      })
        .overrideGuard(AuthGuard)
        .useValue({ canActivate: jest.fn(() => false) })
        .overrideGuard(PermissionsGuard)
        .useValue({ canActivate: jest.fn(() => true) })
        .compile();

      controller = module.get<KnowledgeTestController>(KnowledgeTestController);

      await expect(
        controller.getKnowledgeTestQuestions(mockRequest, '1', '1'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw ForbiddenException when PermissionsGuard fails', async () => {
      const module: TestingModule = await Test.createTestingModule({
        controllers: [KnowledgeTestController],
        providers: [
          {
            provide: KnowledgeTestService,
            useValue: mockKnowledgeTestService,
          },
        ],
      })
        .overrideGuard(AuthGuard)
        .useValue({ canActivate: jest.fn(() => true) })
        .overrideGuard(PermissionsGuard)
        .useValue({ canActivate: jest.fn(() => false) })
        .compile();

      controller = module.get<KnowledgeTestController>(KnowledgeTestController);

      await expect(
        controller.getKnowledgeTestQuestions(mockRequest, '1', '1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should handle NotFoundException from service', async () => {
      mockKnowledgeTestService.getKnowledgeTestQuestions.mockRejectedValue(
        new NotFoundException('Not Found'),
      );

      const result = await controller.getKnowledgeTestQuestions(mockRequest, '1', '1');

      expect(result).toEqual({
        statusMessage: 'Not Found',
      });
    });

    it('should handle generic service errors', async () => {
      mockKnowledgeTestService.getKnowledgeTestQuestions.mockRejectedValue(
        new Error('Unexpected error'),
      );

      const result = await controller.getKnowledgeTestQuestions(mockRequest, '1', '1');

      expect(result).toEqual({
        statusMessage: 'Internal Server Error',
      });
    });
  });

  describe('submitKnowledgeTest', () => {
    const mockResponse = {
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
    };

    beforeEach(() => {
      mockKnowledgeTestService.getQuestionCount.mockResolvedValue(2); // Default question count
    });

    it('should submit test successfully', async () => {
      mockKnowledgeTestService.submitKnowledgeTest.mockResolvedValue(mockResponse);

      const result = await controller.submitKnowledgeTest(mockRequest, validRequestBody);

      expect(service.submitKnowledgeTest).toHaveBeenCalledWith('1', validRequestBody);
      expect(result).toEqual(mockResponse);
    });

    it('should throw BadRequestException for missing required fields', async () => {
      const invalidBodies = [
        { ...validRequestBody, topicID: undefined },
        { ...validRequestBody, courseID: undefined },
        { ...validRequestBody, attemptSnapshot: undefined },
        { ...validRequestBody, attemptSnapshot: [] },
      ];

      for (const body of invalidBodies) {
        await expect(
          controller.submitKnowledgeTest(mockRequest, body as any),
        ).rejects.toThrow(BadRequestException);
      }
    });

    it('should throw BadRequestException for invalid attemptSnapshot structure', async () => {
      const invalidSnapshots = [
        { ...validRequestBody, attemptSnapshot: [{ questionID: 'invalid', selectedOptionID: 1 }] },
        { ...validRequestBody, attemptSnapshot: [{ questionID: 1, selectedOptionID: 'invalid' }] },
        { ...validRequestBody, attemptSnapshot: [{ questionID: 1, selectedOptionID: null }] },
        { ...validRequestBody, attemptSnapshot: [{ questionID: 1, selectedOptionID: undefined }] },
        { ...validRequestBody, attemptSnapshot: [{ questionID: null, selectedOptionID: 1 }] },
        { ...validRequestBody, attemptSnapshot: [{ questionID: undefined, selectedOptionID: 1 }] },
        { ...validRequestBody, attemptSnapshot: [{}] },
        { ...validRequestBody, attemptSnapshot: [{ selectedOptionID: 1 }] },
        { ...validRequestBody, attemptSnapshot: [{ questionID: 1 }] },
        { ...validRequestBody, attemptSnapshot: { questionID: 1, selectedOptionID: 1 } },
      ];

      for (const body of invalidSnapshots) {
        await expect(
          controller.submitKnowledgeTest(mockRequest, body as any),
        ).rejects.toThrow(BadRequestException);
      }
    });

    it('should throw BadRequestException for zero or negative values', async () => {
      const invalidBodies = [
        { ...validRequestBody, courseID: 0 },
        { ...validRequestBody, topicID: 0 },
        { ...validRequestBody, courseID: -1 },
        { ...validRequestBody, topicID: -1 },
        { ...validRequestBody, attemptSnapshot: [{ questionID: 0, selectedOptionID: 1 }] },
        { ...validRequestBody, attemptSnapshot: [{ questionID: 1, selectedOptionID: 0 }] },
        { ...validRequestBody, attemptSnapshot: [{ questionID: -1, selectedOptionID: 1 }] },
        { ...validRequestBody, attemptSnapshot: [{ questionID: 1, selectedOptionID: -1 }] },
      ];

      for (const body of invalidBodies) {
        await expect(
          controller.submitKnowledgeTest(mockRequest, body as any),
        ).rejects.toThrow(BadRequestException);
      }
    });

    it('should throw BadRequestException for incorrect number of answers', async () => {
      mockKnowledgeTestService.getQuestionCount.mockResolvedValue(3); // Expect 3 questions

      await expect(
        controller.submitKnowledgeTest(mockRequest, validRequestBody), // Has only 2 answers
      ).rejects.toThrow(
        new BadRequestException({
          statusMessage: 'Expected 3 answers, received 2',
        }),
      );

      expect(service.getQuestionCount).toHaveBeenCalledWith(1, 1);
    });

    it('should throw BadRequestException for missing userID', async () => {
      await expect(
        controller.submitKnowledgeTest({ user: {} }, validRequestBody),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw UnauthorizedException when AuthGuard fails', async () => {
      const module: TestingModule = await Test.createTestingModule({
        controllers: [KnowledgeTestController],
        providers: [
          {
            provide: KnowledgeTestService,
            useValue: mockKnowledgeTestService,
          },
        ],
      })
        .overrideGuard(AuthGuard)
        .useValue({ canActivate: jest.fn(() => false) })
        .overrideGuard(PermissionsGuard)
        .useValue({ canActivate: jest.fn(() => true) })
        .compile();

      controller = module.get<KnowledgeTestController>(KnowledgeTestController);

      await expect(
        controller.submitKnowledgeTest(mockRequest, validRequestBody),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw ForbiddenException when PermissionsGuard fails', async () => {
      const module: TestingModule = await Test.createTestingModule({
        controllers: [KnowledgeTestController],
        providers: [
          {
            provide: KnowledgeTestService,
            useValue: mockKnowledgeTestService,
          },
        ],
      })
        .overrideGuard(AuthGuard)
        .useValue({ canActivate: jest.fn(() => true) })
        .overrideGuard(PermissionsGuard)
        .useValue({ canActivate: jest.fn(() => false) })
        .compile();

      controller = module.get<KnowledgeTestController>(KnowledgeTestController);

      await expect(
        controller.submitKnowledgeTest(mockRequest, validRequestBody),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should handle NotFoundException from service', async () => {
      mockKnowledgeTestService.submitKnowledgeTest.mockRejectedValue(
        new NotFoundException('User not found'),
      );

      const result = await controller.submitKnowledgeTest(mockRequest, validRequestBody);

      expect(result).toEqual({
        statusMessage: 'User not found',
      });
    });

    it('should handle ForbiddenException from service', async () => {
      mockKnowledgeTestService.submitKnowledgeTest.mockRejectedValue(
        new ForbiddenException('Forbidden'),
      );

      const result = await controller.submitKnowledgeTest(mockRequest, validRequestBody);

      expect(result).toEqual({
        statusMessage: 'Forbidden',
      });
    });

    it('should handle BadRequestException from service', async () => {
      mockKnowledgeTestService.submitKnowledgeTest.mockRejectedValue(
        new BadRequestException('Invalid input'),
      );

      const result = await controller.submitKnowledgeTest(mockRequest, validRequestBody);

      expect(result).toEqual({
        statusMessage: 'Invalid input',
      });
    });

    it('should handle generic service errors', async () => {
      mockKnowledgeTestService.submitKnowledgeTest.mockRejectedValue(
        new Error('Unexpected error'),
      );

      const result = await controller.submitKnowledgeTest(mockRequest, validRequestBody);

      expect(result).toEqual({
        statusMessage: 'Internal Server Error',
      });
    });

    it('should handle edge cases with large numbers', async () => {
      const largeNumberBody: UpdateAttemptDto = {
        topicID: Number.MAX_SAFE_INTEGER,
        courseID: Number.MAX_SAFE_INTEGER,
        attemptSnapshot: [
          { questionID: Number.MAX_SAFE_INTEGER, selectedOptionID: Number.MAX_SAFE_INTEGER },
        ],
      };

      mockKnowledgeTestService.getQuestionCount.mockResolvedValue(1); // Match snapshot length
      mockKnowledgeTestService.submitKnowledgeTest.mockResolvedValue(mockResponse);

      const result = await controller.submitKnowledgeTest(mockRequest, largeNumberBody);

      expect(service.submitKnowledgeTest).toHaveBeenCalledWith('1', largeNumberBody);
      expect(result).toEqual(mockResponse);
    });

    it('should validate UpdateAttemptDto constraints', async () => {
      const invalidDto = new UpdateAttemptDto();
      invalidDto.courseID = 'invalid' as any; // Should be a number
      invalidDto.topicID = 'invalid' as any; // Should be a number
      invalidDto.attemptSnapshot = [{ questionID: 'invalid', selectedOptionID: 'invalid' }] as any;

      const errors = await validate(invalidDto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            property: 'courseID',
            constraints: expect.objectContaining({
              isNumber: expect.stringContaining('courseID must be a number'),
            }),
          }),
          expect.objectContaining({
            property: 'topicID',
            constraints: expect.objectContaining({
              isNumber: expect.stringContaining('topicID must be a number'),
            }),
          }),
          expect.objectContaining({
            property: 'attemptSnapshot',
            constraints: expect.objectContaining({
              isArray: expect.stringContaining('attemptSnapshot must be an array'),
            }),
          }),
        ]),
      );
    });
  });
});