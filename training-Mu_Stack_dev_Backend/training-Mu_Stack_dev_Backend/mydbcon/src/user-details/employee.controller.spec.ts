import { Test, TestingModule } from '@nestjs/testing';
import { EmployeeController } from './employee.controller';
import { EmployeeService } from './employee.service';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { AuthGuard } from 'src/auth/auth.guard';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { NotFoundException, InternalServerErrorException } from '@nestjs/common';

describe('EmployeeController', () => {
  let controller: EmployeeController;
  let employeeService: EmployeeService;

  const mockEmployeeService = {
    findAll: jest.fn(),
    filterByRole: jest.fn(),
    filterByStatus: jest.fn(),
    searchUsers: jest.fn(),
    changePassword: jest.fn(),
    toggleStatus: jest.fn(),
  };

  const mockRequest = {
    user: { userID: 1 },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EmployeeController],
      providers: [
        {
          provide: EmployeeService,
          useValue: mockEmployeeService,
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .compile();

    controller = module.get<EmployeeController>(EmployeeController);
    employeeService = module.get<EmployeeService>(EmployeeService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('should call findAll when no query params are provided', async () => {
      const result = {
        statusMessage: 'Success',
        responseBody: [],
        pagination: { totalCount: 0, currentPage: 1, pageSize: 10, totalPages: 0 },
      };
      mockEmployeeService.findAll.mockResolvedValue(result);

      const response = await controller.findAll(mockRequest, undefined, undefined, undefined, undefined, 1, 10);

      expect(mockEmployeeService.findAll).toHaveBeenCalledWith(1, 10);
      expect(response).toEqual(result);
    });

    it('should call filterByRole when roleType is provided', async () => {
      const result = {
        statusMessage: 'Success',
        responseBody: [],
        pagination: { totalCount: 0, currentPage: 1, pageSize: 10, totalPages: 0 },
      };
      mockEmployeeService.filterByRole.mockResolvedValue(result);

      const response = await controller.findAll(mockRequest, 1, undefined, undefined, undefined, 1, 10);

      expect(mockEmployeeService.filterByRole).toHaveBeenCalledWith(1, 1, 10);
      expect(response).toEqual(result);
    });

    it('should call filterByStatus when statusType is provided', async () => {
      const result = {
        statusMessage: 'Success',
        responseBody: [],
        pagination: { totalCount: 0, currentPage: 1, pageSize: 10, totalPages: 0 },
      };
      mockEmployeeService.filterByStatus.mockResolvedValue(result);

      const response = await controller.findAll(mockRequest, undefined, 'Active', undefined, undefined, 1, 10);

      expect(mockEmployeeService.filterByStatus).toHaveBeenCalledWith(true, 1, 10);
      expect(response).toEqual(result);
    });

    it('should call filterByStatus with false when statusType is Inactive', async () => {
      const result = {
        statusMessage: 'Success',
        responseBody: [],
        pagination: { totalCount: 0, currentPage: 1, pageSize: 10, totalPages: 0 },
      };
      mockEmployeeService.filterByStatus.mockResolvedValue(result);

      const response = await controller.findAll(mockRequest, undefined, 'Inactive', undefined, undefined, 1, 10);

      expect(mockEmployeeService.filterByStatus).toHaveBeenCalledWith(false, 1, 10);
      expect(response).toEqual(result);
    });

    it('should call filterByRole and filterByStatus when both roleType and statusType are provided', async () => {
      const roleResult = {
        statusMessage: 'Success',
        responseBody: [{ userID: 1, employeeName: 'John' }],
        pagination: { totalCount: 1, currentPage: 1, pageSize: 10, totalPages: 1 },
      };
      const statusResult = {
        statusMessage: 'Success',
        responseBody: [{ userID: 1, employeeName: 'John' }],
        pagination: { totalCount: 1, currentPage: 1, pageSize: 10, totalPages: 1 },
      };
      mockEmployeeService.filterByRole.mockResolvedValue(roleResult);
      mockEmployeeService.filterByStatus.mockResolvedValue(statusResult);

      const response = await controller.findAll(mockRequest, 1, 'Active', undefined, undefined, 1, 10);

      expect(mockEmployeeService.filterByRole).toHaveBeenCalledWith(1, 1, 10);
      expect(mockEmployeeService.filterByStatus).toHaveBeenCalledWith(true, 1, 10);
      expect(response).toEqual({
        statusMessage: 'Success',
        responseBody: [{ userID: 1, employeeName: 'John' }],
        pagination: { totalCount: 1, currentPage: 1, pageSize: 10, totalPages: 1 },
      });
    });

    it('should call searchUsers when name is provided', async () => {
      const result = {
        statusMessage: 'Success',
        responseBody: [],
        pagination: { totalCount: 0, currentPage: 1, pageSize: 10, totalPages: 0 },
      };
      mockEmployeeService.searchUsers.mockResolvedValue(result);

      const response = await controller.findAll(mockRequest, undefined, undefined, 'John', undefined, 1, 10);

      expect(mockEmployeeService.searchUsers).toHaveBeenCalledWith({
        name: 'John',
        employeeID: undefined,
        page: 1,
        limit: 10,
      });
      expect(response).toEqual(result);
    });

    it('should call searchUsers when employeeID is provided', async () => {
      const result = {
        statusMessage: 'Success',
        responseBody: [],
        pagination: { totalCount: 0, currentPage: 1, pageSize: 10, totalPages: 0 },
      };
      mockEmployeeService.searchUsers.mockResolvedValue(result);

      const response = await controller.findAll(mockRequest, undefined, undefined, undefined, 'EMP001', 1, 10);

      expect(mockEmployeeService.searchUsers).toHaveBeenCalledWith({
        name: undefined,
        employeeID: 'EMP001',
        page: 1,
        limit: 10,
      });
      expect(response).toEqual(result);
    });

    it('should throw error when service throws an error', async () => {
      mockEmployeeService.findAll.mockRejectedValue(new InternalServerErrorException('Error'));

      await expect(controller.findAll(mockRequest, undefined, undefined, undefined, undefined, 1, 10)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('changePassword', () => {
    it('should call changePassword with correct DTO', async () => {
      const dto: UpdateEmployeeDto = {
        email: 'test@example.com',
        password: 'oldPassword',
        newPassword: 'newPassword',
      };
      const result = { message: 'password Successfully Changed!!' };
      mockEmployeeService.changePassword.mockResolvedValue(result);

      const response = await controller.changePassword(dto);

      expect(mockEmployeeService.changePassword).toHaveBeenCalledWith(dto);
      expect(response).toEqual(result);
    });

    it('should throw error when service throws an error', async () => {
      const dto: UpdateEmployeeDto = {
        email: 'test@example.com',
        password: 'oldPassword',
        newPassword: 'newPassword',
      };
      mockEmployeeService.changePassword.mockRejectedValue(new InternalServerErrorException('Error'));

      await expect(controller.changePassword(dto)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('toggleStatus', () => {
    it('should call toggleStatus with correct parameters', async () => {
      const dto: UpdateEmployeeDto = { userID: 1, comments: 'Test comment' };
      const result = { message: 'User deactivated successfully' };
      mockEmployeeService.toggleStatus.mockResolvedValue(result);

      const response = await controller.toggleStatus(mockRequest, dto);

      expect(mockEmployeeService.toggleStatus).toHaveBeenCalledWith(1, 1, 'Test comment');
      expect(response).toEqual(result);
    });

    it('should throw NotFoundException when userID is undefined', async () => {
      const dto: UpdateEmployeeDto = { comments: 'Test comment' };

      await expect(controller.toggleStatus(mockRequest, dto)).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when userID is null', async () => {
      const dto: UpdateEmployeeDto = { userID: null, comments: 'Test comment' };

      await expect(controller.toggleStatus(mockRequest, dto)).rejects.toThrow(NotFoundException);
    });

    it('should throw error when service throws an error', async () => {
      const dto: UpdateEmployeeDto = { userID: 1, comments: 'Test comment' };
      mockEmployeeService.toggleStatus.mockRejectedValue(new InternalServerErrorException('Error'));

      await expect(controller.toggleStatus(mockRequest, dto)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('searchUsers', () => {
    it('should call searchUsers with name query', async () => {
      const result = {
        statusMessage: 'Success',
        responseBody: [],
        pagination: { totalCount: 0, currentPage: 1, pageSize: 10, totalPages: 0 },
      };
      mockEmployeeService.searchUsers.mockResolvedValue(result);

      const response = await controller.searchUsers('John', undefined, 1, 10);

      expect(mockEmployeeService.searchUsers).toHaveBeenCalledWith({
        name: 'John',
        employeeID: undefined,
        page: 1,
        limit: 10,
      });
      expect(response).toEqual(result);
    });

    it('should call searchUsers with employeeID query', async () => {
      const result = {
        statusMessage: 'Success',
        responseBody: [],
        pagination: { totalCount: 0, currentPage: 1, pageSize: 10, totalPages: 0 },
      };
      mockEmployeeService.searchUsers.mockResolvedValue(result);

      const response = await controller.searchUsers(undefined, 'EMP001', 1, 10);

      expect(mockEmployeeService.searchUsers).toHaveBeenCalledWith({
        name: undefined,
        employeeID: 'EMP001',
        page: 1,
        limit: 10,
      });
      expect(response).toEqual(result);
    });

    it('should call searchUsers with both name and employeeID', async () => {
      const result = {
        statusMessage: 'Success',
        responseBody: [],
        pagination: { totalCount: 0, currentPage: 1, pageSize: 10, totalPages: 0 },
      };
      mockEmployeeService.searchUsers.mockResolvedValue(result);

      const response = await controller.searchUsers('John', 'EMP001', 1, 10);

      expect(mockEmployeeService.searchUsers).toHaveBeenCalledWith({
        name: 'John',
        employeeID: 'EMP001',
        page: 1,
        limit: 10,
      });
      expect(response).toEqual(result);
    });

    it('should throw error when service throws an error', async () => {
      mockEmployeeService.searchUsers.mockRejectedValue(new InternalServerErrorException('Error'));

      await expect(controller.searchUsers('John', undefined, 1, 10)).rejects.toThrow(InternalServerErrorException);
    });
  });
});