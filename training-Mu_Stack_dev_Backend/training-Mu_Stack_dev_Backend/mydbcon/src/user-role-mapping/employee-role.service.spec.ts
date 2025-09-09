import { Test, TestingModule } from '@nestjs/testing';
import { EmployeeRoleService } from './employee-role.service';
import { Repository } from 'typeorm';
import { UserRoleMapping } from './entity/employee-role.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import { InternalServerErrorException } from '@nestjs/common';
import { UpdateUserRoleMappingDto } from './dto/update-employee-role.dto';

describe('EmployeeRoleService', () => {
  let service: EmployeeRoleService;
  let employeeRoleRepository: Repository<UserRoleMapping>;

  const mockEmployeeRoleRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockExistingMapping = {
    pk_user_role_map_id: 1,
    fk_user_id: 2,
    fk_role_id: 3,
    is_active: true,
    created_by: 1,
    created_date: new Date(),
    updated_by: null,
    updated_date: null,
    comments: null,
  };

  const mockNewMapping = {
    pk_user_role_map_id: 2,
    fk_user_id: 2,
    fk_role_id: 4,
    is_active: true,
    created_by: 1,
    created_date: new Date(),
    updated_by: null,
    updated_date: null,
    comments: null,
  };

  const validDto: UpdateUserRoleMappingDto = {
    userID: 2,
    roleID: 4,
    isActive: true,
    updatedBy: 1,
    comments: 'Updated role',
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmployeeRoleService,
        {
          provide: getRepositoryToken(UserRoleMapping),
          useValue: mockEmployeeRoleRepository,
        },
      ],
    }).compile();

    service = module.get<EmployeeRoleService>(EmployeeRoleService);
    employeeRoleRepository = module.get<Repository<UserRoleMapping>>(
      getRepositoryToken(UserRoleMapping),
    );
  });

  describe('update', () => {
    it('should update existing role mapping', async () => {
      mockEmployeeRoleRepository.findOne.mockResolvedValue(mockExistingMapping);
      mockEmployeeRoleRepository.save.mockResolvedValue({
        ...mockExistingMapping,
        fk_role_id: 4,
        updated_by: 1,
        updated_date: expect.any(Date),
      });

      const result = await service.update(validDto, 1);

      expect(mockEmployeeRoleRepository.findOne).toHaveBeenCalledWith({
        where: { fk_user_id: 2 },
      });
      expect(mockEmployeeRoleRepository.save).toHaveBeenCalledWith({
        ...mockExistingMapping,
        fk_role_id: 4,
        updated_by: 1,
        updated_date: expect.any(Date),
      });
      expect(result).toEqual({
        success: true,
        message: 'Role updated successfully',
      });
    });

    it('should create new role mapping if none exists', async () => {
      mockEmployeeRoleRepository.findOne.mockResolvedValue(null);
      mockEmployeeRoleRepository.create.mockReturnValue(mockNewMapping);
      mockEmployeeRoleRepository.save.mockResolvedValue(mockNewMapping);

      const result = await service.update(validDto, 1);

      expect(mockEmployeeRoleRepository.findOne).toHaveBeenCalledWith({
        where: { fk_user_id: 2 },
      });
      expect(mockEmployeeRoleRepository.create).toHaveBeenCalledWith({
        fk_user_id: 2,
        fk_role_id: 4,
        created_by: 1,
        created_date: expect.any(Date),
        is_active: true,
      });
      expect(mockEmployeeRoleRepository.save).toHaveBeenCalledWith(mockNewMapping);
      expect(result).toEqual({
        success: true,
        message: 'Role assignment created successfully',
      });
    });

    it('should update existing mapping with no roleID change', async () => {
      const sameRoleDto = { ...validDto, roleID: 3 };
      mockEmployeeRoleRepository.findOne.mockResolvedValue(mockExistingMapping);
      mockEmployeeRoleRepository.save.mockResolvedValue({
        ...mockExistingMapping,
        updated_by: 1,
        updated_date: expect.any(Date),
      });

      const result = await service.update(sameRoleDto, 1);

      expect(mockEmployeeRoleRepository.save).toHaveBeenCalledWith({
        ...mockExistingMapping,
        updated_by: 1,
        updated_date: expect.any(Date),
      });
      expect(result).toEqual({
        success: true,
        message: 'Role updated successfully',
      });
    });

    it('should handle missing updatedBy in DTO', async () => {
      const dtoWithoutUpdatedBy = { ...validDto, updatedBy: undefined };
      mockEmployeeRoleRepository.findOne.mockResolvedValue(mockExistingMapping);
      mockEmployeeRoleRepository.save.mockResolvedValue({
        ...mockExistingMapping,
        fk_role_id: 4,
        updated_by: 1,
        updated_date: expect.any(Date),
      });

      const result = await service.update(dtoWithoutUpdatedBy, 1);

      expect(mockEmployeeRoleRepository.save).toHaveBeenCalledWith({
        ...mockExistingMapping,
        fk_role_id: 4,
        updated_by: 1,
        updated_date: expect.any(Date),
      });
      expect(result).toEqual({
        success: true,
        message: 'Role updated successfully',
      });
    });

    it('should throw InternalServerErrorException for repository find error', async () => {
      mockEmployeeRoleRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.update(validDto, 1)).rejects.toThrow(
        new InternalServerErrorException('Database error'),
      );
      expect(mockEmployeeRoleRepository.findOne).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException for repository save error on existing mapping', async () => {
      mockEmployeeRoleRepository.findOne.mockResolvedValue(mockExistingMapping);
      mockEmployeeRoleRepository.save.mockRejectedValue(new Error('Save error'));

      await expect(service.update(validDto, 1)).rejects.toThrow(
        new InternalServerErrorException('Save error'),
      );
      expect(mockEmployeeRoleRepository.save).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException for repository save error on new mapping', async () => {
      mockEmployeeRoleRepository.findOne.mockResolvedValue(null);
      mockEmployeeRoleRepository.create.mockReturnValue(mockNewMapping);
      mockEmployeeRoleRepository.save.mockRejectedValue(new Error('Save error'));

      await expect(service.update(validDto, 1)).rejects.toThrow(
        new InternalServerErrorException('Save error'),
      );
      expect(mockEmployeeRoleRepository.create).toHaveBeenCalled();
      expect(mockEmployeeRoleRepository.save).toHaveBeenCalled();
    });

    it('should handle concurrent updates', async () => {
      mockEmployeeRoleRepository.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(mockExistingMapping);
      mockEmployeeRoleRepository.create.mockReturnValue(mockNewMapping);
      mockEmployeeRoleRepository.save
        .mockResolvedValueOnce(mockNewMapping)
        .mockResolvedValueOnce({ ...mockExistingMapping, fk_role_id: 4, updated_by: 1, updated_date: new Date() });

      const promise1 = service.update(validDto, 1);
      const promise2 = service.update(validDto, 1);

      const [result1, result2] = await Promise.all([promise1, promise2]);

      expect(mockEmployeeRoleRepository.create).toHaveBeenCalledTimes(1);
      expect(mockEmployeeRoleRepository.save).toHaveBeenCalledTimes(2);
      expect(result1).toEqual({ success: true, message: 'Role assignment created successfully' });
      expect(result2).toEqual({ success: true, message: 'Role updated successfully' });
    });

    it('should handle minimal DTO with optional fields', async () => {
      const minimalDto: UpdateUserRoleMappingDto = {
        userID: 2,
        roleID: 4,
        updatedBy: 1,
        isActive: undefined,
        comments: undefined,
      };
      mockEmployeeRoleRepository.findOne.mockResolvedValue(null);
      mockEmployeeRoleRepository.create.mockReturnValue(mockNewMapping);
      mockEmployeeRoleRepository.save.mockResolvedValue(mockNewMapping);

      const result = await service.update(minimalDto, 1);

      expect(mockEmployeeRoleRepository.create).toHaveBeenCalledWith({
        fk_user_id: 2,
        fk_role_id: 4,
        created_by: 1,
        created_date: expect.any(Date),
        is_active: true,
      });
      expect(result).toEqual({
        success: true,
        message: 'Role assignment created successfully',
      });
    });

    it('should handle DTO with isActive false', async () => {
      const inactiveDto = { ...validDto, isActive: false };
      mockEmployeeRoleRepository.findOne.mockResolvedValue(mockExistingMapping);
      mockEmployeeRoleRepository.save.mockResolvedValue({
        ...mockExistingMapping,
        fk_role_id: 4,
        is_active: false,
        updated_by: 1,
        updated_date: expect.any(Date),
      });

      const result = await service.update(inactiveDto, 1);

      expect(mockEmployeeRoleRepository.save).toHaveBeenCalledWith({
        ...mockExistingMapping,
        fk_role_id: 4,
        is_active: false,
        updated_by: 1,
        updated_date: expect.any(Date),
      });
      expect(result).toEqual({
        success: true,
        message: 'Role updated successfully',
      });
    });
  });
});