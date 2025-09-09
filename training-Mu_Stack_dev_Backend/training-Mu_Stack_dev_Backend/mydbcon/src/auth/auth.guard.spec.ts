import { Test, TestingModule } from '@nestjs/testing';
import { AuthGuard } from './auth.guard';
import { JwtService } from '@nestjs/jwt';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { createMock } from '@golevelup/ts-jest';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let jwtService: jest.Mocked<JwtService>;

  // Mock JwtService
  const mockJwtService = {
    verifyAsync: jest.fn(),
  };

  // Mock ExecutionContext and Request
  const mockRequest = {
    headers: {
      authorization: '',
    },
    user: null,
  };

  const mockExecutionContext = createMock<ExecutionContext>({
    switchToHttp: () => ({
      getRequest: () => mockRequest,
    }),
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthGuard,
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
      ],
    }).compile();

    guard = module.get<AuthGuard>(AuthGuard);
    jwtService = module.get(JwtService) as jest.Mocked<JwtService>;
    mockRequest.headers.authorization = ''; // Reset headers before each test
    mockRequest.user = null; // Reset user before each test
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  describe('canActivate', () => {
    const validToken = 'valid-token';
    const tokenPayload = {
      userID: 1,
      employeeID: 'EMP001',
      employeeName: 'John Doe',
      email: 'john.doe@example.com',
      isActive: true,
      role: 'admin',
      functions: ['read', 'write'],
    };

    it('should throw UnauthorizedException if no authorization header is present', async () => {
      mockRequest.headers.authorization = undefined;

      await expect(guard.canActivate(mockExecutionContext)).rejects.toThrow(
        new UnauthorizedException('Invalid Token'),
      );
      expect(jwtService.verifyAsync).not.toHaveBeenCalled();
      expect(mockRequest.user).toBeNull();
    });

    it('should throw UnauthorizedException if authorization header is empty', async () => {
      mockRequest.headers.authorization = '';

      await expect(guard.canActivate(mockExecutionContext)).rejects.toThrow(
        new UnauthorizedException('Invalid Token'),
      );
      expect(jwtService.verifyAsync).not.toHaveBeenCalled();
      expect(mockRequest.user).toBeNull();
    });

    it('should throw UnauthorizedException if token is missing in authorization header', async () => {
      mockRequest.headers.authorization = 'Bearer ';

      await expect(guard.canActivate(mockExecutionContext)).rejects.toThrow(
        new UnauthorizedException('Invalid Token'),
      );
      expect(jwtService.verifyAsync).not.toHaveBeenCalled();
      expect(mockRequest.user).toBeNull();
    });

    it('should throw UnauthorizedException if authorization header has invalid format', async () => {
      mockRequest.headers.authorization = 'InvalidToken';

      await expect(guard.canActivate(mockExecutionContext)).rejects.toThrow(
        new UnauthorizedException('Invalid Token'),
      );
      expect(jwtService.verifyAsync).not.toHaveBeenCalled();
      expect(mockRequest.user).toBeNull();
    });

    it('should allow access and attach user to request if token is valid', async () => {
      mockRequest.headers.authorization = `Bearer ${validToken}`;
      jwtService.verifyAsync.mockResolvedValue(tokenPayload);

      const result = await guard.canActivate(mockExecutionContext);

      expect(jwtService.verifyAsync).toHaveBeenCalledWith(validToken);
      expect(mockRequest.user).toEqual({
        userID: tokenPayload.userID,
        employeeID: tokenPayload.employeeID,
        employeeName: tokenPayload.employeeName,
        email: tokenPayload.email,
        isActive: tokenPayload.isActive,
        role: tokenPayload.role,
        functions: tokenPayload.functions,
      });
      expect(result).toBe(true);
    });

    it('should throw UnauthorizedException if token verification fails', async () => {
      mockRequest.headers.authorization = `Bearer ${validToken}`;
      jwtService.verifyAsync.mockRejectedValue(new Error('Token expired'));

      await expect(guard.canActivate(mockExecutionContext)).rejects.toThrow(
        new UnauthorizedException('Invalid Token'),
      );
      expect(jwtService.verifyAsync).toHaveBeenCalledWith(validToken);
      expect(mockRequest.user).toBeNull();
    });
  });
});