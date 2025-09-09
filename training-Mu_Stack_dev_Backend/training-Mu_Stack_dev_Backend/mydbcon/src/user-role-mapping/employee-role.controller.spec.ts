import { Test, TestingModule } from '@nestjs/testing';
import { EmployeeRoleController } from './employee-role.controller';
import { EmployeeRoleService } from './employee-role.service';
import { InternalServerErrorException, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from 'src/auth/auth.guard';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { UpdateUserRoleMappingDto } from './dto/update-employee-role.dto';
import { ValidationPipe } from '@nestjs/common';

describe('EmployeeRoleController', () => {
  let controller: EmployeeRoleController;
  let service: EmployeeRoleService;

  const mockEmployeeRoleService = {
    update: jest.fn(),
  };

  const mockRequest = {
    user: { userID: 1 },
  };

  const validDto: UpdateUserRoleMappingDto = {
    userID: 2,
    roleID: 3,
    isActive: true,
    updatedBy: 1,
    comments: 'Updated role',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EmployeeRoleController],
      providers: [
        {
          provide: EmployeeRoleService,
          useValue: mockEmployeeRoleService,
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<EmployeeRoleController>(EmployeeRoleController);
    service = module.get<EmployeeRoleService>(EmployeeRoleService);
    jest.clearAllMocks();
  });

  describe('update', () => {
    it('should update role successfully', async () => {
      const mockResponse = { success: true, message: 'Role updated successfully' };
      mockEmployeeRoleService.update.mockResolvedValue(mockResponse);

      const result = await controller.update(mockRequest, validDto);

      expect(service.update).toHaveBeenCalledWith(validDto, 1);
      expect(result).toEqual(mockResponse);
    });

    it('should throw InternalServerErrorException for InternalServerErrorException from service', async () => {
      const error = new InternalServerErrorException('Database error');
      mockEmployeeRoleService.update.mockRejectedValue(error);

      await expect(controller.update(mockRequest, validDto)).rejects.toThrow(
        new InternalServerErrorException(error.message),
      );
      expect(service.update).toHaveBeenCalledWith(validDto, 1);
    });

    it('should throw InternalServerErrorException for unexpected error from service', async () => {
      const error = new Error('Unexpected error');
      mockEmployeeRoleService.update.mockRejectedValue(error);

      await expect(controller.update(mockRequest, validDto)).rejects.toThrow(
        new InternalServerErrorException(error.message),
      );
      expect(service.update).toHaveBeenCalledWith(validDto, 1);
    });

    it('should throw InternalServerErrorException for missing userID', async () => {
      const invalidRequest = { user: {} };

      await expect(controller.update(invalidRequest, validDto)).rejects.toThrow(
        new InternalServerErrorException("Cannot read properties of undefined (reading 'userID')"),
      );
      expect(service.update).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for invalid DTO (missing userID)', async () => {
      const invalidDto = { userID: null, roleID: 3, updatedBy: 1, isActive: true } as any;
      const validationPipe = new ValidationPipe({ transform: true, whitelist: true });

      await expect(
        validationPipe.transform(invalidDto, {
          type: 'body',
          metatype: UpdateUserRoleMappingDto,
        }),
      ).rejects.toThrow(BadRequestException);
      expect(service.update).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for invalid DTO (missing roleID)', async () => {
      const invalidDto = { userID: 2, roleID: null, updatedBy: 1, isActive: true } as any;
      const validationPipe = new ValidationPipe({ transform: true, whitelist: true });

      await expect(
        validationPipe.transform(invalidDto, {
          type: 'body',
          metatype: UpdateUserRoleMappingDto,
        }),
      ).rejects.toThrow(BadRequestException);
      expect(service.update).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for invalid DTO (missing updatedBy)', async () => {
      const invalidDto = { userID: 2, roleID: 3, updatedBy: null, isActive: true } as any;
      const validationPipe = new ValidationPipe({ transform: true, whitelist: true });

      await expect(
        validationPipe.transform(invalidDto, {
          type: 'body',
          metatype: UpdateUserRoleMappingDto,
        }),
      ).rejects.toThrow(BadRequestException);
      expect(service.update).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if AuthGuard fails', async () => {
      const module: TestingModule = await Test.createTestingModule({
        controllers: [EmployeeRoleController],
        providers: [
          {
            provide: EmployeeRoleService,
            useValue: mockEmployeeRoleService,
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

      controller = module.get<EmployeeRoleController>(EmployeeRoleController);

      await expect(controller.update(mockRequest, validDto)).rejects.toThrow(
        new UnauthorizedException('Unauthorized'),
      );
      expect(service.update).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if PermissionsGuard fails', async () => {
      const module: TestingModule = await Test.createTestingModule({
        controllers: [EmployeeRoleController],
        providers: [
          {
            provide: EmployeeRoleService,
            useValue: mockEmployeeRoleService,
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

      controller = module.get<EmployeeRoleController>(EmployeeRoleController);

      await expect(controller.update(mockRequest, validDto)).rejects.toThrow(
        new UnauthorizedException('Forbidden'),
      );
      expect(service.update).not.toHaveBeenCalled();
    });

    it('should handle concurrent requests correctly', async () => {
      const mockResponse = { success: true, message: 'Role updated successfully' };
      mockEmployeeRoleService.update.mockResolvedValue(mockResponse);

      const promise1 = controller.update(mockRequest, validDto);
      const promise2 = controller.update(mockRequest, validDto);

      const [result1, result2] = await Promise.all([promise1, promise2]);

      expect(service.update).toHaveBeenCalledTimes(2);
      expect(service.update).toHaveBeenCalledWith(validDto, 1);
      expect(result1).toEqual(mockResponse);
      expect(result2).toEqual(mockResponse);
    });

    it('should handle DTO with missing optional fields', async () => {
      const minimalDto: UpdateUserRoleMappingDto = {
        userID: 2,
        roleID: 3,
        updatedBy: 1,
        isActive: undefined,
        comments: undefined,
      };
      const mockResponse = { success: true, message: 'Role updated successfully' };
      mockEmployeeRoleService.update.mockResolvedValue(mockResponse);

      const result = await controller.update(mockRequest, minimalDto);

      expect(service.update).toHaveBeenCalledWith(minimalDto, 1);
      expect(result).toEqual(mockResponse);
    });
  });
});