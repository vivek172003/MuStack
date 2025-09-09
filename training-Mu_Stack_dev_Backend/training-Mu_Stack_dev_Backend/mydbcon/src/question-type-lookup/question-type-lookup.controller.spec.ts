import { Test, TestingModule } from '@nestjs/testing';
import { QuestionTypeController } from './question-type-lookup.controller';
import { QuestionTypeService } from './question-type-lookup.service';
import { AuthGuard } from 'src/auth/auth.guard';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { ExecutionContext } from '@nestjs/common';
import { createMock } from '@golevelup/ts-jest';

describe('QuestionTypeController', () => {
  let controller: QuestionTypeController;
  let service: QuestionTypeService;

  const mockQuestionTypeService = {
    findAll: jest.fn(),
  };

  const mockQuestionTypes = [
    {
      questionTypeID: 1,
      questionTypeDescription: 'Multiple Choice',
      createdBy: 1,
      createdDate: '2023-01-01T00:00:00.000Z',
      updatedBy: null,
      updatedDate: null,
      comments: null,
      questionTypeMappings: [{ questionTypeMappingID: 1, questionID: 101 }],
    },
    {
      questionTypeID: 2,
      questionTypeDescription: 'True/False',
      createdBy: 2,
      createdDate: '2023-02-01T00:00:00.000Z',
      updatedBy: 2,
      updatedDate: '2023-02-02T00:00:00.000Z',
      comments: 'Updated',
      questionTypeMappings: [],
    },
  ];

  const expectedResponse = [
    {
      questionTypeID: 1,
      questionTypeDescription: 'Multiple Choice',
      createdBy: 1,
      createdDate: '2023-01-01T00:00:00.000Z',
      updatedBy: null,
      updatedDate: null,
      comments: null,
    },
    {
      questionTypeID: 2,
      questionTypeDescription: 'True/False',
      createdBy: 2,
      createdDate: '2023-02-01T00:00:00.000Z',
      updatedBy: 2,
      updatedDate: '2023-02-02T00:00:00.000Z',
      comments: 'Updated',
    },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [QuestionTypeController],
      providers: [
        {
          provide: QuestionTypeService,
          useValue: mockQuestionTypeService,
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({
        canActivate: jest.fn((context: ExecutionContext) => true),
      })
      .overrideGuard(PermissionsGuard)
      .useValue({
        canActivate: jest.fn((context: ExecutionContext) => true),
      })
      .compile();

    controller = module.get<QuestionTypeController>(QuestionTypeController);
    service = module.get<QuestionTypeService>(QuestionTypeService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all question types with transformed response', async () => {
      mockQuestionTypeService.findAll.mockResolvedValue(mockQuestionTypes);

      const result = await controller.findAll(createMock<Request>());

      expect(service.findAll).toHaveBeenCalled();
      expect(result).toEqual(expectedResponse);
      expect(result[0]).not.toHaveProperty('questionTypeMappings');
      expect(result[1]).not.toHaveProperty('questionTypeMappings');
    });

    it('should throw an error if service fails', async () => {
      const error = new Error('Database error');
      mockQuestionTypeService.findAll.mockRejectedValue(error);

      await expect(controller.findAll(createMock<Request>())).rejects.toThrow(
        'Database error',
      );
      expect(service.findAll).toHaveBeenCalled();
    });

    it('should handle empty question types list', async () => {
      mockQuestionTypeService.findAll.mockResolvedValue([]);

      const result = await controller.findAll(createMock<Request>());

      expect(service.findAll).toHaveBeenCalled();
      expect(result).toEqual([]);
    });
  });
});