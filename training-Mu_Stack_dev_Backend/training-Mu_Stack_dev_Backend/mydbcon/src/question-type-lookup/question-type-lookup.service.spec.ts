import { Test, TestingModule } from '@nestjs/testing';
import { QuestionTypeService } from './question-type-lookup.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QuestionType } from './entity/question-type-lookup.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { QuestionTypeMapping } from 'src/question-type-mapping/entity/question-type-mapping.entity';
import { Repository } from 'typeorm';

describe('QuestionTypeService', () => {
  let service: QuestionTypeService;
  let questionTypeRepository: Repository<QuestionType>;
  let employeeRepository: Repository<UserDetails>;

  const mockQuestionTypeRepository = {
    find: jest.fn(),
  };

  const mockEmployeeRepository = {
    find: jest.fn(),
  };

  // Mock UserDetails entity
  const mockUserDetails = (id: number): UserDetails => ({
    pk_user_id: id,
    employee_id: `EMP${id}`,
    employee_name: `Employee ${id}`,
    email: `employee${id}@example.com`,
    // Add other required fields as needed, or leave minimal for testing
  } as UserDetails);

  const mockQuestionTypeEntities: QuestionType[] = [
    {
      pk_question_type_id: 1,
      question_type_description: 'Multiple Choice',
      created_by: 1,
      created_date: new Date('2023-01-01T00:00:00.000Z'),
      updated_by: null,
      updated_date: null,
      comments: null,
      questionTypeMappings: [
        {
          pk_question_type_map_id: 1,
          fk_question_id: 101,
          fk_question_type_id: 1,
          created_by: 1,
          created_date: new Date('2023-01-01T00:00:00.000Z'),
          updated_by: null,
          updated_date: null,
          comments: null,
          questionEntity: null, // Mock as needed
          questionType: {
            pk_question_type_id: 1,
            question_type_description: 'Multiple Choice',
            created_by: 1,
            created_date: new Date('2023-01-01T00:00:00.000Z'),
            updated_by: null,
            updated_date: null,
            comments: null,
            questionTypeMappings: [],
            createdBy: mockUserDetails(1),
            updatedBy: null,
          },
          createdBy: mockUserDetails(1),
          updatedBy: null,
        },
      ],
      createdBy: mockUserDetails(1),
      updatedBy: null,
    },
    {
      pk_question_type_id: 2,
      question_type_description: 'True/False',
      created_by: 2,
      created_date: new Date('2023-02-01T00:00:00.000Z'),
      updated_by: 2,
      updated_date: new Date('2023-02-02T00:00:00.000Z'),
      comments: 'Updated',
      questionTypeMappings: [],
      createdBy: mockUserDetails(2),
      updatedBy: mockUserDetails(2),
    },
  ];

  const expectedCamelCaseOutput = [
    {
      questionTypeID: 1,
      questionTypeDescription: 'Multiple Choice',
      createdBy: 1,
      createdDate: new Date('2023-01-01T00:00:00.000Z'),
      updatedBy: null,
      updatedDate: null,
      comments: null,
      questionTypeMappings: [
        {
          questionTypeMappingID: 1,
          questionID: 101,
          questionTypeID: 1,
          createdBy: 1,
          createdDate: new Date('2023-01-01T00:00:00.000Z'),
          updatedBy: null,
          updatedDate: null,
          comments: null,
        },
      ],
    },
    {
      questionTypeID: 2,
      questionTypeDescription: 'True/False',
      createdBy: 2,
      createdDate: new Date('2023-02-01T00:00:00.000Z'),
      updatedBy: 2,
      updatedDate: new Date('2023-02-02T00:00:00.000Z'),
      comments: 'Updated',
      questionTypeMappings: [],
    },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestionTypeService,
        {
          provide: getRepositoryToken(QuestionType),
          useValue: mockQuestionTypeRepository,
        },
        {
          provide: getRepositoryToken(UserDetails),
          useValue: mockEmployeeRepository,
        },
      ],
    }).compile();

    service = module.get<QuestionTypeService>(QuestionTypeService);
    questionTypeRepository = module.get<Repository<QuestionType>>(
      getRepositoryToken(QuestionType),
    );
    employeeRepository = module.get<Repository<UserDetails>>(
      getRepositoryToken(UserDetails),
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all question types in camelCase', async () => {
      mockQuestionTypeRepository.find.mockResolvedValue(mockQuestionTypeEntities);

      const result = await service.findAll();

      expect(questionTypeRepository.find).toHaveBeenCalledWith({
        relations: ['questionTypeMappings'],
      });
      expect(result).toEqual(expectedCamelCaseOutput);
    });

    it('should handle empty question types list', async () => {
      mockQuestionTypeRepository.find.mockResolvedValue([]);

      const result = await service.findAll();

      expect(questionTypeRepository.find).toHaveBeenCalledWith({
        relations: ['questionTypeMappings'],
      });
      expect(result).toEqual([]);
    });

    it('should throw an error if repository fails', async () => {
      const error = new Error('Database error');
      mockQuestionTypeRepository.find.mockRejectedValue(error);

      await expect(service.findAll()).rejects.toThrow('Database error');
      expect(questionTypeRepository.find).toHaveBeenCalledWith({
        relations: ['questionTypeMappings'],
      });
    });
  });

  describe('toCamelCase', () => {
    it('should transform snake_case to camelCase with mappings', () => {
      const input = mockQuestionTypeEntities[0];
      const expected = expectedCamelCaseOutput[0];

      const result = service.toCamelCase(input);

      expect(result).toEqual(expected);
      expect(result.questionTypeMappings).toHaveLength(1);
    });

    it('should transform snake_case to camelCase without mappings', () => {
      const input = mockQuestionTypeEntities[1];
      const expected = expectedCamelCaseOutput[1];

      const result = service.toCamelCase(input);

      expect(result).toEqual(expected);
      expect(result.questionTypeMappings).toHaveLength(0);
    });

    it('should handle null questionTypeMappings', () => {
      const input: QuestionType = {
        ...mockQuestionTypeEntities[0],
        questionTypeMappings: null,
        createdBy: mockUserDetails(1),
        updatedBy: null,
      };
      const expected = {
        ...expectedCamelCaseOutput[0],
        questionTypeMappings: [],
      };

      const result = service.toCamelCase(input);

      expect(result).toEqual(expected);
      expect(result.questionTypeMappings).toHaveLength(0);
    });

    it('should handle missing optional fields', () => {
      const input: QuestionType = {
        pk_question_type_id: 3,
        question_type_description: 'Short Answer',
        created_by: 1,
        created_date: new Date('2023-03-01T00:00:00.000Z'),
        updated_by: null,
        updated_date: null,
        comments: null,
        questionTypeMappings: [],
        createdBy: mockUserDetails(1),
        updatedBy: null,
      };
      const expected = {
        questionTypeID: 3,
        questionTypeDescription: 'Short Answer',
        createdBy: 1,
        createdDate: new Date('2023-03-01T00:00:00.000Z'),
        updatedBy: null,
        updatedDate: null,
        comments: null,
        questionTypeMappings: [],
      };

      const result = service.toCamelCase(input);

      expect(result).toEqual(expected);
    });
  });
});