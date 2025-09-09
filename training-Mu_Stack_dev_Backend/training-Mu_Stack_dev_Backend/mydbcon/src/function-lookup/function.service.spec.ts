import { Test, TestingModule } from '@nestjs/testing';
import { FunctionService } from './function.service';
import { Repository } from 'typeorm';
import { Function } from './entity/function.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, InternalServerErrorException } from '@nestjs/common';

describe('FunctionService', () => {
  let service: FunctionService;
  let functionsRepository: Repository<Function>;

  const mockFunctionsRepository = {
    find: jest.fn(),
  };

  const mockFunctions = [
    {
      pk_function_id: 1,
      function_name: 'Function 1',
      function_description: 'Desc 1',
      is_active: true,
      created_by: 1,
      created_date: new Date(),
      updated_by: null,
      updated_date: null,
      comments: null,
    },
    {
      pk_function_id: 2,
      function_name: 'Function 2',
      function_description: 'Desc 2',
      is_active: true,
      created_by: 1,
      created_date: new Date(),
      updated_by: null,
      updated_date: null,
      comments: null,
    },
  ];

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FunctionService,
        {
          provide: getRepositoryToken(Function),
          useValue: mockFunctionsRepository,
        },
      ],
    }).compile();

    service = module.get<FunctionService>(FunctionService);
    functionsRepository = module.get<Repository<Function>>(getRepositoryToken(Function));
  });

  describe('findAll', () => {
    it('should return mapped functions successfully', async () => {
      mockFunctionsRepository.find.mockResolvedValue(mockFunctions);

      const result = await service.findAll();

      expect(mockFunctionsRepository.find).toHaveBeenCalled();
      expect(result).toEqual([
        { functionID: 1, functionName: 'Function 1', functionDescription: 'Desc 1' },
        { functionID: 2, functionName: 'Function 2', functionDescription: 'Desc 2' },
      ]);
    });

    it('should throw NotFoundException for empty array result', async () => {
      mockFunctionsRepository.find.mockResolvedValue([]);

      await expect(service.findAll()).rejects.toThrow(
        new NotFoundException('Functions Not Found'),
      );
      expect(mockFunctionsRepository.find).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException for repository error', async () => {
      mockFunctionsRepository.find.mockRejectedValue(new Error('Database error'));

      await expect(service.findAll()).rejects.toThrow(
        new InternalServerErrorException('Database error'),
      );
      expect(mockFunctionsRepository.find).toHaveBeenCalled();
    });

    it('should handle single function result', async () => {
      const singleFunction = [mockFunctions[0]];
      mockFunctionsRepository.find.mockResolvedValue(singleFunction);

      const result = await service.findAll();

      expect(mockFunctionsRepository.find).toHaveBeenCalled();
      expect(result).toEqual([
        { functionID: 1, functionName: 'Function 1', functionDescription: 'Desc 1' },
      ]);
    });

    it('should handle functions with null fields', async () => {
      const functionsWithNull = [
        {
          ...mockFunctions[0],
          function_name: 'Function 1',
          function_description: null,
          comments: null,
        },
      ];
      mockFunctionsRepository.find.mockResolvedValue(functionsWithNull);

      const result = await service.findAll();

      expect(mockFunctionsRepository.find).toHaveBeenCalled();
      expect(result).toEqual([
        { functionID: 1, functionName: 'Function 1', functionDescription: null },
      ]);
    });

    it('should handle concurrent findAll calls', async () => {
      mockFunctionsRepository.find.mockResolvedValue(mockFunctions);

      const promise1 = service.findAll();
      const promise2 = service.findAll();

      const [result1, result2] = await Promise.all([promise1, promise2]);

      expect(mockFunctionsRepository.find).toHaveBeenCalledTimes(2);
      expect(result1).toEqual([
        { functionID: 1, functionName: 'Function 1', functionDescription: 'Desc 1' },
        { functionID: 2, functionName: 'Function 2', functionDescription: 'Desc 2' },
      ]);
      expect(result2).toEqual(result1);
    });

    it('should throw NotFoundException for null result', async () => {
      mockFunctionsRepository.find.mockResolvedValue(null);

      await expect(service.findAll()).rejects.toThrow(
        new NotFoundException('Functions Not Found'),
      );
      expect(mockFunctionsRepository.find).toHaveBeenCalled();
    });

    it('should handle functions with empty string fields', async () => {
      const functionsWithEmpty = [
        {
          ...mockFunctions[0],
          function_name: '',
          function_description: '',
        },
      ];
      mockFunctionsRepository.find.mockResolvedValue(functionsWithEmpty);

      const result = await service.findAll();

      expect(mockFunctionsRepository.find).toHaveBeenCalled();
      expect(result).toEqual([
        { functionID: 1, functionName: '', functionDescription: '' },
      ]);
    });
  });
});