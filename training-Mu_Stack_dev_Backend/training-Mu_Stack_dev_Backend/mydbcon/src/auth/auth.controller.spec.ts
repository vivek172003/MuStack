import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ValidationService } from 'src/validations/validation.service';
import { BadRequestException } from '@nestjs/common';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;
  let validationService: ValidationService;

  const mockAuthService = {
    authenticate: jest.fn(),
  };

  const mockValidationService = {
    validateEmail: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
        {
          provide: ValidationService,
          useValue: mockValidationService,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
    validationService = module.get<ValidationService>(ValidationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('login', () => {
    const validInput = {
      email: 'test@example.com',
      password: 'securePassword123',
    };

    it('should successfully authenticate with valid input', async () => {
      const mockToken = { access_token: 'jwt-token' };
      mockValidationService.validateEmail.mockReturnValue({ valid: true, message: '' });
      mockAuthService.authenticate.mockResolvedValue(mockToken);

      const result = await controller.login(validInput);

      expect(result).toEqual(mockToken);
      expect(mockValidationService.validateEmail).toHaveBeenCalledWith(validInput.email);
      expect(mockAuthService.authenticate).toHaveBeenCalledWith(validInput);
    });

    it('should throw BadRequestException for invalid email', async () => {
      mockValidationService.validateEmail.mockReturnValue({
        valid: false,
        message: 'Invalid email format',
      });

      await expect(controller.login({ email: 'invalid-email', password: 'securePassword123' })).rejects.toThrow(
        new BadRequestException('Invalid email format'),
      );
      expect(mockValidationService.validateEmail).toHaveBeenCalledWith('invalid-email');
      expect(mockAuthService.authenticate).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for missing password', async () => {
      mockValidationService.validateEmail.mockReturnValue({ valid: true, message: '' });

      await expect(controller.login({ email: 'test@example.com', password: undefined })).rejects.toThrow(
        new BadRequestException('Password is required and must be a non-empty string.'),
      );
      expect(mockValidationService.validateEmail).toHaveBeenCalledWith('test@example.com');
      expect(mockAuthService.authenticate).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for empty password', async () => {
      mockValidationService.validateEmail.mockReturnValue({ valid: true, message: '' });

      await expect(controller.login({ email: 'test@example.com', password: '' })).rejects.toThrow(
        new BadRequestException('Password is required and must be a non-empty string.'),
      );
      expect(mockValidationService.validateEmail).toHaveBeenCalledWith('test@example.com');
      expect(mockAuthService.authenticate).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for whitespace-only password', async () => {
      mockValidationService.validateEmail.mockReturnValue({ valid: true, message: '' });

      await expect(controller.login({ email: 'test@example.com', password: '   ' })).rejects.toThrow(
        new BadRequestException('Password is required and must be a non-empty string.'),
      );
      expect(mockValidationService.validateEmail).toHaveBeenCalledWith('test@example.com');
      expect(mockAuthService.authenticate).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for non-string password', async () => {
      mockValidationService.validateEmail.mockReturnValue({ valid: true, message: '' });

      await expect(controller.login({ email: 'test@example.com', password: 123 as any })).rejects.toThrow(
        new BadRequestException('Password is required and must be a non-empty string.'),
      );
      expect(mockValidationService.validateEmail).toHaveBeenCalledWith('test@example.com');
      expect(mockAuthService.authenticate).not.toHaveBeenCalled();
    });

    it('should rethrow error from authService.authenticate', async () => {
      mockValidationService.validateEmail.mockReturnValue({ valid: true, message: '' });
      const authError = new Error('Authentication failed');
      mockAuthService.authenticate.mockRejectedValue(authError);

      await expect(controller.login(validInput)).rejects.toThrow(authError);
      expect(mockValidationService.validateEmail).toHaveBeenCalledWith(validInput.email);
      expect(mockAuthService.authenticate).toHaveBeenCalledWith(validInput);
    });

    it('should log error before rethrowing', async () => {
      mockValidationService.validateEmail.mockReturnValue({ valid: true, message: '' });
      const authError = new Error('Authentication failed');
      mockAuthService.authenticate.mockRejectedValue(authError);
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      await expect(controller.login(validInput)).rejects.toThrow(authError);

      expect(consoleErrorSpy).toHaveBeenCalledWith(authError);
      consoleErrorSpy.mockRestore();
    });
  });
});