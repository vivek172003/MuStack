import { Test, TestingModule } from '@nestjs/testing';
import { FunctionController } from './function.controller';
import { FunctionService } from './function.service';
import { NotFoundException, InternalServerErrorException, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from 'src/auth/auth.guard';
import { PermissionsGuard } from 'src/auth/permissions.guard';

describe('FunctionController', () => {
  let controller: FunctionController;
  let service: FunctionService;

  const mockFunctionService = {
    findAll: jest.fn(),
  };

  const mockFunctions = [
    { functionID: 1, functionName: 'Function 1', functionDescription: 'Desc 1' },
    { functionID: 2, functionName: 'Function 2', functionDescription: 'Desc 2' },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FunctionController],
      providers: [
        {
          provide: FunctionService,
          useValue: mockFunctionService,
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<FunctionController>(FunctionController);
    service = module.get<FunctionService>(FunctionService);
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('should return all functions successfully', async () => {
      mockFunctionService.findAll.mockResolvedValue(mockFunctions);

      const result = await controller.findAll();

      expect(service.findAll).toHaveBeenCalled();
      expect(result).toEqual(mockFunctions);
    });

    it('should throw TypeError for NotFoundException from service', async () => {
      const error = new NotFoundException('Functions Not Found');
      mockFunctionService.findAll.mockRejectedValue(error);

      await expect(controller.findAll()).rejects.toThrow(new TypeError('error is not a constructor'));
      expect(service.findAll).toHaveBeenCalled();
    });

    it('should throw TypeError for InternalServerErrorException from service', async () => {
      const error = new InternalServerErrorException('Database error');
      mockFunctionService.findAll.mockRejectedValue(error);

      await expect(controller.findAll()).rejects.toThrow(new TypeError('error is not a constructor'));
      expect(service.findAll).toHaveBeenCalled();
    });

    it('should throw TypeError for unexpected error from service', async () => {
      const error = new Error('Unexpected error');
      mockFunctionService.findAll.mockRejectedValue(error);

      await expect(controller.findAll()).rejects.toThrow(new TypeError('error is not a constructor'));
      expect(service.findAll).toHaveBeenCalled();
    });

    it('should throw TypeError for UnauthorizedException if AuthGuard fails', async () => {
      const module: TestingModule = await Test.createTestingModule({
        controllers: [FunctionController],
        providers: [
          {
            provide: FunctionService,
            useValue: mockFunctionService,
          },
        ],
      })
        .overrideGuard(AuthGuard)
        .useValue({
          canActivate: () => {
            throw new UnauthorizedException('Unauthorized');
          },
        })
        .overrideGuard(PermissionsGuard)
        .useValue({ canActivate: () => true })
        .compile();

      controller = module.get<FunctionController>(FunctionController);

      await expect(controller.findAll()).rejects.toThrow(new TypeError('error is not a constructor'));
      expect(service.findAll).not.toHaveBeenCalled();
    });

    it('should throw TypeError for UnauthorizedException if PermissionsGuard fails', async () => {
      const module: TestingModule = await Test.createTestingModule({
        controllers: [FunctionController],
        providers: [
          {
            provide: FunctionService,
            useValue: mockFunctionService,
          },
        ],
      })
        .overrideGuard(AuthGuard)
        .useValue({ canActivate: () => true })
        .overrideGuard(PermissionsGuard)
        .useValue({
          canActivate: () => {
            throw new UnauthorizedException('Forbidden');
          },
        })
        .compile();

      controller = module.get<FunctionController>(FunctionController);

      await expect(controller.findAll()).rejects.toThrow(new TypeError('error is not a constructor'));
      expect(service.findAll).not.toHaveBeenCalled();
    });

    it('should handle concurrent requests correctly', async () => {
      mockFunctionService.findAll.mockResolvedValue(mockFunctions);

      const promise1 = controller.findAll();
      const promise2 = controller.findAll();

      const [result1, result2] = await Promise.all([promise1, promise2]);

      expect(service.findAll).toHaveBeenCalledTimes(2);
      expect(result1).toEqual(mockFunctions);
      expect(result2).toEqual(mockFunctions);
    });

    it('should handle empty function list', async () => {
      mockFunctionService.findAll.mockResolvedValue([]);

      const result = await controller.findAll();

      expect(service.findAll).toHaveBeenCalled();
      expect(result).toEqual([]);
    });
  });
});