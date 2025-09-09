import { Test, TestingModule } from '@nestjs/testing';
import { RolesService } from './roles.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RolesLookup } from './entity/roles.entity';
import { RoleFunction } from '../role-function-mapping/entity/role-function.entity';
import { Function } from '../function-lookup/entity/function.entity';
import { ValidationService } from '../validations/validation.service';
import { CreateRoleDto } from './dto/create-roles.dto';
import { UpdateRoleDto } from './dto/update-roles.dto';
import { BadRequestException, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';

describe('RolesService', () => {
  let service: RolesService;
  let rolesRepository: jest.Mocked<Repository<RolesLookup>>;
  let roleFunctionRepository: jest.Mocked<Repository<RoleFunction>>;
  let functionRepository: jest.Mocked<Repository<Function>>;
  let validationService: jest.Mocked<ValidationService>;

  const mockRolesRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
  };

  const mockRoleFunctionRepository = {
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockFunctionRepository = {
    find: jest.fn(),
  };

  const mockValidationService = {
    validateCorrectRoleName: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolesService,
        {
          provide: getRepositoryToken(RolesLookup),
          useValue: mockRolesRepository,
        },
        {
          provide: getRepositoryToken(RoleFunction),
          useValue: mockRoleFunctionRepository,
        },
        {
          provide: getRepositoryToken(Function),
          useValue: mockFunctionRepository,
        },
        {
          provide: ValidationService,
          useValue: mockValidationService,
        },
      ],
    }).compile();

    service = module.get<RolesService>(RolesService);
    rolesRepository = module.get(getRepositoryToken(RolesLookup)) as jest.Mocked<Repository<RolesLookup>>;
    roleFunctionRepository = module.get(getRepositoryToken(RoleFunction)) as jest.Mocked<Repository<RoleFunction>>;
    functionRepository = module.get(getRepositoryToken(Function)) as jest.Mocked<Repository<Function>>;
    validationService = module.get(ValidationService) as jest.Mocked<ValidationService>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createRoleDto: CreateRoleDto = {
      roleName: 'Test Role',
      comments: 'Test comment',
      functionIDs: [1, 2],
    };

    const mockRole = {
      pk_role_id: 1,
      role_name: 'Test Role',
      is_active: true,
      created_by: 1,
      created_date: new Date(),
      comments: 'Test comment',
    };

    it('should create a role successfully with all fields', async () => {
      mockValidationService.validateCorrectRoleName.mockReturnValue({ valid: true, message: '' });
      mockFunctionRepository.find.mockResolvedValue([{ pk_function_id: 1 }, { pk_function_id: 2 }]);
      mockRolesRepository.findOne.mockResolvedValue(null);
      mockRolesRepository.find.mockResolvedValue([]);
      mockRolesRepository.create.mockReturnValue(mockRole);
      mockRolesRepository.save.mockResolvedValue(mockRole);
      mockRoleFunctionRepository.create.mockReturnValue({} as any);
      mockRoleFunctionRepository.save.mockResolvedValue([] as any);

      const result = await service.create(createRoleDto, 1);

      expect(validationService.validateCorrectRoleName).toHaveBeenCalledWith('Test Role');
      expect(functionRepository.find).toHaveBeenCalled();
      expect(rolesRepository.findOne).toHaveBeenCalledWith({ where: { role_name: 'Test Role' } });
      expect(rolesRepository.find).toHaveBeenCalledWith({ relations: ['roleFunction'] });
      expect(rolesRepository.create).toHaveBeenCalledWith({
        role_name: 'Test Role',
        is_active: true,
        created_by: 1,
        created_date: expect.any(Date),
        comments: 'Test comment',
      });
      expect(rolesRepository.save).toHaveBeenCalledWith(mockRole);
      expect(roleFunctionRepository.save).toHaveBeenCalled();
      expect(result).toEqual({
        message: 'New Role Test Role created and mapped with 2 functionalities.',
      });
    });

    it('should create a role without functionIDs', async () => {
      const minimalDto: CreateRoleDto = { roleName: 'Minimal Role', comments: 'Comment' };
      mockValidationService.validateCorrectRoleName.mockReturnValue({ valid: true, message: '' });
      mockFunctionRepository.find.mockResolvedValue([]);
      mockRolesRepository.findOne.mockResolvedValue(null);
      mockRolesRepository.find.mockResolvedValue([]);
      mockRolesRepository.create.mockReturnValue(mockRole);
      mockRolesRepository.save.mockResolvedValue(mockRole);

      const result = await service.create(minimalDto, 1);

      expect(functionRepository.find).toHaveBeenCalled();
      expect(roleFunctionRepository.save).not.toHaveBeenCalled();
      expect(result).toEqual({
        message: 'New Role Test Role created and mapped with 0 functionalities.',
      });
    });

    it('should throw BadRequestException for invalid role name', async () => {
      mockValidationService.validateCorrectRoleName.mockReturnValue({
        valid: false,
        message: 'Invalid role name',
      });

      await expect(service.create(createRoleDto, 1)).rejects.toThrow(BadRequestException);
      expect(validationService.validateCorrectRoleName).toHaveBeenCalledWith('Test Role');
    });

    it('should throw BadRequestException for duplicate role name', async () => {
      mockValidationService.validateCorrectRoleName.mockReturnValue({ valid: true, message: '' });
      mockRolesRepository.findOne.mockResolvedValue({ pk_role_id: 1 } as any);

      await expect(service.create(createRoleDto, 1)).rejects.toThrow(BadRequestException);
      expect(rolesRepository.findOne).toHaveBeenCalledWith({ where: { role_name: 'Test Role' } });
    });

    it('should throw BadRequestException for invalid functionIDs', async () => {
      mockValidationService.validateCorrectRoleName.mockReturnValue({ valid: true, message: '' });
      mockFunctionRepository.find.mockResolvedValue([{ pk_function_id: 1 }]);
      mockRolesRepository.findOne.mockResolvedValue(null);

      await expect(service.create(createRoleDto, 1)).rejects.toThrow(BadRequestException);
      expect(functionRepository.find).toHaveBeenCalled();
    });

    it('should throw BadRequestException for duplicate functionalities', async () => {
      mockValidationService.validateCorrectRoleName.mockReturnValue({ valid: true, message: '' });
      mockFunctionRepository.find.mockResolvedValue([{ pk_function_id: 1 }, { pk_function_id: 2 }]);
      mockRolesRepository.findOne.mockResolvedValue(null);
      mockRolesRepository.find.mockResolvedValue([
        {
          role_name: 'Existing Role',
          roleFunction: [{ fk_function_id: 1, is_active: true }, { fk_function_id: 2, is_active: true }],
        },
      ]);

      await expect(service.create(createRoleDto, 1)).rejects.toThrow(BadRequestException);
      expect(rolesRepository.find).toHaveBeenCalledWith({ relations: ['roleFunction'] });
    });

    it('should throw InternalServerErrorException for generic error', async () => {
      mockValidationService.validateCorrectRoleName.mockReturnValue({ valid: true, message: '' });
      mockFunctionRepository.find.mockRejectedValue(new Error('Database error'));

      await expect(service.create(createRoleDto, 1)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('findAll', () => {
    const mockRoles = [
      { pk_role_id: 1, role_name: 'Role 1', is_active: true, created_date: new Date(), updated_date: new Date() },
    ];

    it('should retrieve all roles successfully', async () => {
      mockRolesRepository.find.mockResolvedValue(mockRoles);
      mockRoleFunctionRepository.find.mockResolvedValue([
        { function: { pk_function_id: 1, function_name: 'Func 1', is_active: true } },
      ]);

      const result = await service.findAll();

      expect(rolesRepository.find).toHaveBeenCalled();
      expect(roleFunctionRepository.find).toHaveBeenCalledWith({ where: { fk_role_id: 1 }, relations: ['function'] });
      expect(result).toEqual([
        {
          roleID: 1,
          roleName: 'Role 1',
          isActive: true,
          createdDate: expect.any(Date),
          updatedDate: expect.any(Date),
          functions: [{ functionID: 1, functionName: 'Func 1' }],
        },
      ]);
    });

    it('should throw NotFoundException when no roles found', async () => {
      mockRolesRepository.find.mockResolvedValue([]);

      await expect(service.findAll()).rejects.toThrow(NotFoundException);
      expect(rolesRepository.find).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException for generic error', async () => {
      mockRolesRepository.find.mockRejectedValue(new Error('Database error'));

      await expect(service.findAll()).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('findOne', () => {
    const mockRole = {
      pk_role_id: 1,
      role_name: 'Role 1',
      is_active: true,
      comments: 'Comment',
    };

    it('should retrieve a single role successfully', async () => {
      mockRolesRepository.findOne.mockResolvedValue(mockRole as any);
      mockRoleFunctionRepository.find.mockResolvedValue([
        { function: { pk_function_id: 1, function_name: 'Func 1', is_active: true } },
      ]);

      const result = await service.findOne(1);

      expect(rolesRepository.findOne).toHaveBeenCalledWith({ where: { pk_role_id: 1 } });
      expect(roleFunctionRepository.find).toHaveBeenCalledWith({ where: { fk_role_id: 1 }, relations: ['function'] });
      expect(result).toEqual({
        roleID: 1,
        roleName: 'Role 1',
        isActive: true,
        comments: 'Comment',
        functions: [{ functionID: 1, functionName: 'Func 1' }],
      });
    });

    it('should throw NotFoundException when role not found', async () => {
      mockRolesRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(1)).rejects.toThrow(NotFoundException);
      expect(rolesRepository.findOne).toHaveBeenCalledWith({ where: { pk_role_id: 1 } });
    });

    it('should throw InternalServerErrorException for generic error', async () => {
      mockRolesRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.findOne(1)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('update', () => {
    const updateRoleDto: UpdateRoleDto = {
      roleID: 1,
      roleName: 'Updated Role',
      comments: 'Updated comment',
      functionIDs: [3, 4],
    };

    const mockRole = {
      pk_role_id: 1,
      role_name: 'Role 1',
      is_active: true,
    };

    it('should update a role successfully with all fields', async () => {
      mockValidationService.validateCorrectRoleName.mockReturnValue({ valid: true, message: '' });
      mockRolesRepository.findOne.mockResolvedValue(mockRole as any);
      mockRolesRepository.save.mockResolvedValue(mockRole as any);
      mockRoleFunctionRepository.find.mockResolvedValue([{ fk_function_id: 1 }]);
      mockRoleFunctionRepository.save.mockResolvedValue([] as any);

      const result = await service.update(1, updateRoleDto, 1);

      expect(validationService.validateCorrectRoleName).toHaveBeenCalledWith('Updated Role');
      expect(rolesRepository.findOne).toHaveBeenCalledWith({ where: { pk_role_id: 1 } });
      expect(rolesRepository.save).toHaveBeenCalledWith(expect.objectContaining({
        role_name: 'Updated Role',
        comments: 'Updated comment',
        updated_date: expect.any(Date),
      }));
      expect(roleFunctionRepository.find).toHaveBeenCalledWith({ where: { fk_role_id: 1 } });
      expect(roleFunctionRepository.save).toHaveBeenCalled();
      expect(result).toEqual({ message: 'Role updated successfully' });
    });

    it('should update a role with minimal fields', async () => {
      const minimalDto: UpdateRoleDto = {
        roleID: 1,
        roleName: '',
        comments: ''
      };
      mockRolesRepository.findOne.mockResolvedValue(mockRole as any);
      mockRolesRepository.save.mockResolvedValue(mockRole as any);

      const result = await service.update(1, minimalDto, 1);

      expect(validationService.validateCorrectRoleName).not.toHaveBeenCalled();
      expect(rolesRepository.save).toHaveBeenCalledWith(expect.objectContaining({
        updated_date: expect.any(Date),
      }));
      expect(roleFunctionRepository.find).not.toHaveBeenCalled();
      expect(result).toEqual({ message: 'Role updated successfully' });
    });

    it('should throw NotFoundException when role not found', async () => {
      mockValidationService.validateCorrectRoleName.mockReturnValue({ valid: true, message: '' });
      mockRolesRepository.findOne.mockResolvedValue(null);

      await expect(service.update(1, updateRoleDto, 1)).rejects.toThrow(NotFoundException);
      expect(rolesRepository.findOne).toHaveBeenCalledWith({ where: { pk_role_id: 1 } });
    });

    it('should throw BadRequestException for empty role name', async () => {
      const invalidDto: UpdateRoleDto = {
        roleID: 1, roleName: '',
        comments: ''
      };
      await expect(service.update(1, invalidDto, 1)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for invalid role name', async () => {
      mockValidationService.validateCorrectRoleName.mockReturnValue({
        valid: false,
        message: 'Invalid role name',
      });

      await expect(service.update(1, updateRoleDto, 1)).rejects.toThrow(BadRequestException);
      expect(validationService.validateCorrectRoleName).toHaveBeenCalledWith('Updated Role');
    });

    it('should throw InternalServerErrorException for generic error', async () => {
      mockValidationService.validateCorrectRoleName.mockReturnValue({ valid: true, message: '' });
      mockRolesRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.update(1, updateRoleDto, 1)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('delete', () => {
    const mockRole = {
      pk_role_id: 1,
      role_name: 'Test Role',
      is_active: false,
    };

    it('should activate a role successfully', async () => {
      mockRolesRepository.findOne.mockResolvedValue(mockRole as any);
      mockRolesRepository.update.mockResolvedValue({ affected: 1 } as any);

      const result = await service.delete(1);

      expect(rolesRepository.findOne).toHaveBeenCalledWith({ where: { pk_role_id: 1 } });
      expect(rolesRepository.update).toHaveBeenCalledWith(
        { pk_role_id: 1 },
        { is_active: true, comments: null },
      );
      expect(result).toEqual({ message: 'The role Test Role is successfully activated' });
    });

    it('should deactivate a role successfully with comments', async () => {
      mockRole.is_active = true;
      mockRolesRepository.findOne.mockResolvedValue(mockRole as any);
      mockRolesRepository.update.mockResolvedValue({ affected: 1 } as any);

      const result = await service.delete(1, 'Deactivation reason');

      expect(rolesRepository.update).toHaveBeenCalledWith(
        { pk_role_id: 1 },
        { is_active: false, comments: 'Deactivation reason' },
      );
      expect(result).toEqual({ message: 'The role Test Role is successfully deactivated' });
    });

    it('should throw NotFoundException when role not found', async () => {
      mockRolesRepository.findOne.mockResolvedValue(null);

      await expect(service.delete(1)).rejects.toThrow(NotFoundException);
      expect(rolesRepository.findOne).toHaveBeenCalledWith({ where: { pk_role_id: 1 } });
    });

    it('should throw BadRequestException for missing comments during deactivation', async () => {
      mockRole.is_active = true;
      mockRolesRepository.findOne.mockResolvedValue(mockRole as any);

      await expect(service.delete(1)).rejects.toThrow(BadRequestException);
      expect(rolesRepository.findOne).toHaveBeenCalledWith({ where: { pk_role_id: 1 } });
    });

    it('should return failure message when no rows affected', async () => {
      mockRolesRepository.findOne.mockResolvedValue(mockRole as any);
      mockRolesRepository.update.mockResolvedValue({ affected: 0 } as any);

      const result = await service.delete(1);

      expect(rolesRepository.update).toHaveBeenCalled();
      expect(result).toEqual({ message: 'Failed to update role status' });
    });

    it('should throw InternalServerErrorException for generic error', async () => {
      mockRolesRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.delete(1)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('private methods', () => {
    describe('validateRoleCreationName', () => {
      it('should throw BadRequestException for invalid role name', async () => {
        mockValidationService.validateCorrectRoleName.mockReturnValue({
          valid: false,
          message: 'Invalid role name',
        });

        await expect(service['validateRoleCreationName']('Invalid')).rejects.toThrow(BadRequestException);
      });

      it('should pass for valid role name', async () => {
        mockValidationService.validateCorrectRoleName.mockReturnValue({ valid: true, message: '' });

        await expect(service['validateRoleCreationName']('Valid')).resolves.toBeUndefined();
      });
    });

    describe('validateFunctionIDs', () => {
      it('should throw BadRequestException for empty functionIDs', async () => {
        await expect(service['validateFunctionIDs']([])).rejects.toThrow(BadRequestException);
      });

      it('should throw BadRequestException for invalid functionIDs', async () => {
        mockFunctionRepository.find.mockResolvedValue([{ pk_function_id: 1 }]);

        await expect(service['validateFunctionIDs']([1, 2])).rejects.toThrow(BadRequestException);
      });

      it('should return valid functionIDs', async () => {
        mockFunctionRepository.find.mockResolvedValue([{ pk_function_id: 1 }, { pk_function_id: 2 }]);

        const result = await service['validateFunctionIDs']([1, 2]);

        expect(result).toEqual([1, 2]);
      });
    });

    describe('checkDuplicateRoleName', () => {
      it('should throw BadRequestException for duplicate role name', async () => {
        mockRolesRepository.findOne.mockResolvedValue({ pk_role_id: 1 } as any);

        await expect(service['checkDuplicateRoleName']('Duplicate')).rejects.toThrow(BadRequestException);
      });

      it('should pass for non-duplicate role name', async () => {
        mockRolesRepository.findOne.mockResolvedValue(null);

        await expect(service['checkDuplicateRoleName']('Unique')).resolves.toBeUndefined();
      });
    });

    describe('checkForDuplicateFunctionalities', () => {
      it('should throw BadRequestException for duplicate functionalities', async () => {
        mockRolesRepository.find.mockResolvedValue([
          {
            role_name: 'Existing',
            roleFunction: [{ fk_function_id: 1, is_active: true }, { fk_function_id: 2, is_active: true }],
          },
        ]);

        await expect(service['checkForDuplicateFunctionalities']('New Role', [1, 2])).rejects.toThrow(
          BadRequestException,
        );
      });

      it('should pass for unique functionalities', async () => {
        mockRolesRepository.find.mockResolvedValue([
          {
            role_name: 'Existing',
            roleFunction: [{ fk_function_id: 3, is_active: true }],
          },
        ]);

        await expect(service['checkForDuplicateFunctionalities']('New Role', [1, 2])).resolves.toBeUndefined();
      });
    });

    describe('createRole', () => {
      it('should create a role with comments', async () => {
        const dto: CreateRoleDto = { roleName: 'Role', comments: 'Comment' };
        mockRolesRepository.create.mockReturnValue({} as any);
        mockRolesRepository.save.mockResolvedValue({ pk_role_id: 1 } as any);

        await service['createRole'](dto, 1);

        expect(rolesRepository.create).toHaveBeenCalledWith({
          role_name: 'Role',
          is_active: true,
          created_by: 1,
          created_date: expect.any(Date),
          comments: 'Comment',
        });
      });

      it('should create a role without comments', async () => {
        const dto: CreateRoleDto = {
          roleName: 'Role',
          comments: ''
        };
        mockRolesRepository.create.mockReturnValue({} as any);
        mockRolesRepository.save.mockResolvedValue({ pk_role_id: 1 } as any);

        await service['createRole'](dto, 1);

        expect(rolesRepository.create).toHaveBeenCalledWith({
          role_name: 'Role',
          is_active: true,
          created_by: 1,
          created_date: expect.any(Date),
          comments: undefined,
        });
      });
    });

    describe('mapFunctionsToRole', () => {
      it('should map functions to role', async () => {
        mockRoleFunctionRepository.create.mockReturnValue({} as any);
        mockRoleFunctionRepository.save.mockResolvedValue([] as any);

        await service['mapFunctionsToRole'](1, [1, 2], 1);

        expect(roleFunctionRepository.create).toHaveBeenCalledTimes(2);
        expect(roleFunctionRepository.save).toHaveBeenCalled();
      });
    });

    describe('areFunctionIdSetsEqual', () => {
      it('should return true for equal sets', () => {
        const result = service['areFunctionIdSetsEqual']([1, 2], [2, 1]);
        expect(result).toBe(true);
      });

      it('should return false for unequal sets', () => {
        const result = service['areFunctionIdSetsEqual']([1, 2], [1, 3]);
        expect(result).toBe(false);
      });

      it('should return false for different lengths', () => {
        const result = service['areFunctionIdSetsEqual']([1, 2], [1]);
        expect(result).toBe(false);
      });
    });

    describe('validateRoleName', () => {
      it('should throw BadRequestException for empty role name', async () => {
        await expect(service['validateRoleName']('')).rejects.toThrow(BadRequestException);
      });

      it('should throw BadRequestException for invalid role name', async () => {
        mockValidationService.validateCorrectRoleName.mockReturnValue({
          valid: false,
          message: 'Invalid role name',
        });

        await expect(service['validateRoleName']('Invalid')).rejects.toThrow(BadRequestException);
      });

      it('should pass for valid role name', async () => {
        mockValidationService.validateCorrectRoleName.mockReturnValue({ valid: true, message: '' });

        await expect(service['validateRoleName']('Valid')).resolves.toBeUndefined();
      });

      it('should pass for undefined role name', async () => {
        await expect(service['validateRoleName'](undefined)).resolves.toBeUndefined();
      });
    });

    describe('updateRoleFields', () => {
      it('should update role fields', () => {
        const role = { role_name: 'Old', comments: 'Old' } as RolesLookup;
        const dto: UpdateRoleDto = { roleID: 1, roleName: 'New', comments: 'New' };

        service['updateRoleFields'](role, dto);

        expect(role).toEqual(expect.objectContaining({
          role_name: 'New',
          comments: 'New',
          updated_date: expect.any(Date),
        }));
      });

      it('should not update undefined fields', () => {
        const role = { role_name: 'Old', comments: 'Old' } as RolesLookup;
        const dto: UpdateRoleDto = {
          roleID: 1,
          roleName: '',
          comments: ''
        };

        service['updateRoleFields'](role, dto);

        expect(role).toEqual(expect.objectContaining({
          role_name: 'Old',
          comments: 'Old',
          updated_date: expect.any(Date),
        }));
      });
    });

    describe('updateRoleFunctions', () => {
      it('should update role functions with new mappings', async () => {
        mockRoleFunctionRepository.find.mockResolvedValue([{ fk_function_id: 1 }]);
        mockRoleFunctionRepository.save.mockResolvedValue([] as any);

        await service['updateRoleFunctions'](1, [2, 3], 1);

        expect(roleFunctionRepository.find).toHaveBeenCalledWith({ where: { fk_role_id: 1 } });
        expect(roleFunctionRepository.save).toHaveBeenCalledWith([
          { fk_role_id: 1, fk_function_id: 2, created_date: expect.any(Date), created_by: 1, comments: null },
          { fk_role_id: 1, fk_function_id: 3, created_date: expect.any(Date), created_by: 1, comments: null },
        ]);
      });

      it('should skip update if no new functionIDs', async () => {
        mockRoleFunctionRepository.find.mockResolvedValue([{ fk_function_id: 1 }]);

        await service['updateRoleFunctions'](1, [1], 1);

        expect(roleFunctionRepository.save).not.toHaveBeenCalled();
      });

      it('should skip update if functionIDs undefined', async () => {
        await service['updateRoleFunctions'](1, undefined, 1);

        expect(roleFunctionRepository.find).not.toHaveBeenCalled();
      });
    });
  });
});