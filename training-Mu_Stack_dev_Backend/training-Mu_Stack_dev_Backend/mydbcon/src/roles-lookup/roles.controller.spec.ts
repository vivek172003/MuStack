import { Test, TestingModule } from '@nestjs/testing';
import { RolesController } from './roles.controller';
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dto/create-roles.dto';
import { UpdateRoleDto } from './dto/update-roles.dto';
import { BadRequestException, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';

describe('RolesController', () => {
  let controller: RolesController;
  let rolesService: jest.Mocked<RolesService>;

  const mockRolesService = {
    create: jest.fn(),
    findAll: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockRequest = {
    user: {
      userID: 1,
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RolesController],
      providers: [
        {
          provide: RolesService,
          useValue: mockRolesService,
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<RolesController>(RolesController);
    rolesService = module.get(RolesService) as jest.Mocked<RolesService>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    const createRoleDto: CreateRoleDto = {
      roleName: 'Test Role',
      comments: 'Test comment',
      functionIDs: [1, 2],
    };

    it('should create a role successfully with all fields', async () => {
      const result = { message: 'New Role Test Role created and mapped with 2 functionalities.' };
      mockRolesService.create.mockResolvedValue(result);

      const response = await controller.create(mockRequest, createRoleDto);

      expect(rolesService.create).toHaveBeenCalledWith(createRoleDto, mockRequest.user.userID);
      expect(response).toEqual(result);
    });

    it('should create a role successfully without optional fields', async () => {
      const minimalDto: CreateRoleDto = {
        roleName: 'Minimal Role',
        comments: ''
      };
      const result = { message: 'New Role Minimal Role created and mapped with 0 functionalities.' };
      mockRolesService.create.mockResolvedValue(result);

      const response = await controller.create(mockRequest, minimalDto);

      expect(rolesService.create).toHaveBeenCalledWith(minimalDto, mockRequest.user.userID);
      expect(response).toEqual(result);
    });

    it('should throw BadRequestException for invalid role name', async () => {
      mockRolesService.create.mockRejectedValue(new BadRequestException('Role name already exists'));

      await expect(controller.create(mockRequest, createRoleDto)).rejects.toThrow(BadRequestException);
      expect(rolesService.create).toHaveBeenCalledWith(createRoleDto, mockRequest.user.userID);
    });

    it('should throw InternalServerErrorException for generic error', async () => {
      mockRolesService.create.mockRejectedValue(new Error('Database error'));

      await expect(controller.create(mockRequest, createRoleDto)).rejects.toThrow(
        InternalServerErrorException,
      );
      expect(rolesService.create).toHaveBeenCalledWith(createRoleDto, mockRequest.user.userID);
    });
  });

  describe('findAll', () => {
    const mockRoles = [
      { roleID: 1, roleName: 'Role 1', isActive: true, functions: [] },
      { roleID: 2, roleName: 'Role 2', isActive: false, functions: [] },
    ];

    it('should retrieve all roles successfully', async () => {
      mockRolesService.findAll.mockResolvedValue(mockRoles);

      const response = await controller.findAll(mockRequest);

      expect(rolesService.findAll).toHaveBeenCalled();
      expect(response).toEqual(mockRoles);
    });

    it('should throw NotFoundException when no roles found', async () => {
      mockRolesService.findAll.mockRejectedValue(new NotFoundException('Roles Not Found'));

      await expect(controller.findAll(mockRequest)).rejects.toThrow(NotFoundException);
      expect(rolesService.findAll).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException for generic error', async () => {
      mockRolesService.findAll.mockRejectedValue(new Error('Database error'));

      await expect(controller.findAll(mockRequest)).rejects.toThrow(InternalServerErrorException);
      expect(rolesService.findAll).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const updateRoleDto: UpdateRoleDto = {
      roleID: 1,
      roleName: 'Updated Role',
      comments: 'Updated comment',
      functionIDs: [3, 4],
    };

    it('should update a role successfully with all fields', async () => {
      const result = { message: 'Role updated successfully' };
      mockRolesService.update.mockResolvedValue(result);

      const response = await controller.update(mockRequest, updateRoleDto);

      expect(rolesService.update).toHaveBeenCalledWith(
        updateRoleDto.roleID,
        updateRoleDto,
        mockRequest.user.userID,
      );
      expect(response).toEqual(result);
    });

    it('should update a role successfully with minimal fields', async () => {
      const minimalDto: UpdateRoleDto = {
        roleID: 1,
        roleName: '',
        comments: ''
      };
      const result = { message: 'Role updated successfully' };
      mockRolesService.update.mockResolvedValue(result);

      const response = await controller.update(mockRequest, minimalDto);

      expect(rolesService.update).toHaveBeenCalledWith(
        minimalDto.roleID,
        minimalDto,
        mockRequest.user.userID,
      );
      expect(response).toEqual(result);
    });

    it('should throw NotFoundException when role not found', async () => {
      mockRolesService.update.mockRejectedValue(new NotFoundException('Role with ID 1 not found'));

      await expect(controller.update(mockRequest, updateRoleDto)).rejects.toThrow(NotFoundException);
      expect(rolesService.update).toHaveBeenCalledWith(
        updateRoleDto.roleID,
        updateRoleDto,
        mockRequest.user.userID,
      );
    });

    it('should throw BadRequestException for invalid role name', async () => {
      mockRolesService.update.mockRejectedValue(new BadRequestException('Invalid role name'));

      await expect(controller.update(mockRequest, updateRoleDto)).rejects.toThrow(BadRequestException);
      expect(rolesService.update).toHaveBeenCalledWith(
        updateRoleDto.roleID,
        updateRoleDto,
        mockRequest.user.userID,
      );
    });

    it('should throw InternalServerErrorException for generic error', async () => {
      mockRolesService.update.mockRejectedValue(new Error('Database error'));

      await expect(controller.update(mockRequest, updateRoleDto)).rejects.toThrow(
        InternalServerErrorException,
      );
      expect(rolesService.update).toHaveBeenCalledWith(
        updateRoleDto.roleID,
        updateRoleDto,
        mockRequest.user.userID,
      );
    });
  });

  describe('delete', () => {
    const updateRoleDto: UpdateRoleDto = {
      roleID: 1,
      comments: 'Deactivation reason',
      roleName: ''
    };

    it('should activate a role successfully', async () => {
      const result = { message: 'The role Test Role is successfully activated' };
      mockRolesService.delete.mockResolvedValue(result);

      const response = await controller.delete(mockRequest, {
        roleID: 1,
        roleName: '',
        comments: ''
      });

      expect(rolesService.delete).toHaveBeenCalledWith(1, undefined);
      expect(response).toEqual(result);
    });

    it('should deactivate a role successfully with comments', async () => {
      const result = { message: 'The role Test Role is successfully deactivated' };
      mockRolesService.delete.mockResolvedValue(result);

      const response = await controller.delete(mockRequest, updateRoleDto);

      expect(rolesService.delete).toHaveBeenCalledWith(1, 'Deactivation reason');
      expect(response).toEqual(result);
    });

    it('should throw NotFoundException when role not found', async () => {
      mockRolesService.delete.mockRejectedValue(new NotFoundException('Role Not Found'));

      await expect(controller.delete(mockRequest, updateRoleDto)).rejects.toThrow(NotFoundException);
      expect(rolesService.delete).toHaveBeenCalledWith(1, 'Deactivation reason');
    });

    it('should throw BadRequestException for missing comments during deactivation', async () => {
      mockRolesService.delete.mockRejectedValue(
        new BadRequestException('Reason for deactivation is required.'),
      );

      await expect(controller.delete(mockRequest, {
        roleID: 1,
        roleName: '',
        comments: ''
      })).rejects.toThrow(BadRequestException);
      expect(rolesService.delete).toHaveBeenCalledWith(1, undefined);
    });

    it('should throw InternalServerErrorException for generic error', async () => {
      mockRolesService.delete.mockRejectedValue(new Error('Database error'));

      await expect(controller.delete(mockRequest, updateRoleDto)).rejects.toThrow(
        InternalServerErrorException,
      );
      expect(rolesService.delete).toHaveBeenCalledWith(1, 'Deactivation reason');
    });
  });
});