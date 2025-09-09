import { Test, TestingModule } from '@nestjs/testing';
import { EmployeeService } from './employee.service';
import { Repository, DataSource } from 'typeorm';
import { UserDetails } from './entity/employee.entity';
import { RolesLookup } from 'src/roles-lookup/entity/roles.entity';
import { ConfigService } from '@nestjs/config';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { NotFoundException, InternalServerErrorException, BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import * as CryptoJS from 'crypto-js';
import { getRepositoryToken } from '@nestjs/typeorm';

describe('EmployeeService', () => {
  let service: EmployeeService;
  let employeeRepository: Repository<UserDetails>;
  let rolesRepository: Repository<RolesLookup>;
  let dataSource: DataSource;

  const mockEmployeeRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockRolesRepository = {
    find: jest.fn(),
  };

  const mockDataSource = {
    query: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn().mockReturnValue('secret-key'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmployeeService,
        {
          provide: getRepositoryToken(UserDetails),
          useValue: mockEmployeeRepository,
        },
        {
          provide: getRepositoryToken(RolesLookup),
          useValue: mockRolesRepository,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<EmployeeService>(EmployeeService);
    employeeRepository = module.get<Repository<UserDetails>>(getRepositoryToken(UserDetails));
    rolesRepository = module.get<Repository<RolesLookup>>(getRepositoryToken(RolesLookup));
    dataSource = module.get<DataSource>(DataSource);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('should return paginated employees', async () => {
      const mockEmployees = [
        { fk_user_id: 1, employee_id: 'EMP001', employee_name: 'John', email: 'john@example.com', role_name: 'Admin', is_active: true, created_date: new Date() },
      ];
      const mockCount = [{ total: '1' }];
      mockDataSource.query
        .mockResolvedValueOnce(mockEmployees)
        .mockResolvedValueOnce(mockCount);

      const result = await service.findAll(1, 10);

      expect(mockDataSource.query).toHaveBeenCalledTimes(2);
      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: [
          {
            userID: 1,
            employeeID: 'EMP001',
            employeeName: 'John',
            email: 'john@example.com',
            roleName: 'Admin',
            isActive: true,
            createdDate: expect.any(Date),
          },
        ],
        pagination: {
          totalCount: 1,
          currentPage: 1,
          pageSize: 10,
          totalPages: 1,
        },
      });
    });

    it('should throw InternalServerErrorException on error', async () => {
      mockDataSource.query.mockRejectedValue(new Error('Database error'));

      await expect(service.findAll(1, 10)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('changePassword', () => {
    it('should change password successfully', async () => {
      const dto: UpdateEmployeeDto = {
        email: 'test@example.com',
        password: 'encryptedOldPassword',
        newPassword: 'encryptedNewPassword',
      };
      const user = {
        pk_user_id: 1,
        email: 'test@example.com',
        password: 'hashedOldPassword',
      };
      mockEmployeeRepository.findOne.mockResolvedValue(user);
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(true);
      jest.spyOn(bcrypt, 'hash').mockResolvedValue('hashedNewPassword');
      jest.spyOn(CryptoJS.AES, 'decrypt')
        .mockReturnValueOnce({ toString: () => 'oldPassword' })
        .mockReturnValueOnce({ toString: () => 'newPassword' });
      mockEmployeeRepository.save.mockResolvedValue(user);

      const result = await service.changePassword(dto);

      expect(mockEmployeeRepository.findOne).toHaveBeenCalledWith({ where: { email: 'test@example.com' } });
      expect(bcrypt.compare).toHaveBeenCalledWith('oldPassword', 'hashedOldPassword');
      expect(bcrypt.hash).toHaveBeenCalledWith('newPassword', 10);
      expect(mockEmployeeRepository.save).toHaveBeenCalledWith({
        ...user,
        password: 'hashedNewPassword',
        updated_date: expect.any(Date),
      });
      expect(result).toEqual({ message: 'password Successfully Changed!!' });
    });

    it('should throw BadRequestException if email is missing', async () => {
      const dto: UpdateEmployeeDto = {
        password: 'encryptedOldPassword',
        newPassword: 'encryptedNewPassword',
      };

      await expect(service.changePassword(dto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if old and new passwords are the same', async () => {
      const dto: UpdateEmployeeDto = {
        email: 'test@example.com',
        password: 'encryptedPassword',
        newPassword: 'encryptedPassword',
      };

      await expect(service.changePassword(dto)).rejects.toThrow(BadRequestException);
    });

    it('should throw UnauthorizedException if password is invalid', async () => {
      const dto: UpdateEmployeeDto = {
        email: 'test@example.com',
        password: 'encryptedOldPassword',
        newPassword: 'encryptedNewPassword',
      };
      const user = {
        pk_user_id: 1,
        email: 'test@example.com',
        password: 'hashedOldPassword',
      };
      mockEmployeeRepository.findOne.mockResolvedValue(user);
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(false);
      jest.spyOn(CryptoJS.AES, 'decrypt').mockReturnValue({ toString: () => 'oldPassword' });

      await expect(service.changePassword(dto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw NotFoundException if user is not found', async () => {
      const dto: UpdateEmployeeDto = {
        email: 'test@example.com',
        password: 'encryptedOldPassword',
        newPassword: 'encryptedNewPassword',
      };
      mockEmployeeRepository.findOne.mockResolvedValue(null);

      await expect(service.changePassword(dto)).rejects.toThrow(NotFoundException);
    });
  });

  describe('toggleStatus', () => {
    it('should deactivate user with comments', async () => {
      const user = {
        pk_user_id: 1,
        is_active: true,
        comments: '',
      };
      mockEmployeeRepository.findOne.mockResolvedValue(user);
      mockEmployeeRepository.save.mockResolvedValue({ ...user, is_active: false, comments: 'Test comment', updated_by: 1 });

      const result = await service.toggleStatus(1, 1, 'Test comment');

      expect(mockEmployeeRepository.findOne).toHaveBeenCalledWith({ where: { pk_user_id: 1 } });
      expect(mockEmployeeRepository.save).toHaveBeenCalledWith({
        pk_user_id: 1,
        is_active: false,
        comments: 'Test comment',
        updated_by: 1,
      });
      expect(result).toEqual({ message: 'User deactivated successfully' });
    });

    it('should activate user and clear comments', async () => {
      const user = {
        pk_user_id: 1,
        is_active: false,
        comments: 'Old comment',
      };
      mockEmployeeRepository.findOne.mockResolvedValue(user);
      mockEmployeeRepository.save.mockResolvedValue({ ...user, is_active: true, comments: 'Activated the User', updated_by: 1 });

      const result = await service.toggleStatus(1, 1, 'Test comment');

      expect(mockEmployeeRepository.save).toHaveBeenCalledWith({
        pk_user_id: 1,
        is_active: true,
        comments: 'Activated the User',
        updated_by: 1,
      });
      expect(result).toEqual({ message: 'User activated successfully' });
    });

    it('should throw NotFoundException if user is not found', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(null);

      await expect(service.toggleStatus(1, 1, 'Test comment')).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if deactivating without comments', async () => {
      const user = {
        pk_user_id: 1,
        is_active: true,
        comments: '',
      };
      mockEmployeeRepository.findOne.mockResolvedValue(user);

      await expect(service.toggleStatus(1, 1, '')).rejects.toThrow(BadRequestException);
    });

    it('should throw InternalServerErrorException on save error', async () => {
      const user = {
        pk_user_id: 1,
        is_active: true,
        comments: '',
      };
      mockEmployeeRepository.findOne.mockResolvedValue(user);
      mockEmployeeRepository.save.mockRejectedValue(new Error('Save error'));

      await expect(service.toggleStatus(1, 1, 'Test comment')).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('getByEmail', () => {
    it('should return user by email', async () => {
      const user = { pk_user_id: 1, email: 'test@example.com' };
      mockEmployeeRepository.findOne.mockResolvedValue(user);

      const result = await service.getByEmail('test@example.com');

      expect(mockEmployeeRepository.findOne).toHaveBeenCalledWith({ where: { email: 'test@example.com' } });
      expect(result).toEqual(user);
    });

    it('should throw NotFoundException if user is not found', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(null);

      await expect(service.getByEmail('test@example.com')).rejects.toThrow(NotFoundException);
    });

    it('should throw InternalServerErrorException on error', async () => {
      mockEmployeeRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.getByEmail('test@example.com')).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('searchUsers', () => {
    it('should search users by name', async () => {
      const mockEmployees = [
        { pk_user_id: 1, employee_id: 'EMP001', employee_name: 'John', email: 'john@example.com', role_name: 'Admin', is_active: true, created_date: new Date() },
      ];
      const mockCount = [{ total: '1' }];
      mockDataSource.query
        .mockResolvedValueOnce(mockCount)
        .mockResolvedValueOnce(mockEmployees);

      const result = await service.searchUsers({ name: 'John', page: 1, limit: 10 });

      expect(mockDataSource.query).toHaveBeenCalledTimes(2);
      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: [
          {
            userID: 1,
            employeeID: 'EMP001',
            employeeName: 'John',
            email: 'john@example.com',
            roleName: 'Admin',
            isActive: true,
            createdDate: expect.any(Date),
          },
        ],
        pagination: {
          totalCount: 1,
          currentPage: 1,
          pageSize: 10,
          totalPages: 1,
        },
      });
    });

    it('should search users by employeeID', async () => {
      const mockEmployees = [
        { pk_user_id: 1, employee_id: 'EMP001', employee_name: 'John', email: 'john@example.com', role_name: 'Admin', is_active: true, created_date: new Date() },
      ];
      const mockCount = [{ total: '1' }];
      mockDataSource.query
        .mockResolvedValueOnce(mockCount)
        .mockResolvedValueOnce(mockEmployees);

      const result = await service.searchUsers({ employeeID: 'EMP001', page: 1, limit: 10 });

      expect(mockDataSource.query).toHaveBeenCalledTimes(2);
      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: [
          {
            userID: 1,
            employeeID: 'EMP001',
            employeeName: 'John',
            email: 'john@example.com',
            roleName: 'Admin',
            isActive: true,
            createdDate: expect.any(Date),
          },
        ],
        pagination: {
          totalCount: 1,
          currentPage: 1,
          pageSize: 10,
          totalPages: 1,
        },
      });
    });

    it('should search users by role', async () => {
      const mockEmployees = [
        { pk_user_id: 1, employee_id: 'EMP001', employee_name: 'John', email: 'john@example.com', role_name: 'Admin', is_active: true, created_date: new Date() },
      ];
      const mockCount = [{ total: '1' }];
      mockDataSource.query
        .mockResolvedValueOnce(mockCount)
        .mockResolvedValueOnce(mockEmployees);

      const result = await service.searchUsers({ role: 'Admin', page: 1, limit: 10 });

      expect(mockDataSource.query).toHaveBeenCalledTimes(2);
      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: [
          {
            userID: 1,
            employeeID: 'EMP001',
            employeeName: 'John',
            email: 'john@example.com',
            roleName: 'Admin',
            isActive: true,
            createdDate: expect.any(Date),
          },
        ],
        pagination: {
          totalCount: 1,
          currentPage: 1,
          pageSize: 10,
          totalPages: 1,
        },
      });
    });

    it('should throw InternalServerErrorException on error', async () => {
      mockDataSource.query.mockRejectedValue(new Error('Database error'));

      await expect(service.searchUsers({ name: 'John', page: 1, limit: 10 })).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('filterByRole', () => {
    it('should filter users by role', async () => {
      const mockEmployees = [
        { fk_user_id: 1, employee_id: 'EMP001', employee_name: 'John', email: 'john@example.com', role_name: 'Admin', is_active: true, created_date: new Date() },
      ];
      const mockCount = [{ total: '1' }];
      mockDataSource.query
        .mockResolvedValueOnce(mockEmployees)
        .mockResolvedValueOnce(mockCount);

      const result = await service.filterByRole(1, 1, 10);

      expect(mockDataSource.query).toHaveBeenCalledTimes(2);
      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: [
          {
            userID: 1,
            employeeID: 'EMP001',
            employeeName: 'John',
            email: 'john@example.com',
            roleName: 'Admin',
            isActive: true,
            createdDate: expect.any(Date),
          },
        ],
        pagination: {
          totalCount: 1,
          currentPage: 1,
          pageSize: 10,
          totalPages: 1,
        },
      });
    });

    it('should throw BadRequestException if roleType is 0', async () => {
      await expect(service.filterByRole(0, 1, 10)).rejects.toThrow(BadRequestException);
    });

    it('should throw InternalServerErrorException on error', async () => {
      mockDataSource.query.mockRejectedValue(new Error('Database error'));

      await expect(service.filterByRole(1, 1, 10)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('filterByStatus', () => {
    it('should filter users by active status', async () => {
      const mockEmployees = [
        { fk_user_id: 1, employee_id: 'EMP001', employee_name: 'John', email: 'john@example.com', role_name: 'Admin', is_active: true, created_date: new Date() },
      ];
      const mockCount = [{ total: '1' }];
      mockDataSource.query
        .mockResolvedValueOnce(mockEmployees)
        .mockResolvedValueOnce(mockCount);

      const result = await service.filterByStatus(true, 1, 10);

      expect(mockDataSource.query).toHaveBeenCalledTimes(2);
      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: [
          {
            userID: 1,
            employeeID: 'EMP001',
            employeeName: 'John',
            email: 'john@example.com',
            roleName: 'Admin',
            isActive: true,
            createdDate: expect.any(Date),
          },
        ],
        pagination: {
          totalCount: 1,
          currentPage: 1,
          pageSize: 10,
          totalPages: 1,
        },
      });
    });

    it('should filter users by inactive status', async () => {
      const mockEmployees = [
        { fk_user_id: 1, employee_id: 'EMP001', employee_name: 'John', email: 'john@example.com', role_name: 'Admin', is_active: false, created_date: new Date() },
      ];
      const mockCount = [{ total: '1' }];
      mockDataSource.query
        .mockResolvedValueOnce(mockEmployees)
        .mockResolvedValueOnce(mockCount);

      const result = await service.filterByStatus(false, 1, 10);

      expect(mockDataSource.query).toHaveBeenCalledTimes(2);
      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: [
          {
            userID: 1,
            employeeID: 'EMP001',
            employeeName: 'John',
            email: 'john@example.com',
            roleName: 'Admin',
            isActive: false,
            createdDate: expect.any(Date),
          },
        ],
        pagination: {
          totalCount: 1,
          currentPage: 1,
          pageSize: 10,
          totalPages: 1,
        },
      });
    });

    it('should throw BadRequestException if status is not boolean', async () => {
      await expect(service.filterByStatus('invalid' as any, 1, 10)).rejects.toThrow(BadRequestException);
    });

    it('should throw InternalServerErrorException on error', async () => {
      mockDataSource.query.mockRejectedValue(new Error('Database error'));

      await expect(service.filterByStatus(true, 1, 10)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('getAllRoles', () => {
    it('should return all roles', async () => {
      const mockRoles = [
        { pk_role_id: 1, role_name: 'Admin' },
        { pk_role_id: 2, role_name: 'User' },
      ];
      mockRolesRepository.find.mockResolvedValue(mockRoles);

      const result = await service.getAllRoles();

      expect(mockRolesRepository.find).toHaveBeenCalledWith({
        select: ['pk_role_id', 'role_name'],
      });
      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: [
          { roleID: 1, roleName: 'Admin' },
          { roleID: 2, roleName: 'User' },
        ],
      });
    });

    it('should throw InternalServerErrorException on error', async () => {
      mockRolesRepository.find.mockRejectedValue(new Error('Database error'));

      await expect(service.getAllRoles()).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('constructor', () => {
    it('should throw error if AES_SECRET_KEY is not defined', async () => {
      mockConfigService.get.mockReturnValueOnce(undefined);

      await expect(
        Test.createTestingModule({
          providers: [
            EmployeeService,
            {
              provide: getRepositoryToken(UserDetails),
              useValue: mockEmployeeRepository,
            },
            {
              provide: getRepositoryToken(RolesLookup),
              useValue: mockRolesRepository,
            },
            {
              provide: DataSource,
              useValue: mockDataSource,
            },
            {
              provide: ConfigService,
              useValue: mockConfigService,
            },
          ],
        }).compile(),
      ).rejects.toThrow('AES_SECRET_KEY is not defined in .env');
    });
  });
});