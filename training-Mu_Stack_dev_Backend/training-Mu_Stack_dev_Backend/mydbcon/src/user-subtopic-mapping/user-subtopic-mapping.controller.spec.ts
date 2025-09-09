import { Test, TestingModule } from '@nestjs/testing';
import { UserSubtopicMappingController } from './user-subtopic-mapping.controller';
import { UserSubtopicMappingService } from './user-subtopic-mapping.service';
import { InternalServerErrorException, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from 'src/auth/auth.guard';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { CreateUserSubtopicMappingDto } from './dto/create-user-subtopic-mapping-dto';
import { ValidationPipe } from '@nestjs/common';

describe('UserSubtopicMappingController', () => {
  let controller: UserSubtopicMappingController;
  let service: UserSubtopicMappingService;

  const mockUserSubtopicMappingService = {
    markAsCompleted: jest.fn(),
  };

  const mockRequest = {
    user: { userID: 1 },
  };

  const validDto: CreateUserSubtopicMappingDto = {
    subtopicID: 1,
    isCompleted: true,
    createdBy: 1,
    updatedBy: null,
    comments: 'Test comment',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserSubtopicMappingController],
      providers: [
        {
          provide: UserSubtopicMappingService,
          useValue: mockUserSubtopicMappingService,
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<UserSubtopicMappingController>(UserSubtopicMappingController);
    service = module.get<UserSubtopicMappingService>(UserSubtopicMappingService);
    jest.clearAllMocks();
  });

  describe('markSubtopicAsCompleted', () => {
    it('should mark subtopic as completed successfully', async () => {
      const mockResponse = { message: 'Subtopic completed successfully' };
      mockUserSubtopicMappingService.markAsCompleted.mockResolvedValue(mockResponse);

      const result = await controller.markSubtopicAsCompleted(validDto, mockRequest);

      expect(service.markAsCompleted).toHaveBeenCalledWith(1, validDto);
      expect(result).toEqual(mockResponse);
    });

    it('should throw InternalServerErrorException for BadRequestException from service', async () => {
      const error = new BadRequestException('userID and subtopicID are required');
      mockUserSubtopicMappingService.markAsCompleted.mockRejectedValue(error);

      await expect(controller.markSubtopicAsCompleted(validDto, mockRequest)).rejects.toThrow(
        new InternalServerErrorException(error.message),
      );
      expect(service.markAsCompleted).toHaveBeenCalledWith(1, validDto);
    });

    it('should throw InternalServerErrorException for unexpected error from service', async () => {
      const error = new Error('Unexpected error');
      mockUserSubtopicMappingService.markAsCompleted.mockRejectedValue(error);

      await expect(controller.markSubtopicAsCompleted(validDto, mockRequest)).rejects.toThrow(
        new InternalServerErrorException(error.message),
      );
      expect(service.markAsCompleted).toHaveBeenCalledWith(1, validDto);
    });

    it('should throw InternalServerErrorException for missing userID', async () => {
      const invalidRequest = { user: {} };

      await expect(controller.markSubtopicAsCompleted(validDto, invalidRequest)).rejects.toThrow(
        new InternalServerErrorException('Unexpected error'),
      );
      expect(service.markAsCompleted).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for invalid DTO (null subtopicID)', async () => {
      const invalidDto = { subtopicID: null, isCompleted: true, createdBy: 1, comments: 'Test' } as any;
      const validationPipe = new ValidationPipe({ transform: true, whitelist: true });

      await expect(
        validationPipe.transform(invalidDto, {
          type: 'body',
          metatype: CreateUserSubtopicMappingDto,
        }),
      ).rejects.toThrow(BadRequestException);
      expect(service.markAsCompleted).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException for null DTO', async () => {
      mockUserSubtopicMappingService.markAsCompleted.mockRejectedValue(
        new BadRequestException('userID and subtopicID are required'),
      );

      await expect(controller.markSubtopicAsCompleted(null as any, mockRequest)).rejects.toThrow(
        new InternalServerErrorException('userID and subtopicID are required'),
      );
      expect(service.markAsCompleted).toHaveBeenCalledWith(1, null);
    });

    it('should throw UnauthorizedException if AuthGuard fails', async () => {
      const module: TestingModule = await Test.createTestingModule({
        controllers: [UserSubtopicMappingController],
        providers: [
          {
            provide: UserSubtopicMappingService,
            useValue: mockUserSubtopicMappingService,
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

      controller = module.get<UserSubtopicMappingController>(UserSubtopicMappingController);

      await expect(controller.markSubtopicAsCompleted(validDto, mockRequest)).rejects.toThrow(
        new UnauthorizedException('Unauthorized'),
      );
      expect(service.markAsCompleted).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if PermissionsGuard fails', async () => {
      const module: TestingModule = await Test.createTestingModule({
        controllers: [UserSubtopicMappingController],
        providers: [
          {
            provide: UserSubtopicMappingService,
            useValue: mockUserSubtopicMappingService,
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

      controller = module.get<UserSubtopicMappingController>(UserSubtopicMappingController);

      await expect(controller.markSubtopicAsCompleted(validDto, mockRequest)).rejects.toThrow(
        new UnauthorizedException('Forbidden'),
      );
      expect(service.markAsCompleted).not.toHaveBeenCalled();
    });

    it('should handle concurrent requests correctly', async () => {
      const mockResponse = { message: 'Subtopic completed successfully' };
      mockUserSubtopicMappingService.markAsCompleted.mockResolvedValue(mockResponse);

      const promise1 = controller.markSubtopicAsCompleted(validDto, mockRequest);
      const promise2 = controller.markSubtopicAsCompleted(validDto, mockRequest);

      const [result1, result2] = await Promise.all([promise1, promise2]);

      expect(service.markAsCompleted).toHaveBeenCalledTimes(2);
      expect(service.markAsCompleted).toHaveBeenCalledWith(1, validDto);
      expect(result1).toEqual(mockResponse);
      expect(result2).toEqual(mockResponse);
    });

    it('should handle DTO with missing optional fields', async () => {
      const minimalDto: CreateUserSubtopicMappingDto = {
        subtopicID: 1,
        isCompleted: undefined,
        createdBy: undefined,
        updatedBy: undefined,
        comments: undefined,
      };
      const mockResponse = { message: 'Subtopic completed successfully' };
      mockUserSubtopicMappingService.markAsCompleted.mockResolvedValue(mockResponse);

      const result = await controller.markSubtopicAsCompleted(minimalDto, mockRequest);

      expect(service.markAsCompleted).toHaveBeenCalledWith(1, minimalDto);
      expect(result).toEqual(mockResponse);
    });

    it('should throw BadRequestException for invalid createdBy', async () => {
      const invalidDto = {
        subtopicID: 1,
        isCompleted: true,
        createdBy: -1,
        updatedBy: null,
        comments: 'Test',
      } as any;
      const validationPipe = new ValidationPipe({ transform: true, whitelist: true });

      await expect(
        validationPipe.transform(invalidDto, {
          type: 'body',
          metatype: CreateUserSubtopicMappingDto,
        }),
      ).rejects.toThrow(BadRequestException);
      expect(service.markAsCompleted).not.toHaveBeenCalled();
    });
  });
});