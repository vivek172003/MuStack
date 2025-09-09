import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { EmployeeService } from 'src/user-details/employee.service';
import { RolesService } from 'src/roles-lookup/roles.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ValidationService } from '../validations/validation.service';
import { Repository } from 'typeorm';
import { UserRoleMapping } from 'src/user-role-mapping/entity/employee-role.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UnauthorizedException, NotFoundException, BadRequestException } from '@nestjs/common';
import * as CryptoJS from 'crypto-js';

describe('AuthService', () => {
  let service: AuthService;
  let employeeService: jest.Mocked<EmployeeService>;
  let rolesService: jest.Mocked<RolesService>;
  let jwtService: jest.Mocked<JwtService>;
  let configService: jest.Mocked<ConfigService>;
  let validationService: jest.Mocked<ValidationService>;
  let employeeRoleRepository: jest.Mocked<Repository<UserRoleMapping>>;

  // Mock implementations
  const mockEmployeeService = {
    getByEmail: jest.fn(),
  };

  const mockRolesService = {
    findOne: jest.fn(),
  };

  const mockJwtService = {
    signAsync: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  const mockValidationService = {
    validatePassword: jest.fn(),
  };

  const mockEmployeeRoleRepository = {
    findOne: jest.fn(),
  };

  // Complete UserDetails mock
  const mockUser = {
    pk_user_id: 1,
    employee_id: 'EMP001',
    employee_name: 'John Doe',
    email: 'john.doe@example.com',
    password: '$2b$10$examplehashedpassword',
    is_active: true,
    phone_number: '1234567890',
    created_by: 1,
    created_date: new Date(),
    updated_by: null,
    updated_date: null,
    comments: null,
    userRoles: [],
  };

  const mockRole = {
    pk_role_id: 1,
    role_name: 'admin',
  };

  const mockFunctions = [
    { functionID: 1, functionName: 'read' },
    { functionID: 2, functionName: 'write' },
  ];

  const mockCredentials = {
    email: 'john.doe@example.com',
    password: 'encrypted:password123',
  };

  const secretKey = 'test-secret-key';

  beforeEach(async () => {
    // Set default mock behavior for ConfigService
    mockConfigService.get.mockReturnValue(secretKey);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: EmployeeService,
          useValue: mockEmployeeService,
        },
        {
          provide: RolesService,
          useValue: mockRolesService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: ValidationService,
          useValue: mockValidationService,
        },
        {
          provide: getRepositoryToken(UserRoleMapping),
          useValue: mockEmployeeRoleRepository,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    employeeService = module.get(EmployeeService) as jest.Mocked<EmployeeService>;
    rolesService = module.get(RolesService) as jest.Mocked<RolesService>;
    jwtService = module.get(JwtService) as jest.Mocked<JwtService>;
    configService = module.get(ConfigService) as jest.Mocked<ConfigService>;
    validationService = module.get(ValidationService) as jest.Mocked<ValidationService>;
    employeeRoleRepository = module.get(getRepositoryToken(UserRoleMapping)) as jest.Mocked<Repository<UserRoleMapping>>;

    // Reset mocks
    jest.clearAllMocks();

    // Reapply default mock behavior for ConfigService after clearing
    mockConfigService.get.mockReturnValue(secretKey);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('constructor', () => {
    it('should throw an error if AES_SECRET_KEY is not defined', async () => {
      // Override ConfigService mock for this test
      mockConfigService.get.mockReturnValueOnce(undefined);

      await expect(
        Test.createTestingModule({
          providers: [
            AuthService,
            { provide: EmployeeService, useValue: mockEmployeeService },
            { provide: RolesService, useValue: mockRolesService },
            { provide: JwtService, useValue: mockJwtService },
            { provide: ConfigService, useValue: mockConfigService },
            { provide: ValidationService, useValue: mockValidationService },
            { provide: getRepositoryToken(UserRoleMapping), useValue: mockEmployeeRoleRepository },
          ],
        }).compile(),
      ).rejects.toThrow('AES_SECRET_KEY is not defined in .env');
    });
  });

  describe('decryptPassword', () => {
    it('should decrypt an encrypted password successfully', () => {
      const encryptedPassword = CryptoJS.AES.encrypt('password123', secretKey).toString();
      jest.spyOn(CryptoJS.AES, 'decrypt').mockReturnValue({
        toString: () => 'password123',
      } as any);

      const result = service.decryptPassword(encryptedPassword);

      expect(CryptoJS.AES.decrypt).toHaveBeenCalledWith(encryptedPassword, secretKey);
      expect(result).toBe('password123');
    });

    it('should throw an error if decryption fails', () => {
      jest.spyOn(CryptoJS.AES, 'decrypt').mockImplementation(() => {
        throw new Error('Decryption failed');
      });

      expect(() => service.decryptPassword('invalid-encrypted')).toThrow('Decryption failed');
    });
  });

  describe('validateUser', () => {
    beforeEach(() => {
      // Mock bcrypt compare to return true by default
      jest.spyOn(require('bcrypt'), 'compare').mockImplementation(async () => true);
    });

   

    it('should throw NotFoundException for invalid email', async () => {
      employeeService.getByEmail.mockRejectedValue(new NotFoundException('Invalid email or password'));

      await expect(service.validateUser(mockCredentials)).rejects.toThrow(
        new NotFoundException('Invalid email or password'),
      );
      expect(validationService.validatePassword).not.toHaveBeenCalled();
      expect(employeeRoleRepository.findOne).not.toHaveBeenCalled();
      expect(rolesService.findOne).not.toHaveBeenCalled();
    });

    





  });

  describe('authenticate', () => {
    const userDetails = {
      userID: 1,
      employeeID: 'EMP001',
      employeeName: 'John Doe',
      email: 'john.doe@example.com',
      isActive: true as const,
      role: 'admin',
      roleID: 1,
      functions: mockFunctions,
    };

    it('should return access token for valid user', async () => {
      jest.spyOn(service, 'validateUser').mockResolvedValue(userDetails);
      jwtService.signAsync.mockResolvedValue('jwt-token');

      const result = await service.authenticate(mockCredentials);

      expect(service.validateUser).toHaveBeenCalledWith(mockCredentials);
      expect(jwtService.signAsync).toHaveBeenCalledWith(userDetails);
      expect(result).toEqual({
        message: 'You are Successfully Logged In',
        responseBody: {
          ...userDetails,
          accessToken: 'jwt-token',
        },
      });
    });

    it('should throw BadRequestException for blocked user', async () => {
      jest.spyOn(service, 'validateUser').mockResolvedValue({ isBlocked: true });

      await expect(service.authenticate(mockCredentials)).rejects.toThrow(
        new BadRequestException('Your Account is Blocked. Please contact the Admin!!'),
      );
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException from validateUser', async () => {
      jest.spyOn(service, 'validateUser').mockRejectedValue(new NotFoundException('Invalid email or password'));

      await expect(service.authenticate(mockCredentials)).rejects.toThrow(
        new NotFoundException('Invalid email or password'),
      );
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException from validateUser', async () => {
      jest.spyOn(service, 'validateUser').mockRejectedValue(new UnauthorizedException('Invalid email or password'));

      await expect(service.authenticate(mockCredentials)).rejects.toThrow(
        new UnauthorizedException('Invalid email or password'),
      );
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException from validateUser', async () => {
      jest.spyOn(service, 'validateUser').mockRejectedValue(new BadRequestException('Password must be at least 8 characters'));

      await expect(service.authenticate(mockCredentials)).rejects.toThrow(
        new BadRequestException('Password must be at least 8 characters'),
      );
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should log error and throw for unexpected errors', async () => {
      const error = new Error('Unexpected error');
      jest.spyOn(service, 'validateUser').mockRejectedValue(error);
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      await expect(service.authenticate(mockCredentials)).rejects.toThrow(error);
      expect(consoleErrorSpy).toHaveBeenCalledWith(error);
      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });
  });
});