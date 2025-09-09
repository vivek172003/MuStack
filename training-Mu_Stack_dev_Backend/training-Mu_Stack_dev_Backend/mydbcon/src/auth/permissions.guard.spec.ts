import { Test, TestingModule } from '@nestjs/testing';
import { PermissionsGuard } from './permissions.guard';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { createMock } from '@golevelup/ts-jest';
import { PERMISSIONS_KEY } from './permissions.decorator';

describe('PermissionsGuard', () => {
  let guard: PermissionsGuard;
  let reflector: jest.Mocked<Reflector>;

  // Mock Reflector
  const mockReflector = {
    getAllAndOverride: jest.fn(),
  };

  // Mock Request
  const mockRequest = {
    user: null,
  };

  // Mock ExecutionContext
  const mockExecutionContext = createMock<ExecutionContext>({
    switchToHttp: () => ({
      getRequest: () => mockRequest,
    }),
    getHandler: () => ({}),
    getClass: () => ({}),
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissionsGuard,
        {
          provide: Reflector,
          useValue: mockReflector,
        },
      ],
    }).compile();

    guard = module.get<PermissionsGuard>(PermissionsGuard);
    reflector = module.get(Reflector) as jest.Mocked<Reflector>;
    mockRequest.user = null; // Reset user before each test
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  describe('canActivate', () => {
    const userWithPermissions = {
      functions: [
        { functionID: 1 },
        { functionID: 2 },
        { functionID: 3 },
      ],
    };

    it('should allow access if no permissions are required', () => {
      reflector.getAllAndOverride.mockReturnValue(undefined);

      const result = guard.canActivate(mockExecutionContext);

      expect(reflector.getAllAndOverride).toHaveBeenCalledWith(PERMISSIONS_KEY, [
        mockExecutionContext.getHandler(),
        mockExecutionContext.getClass(),
      ]);
      expect(result).toBe(true);
    });

    it('should allow access if required permissions array is empty', () => {
      reflector.getAllAndOverride.mockReturnValue([]);

      const result = guard.canActivate(mockExecutionContext);

      expect(reflector.getAllAndOverride).toHaveBeenCalledWith(PERMISSIONS_KEY, [
        mockExecutionContext.getHandler(),
        mockExecutionContext.getClass(),
      ]);
      expect(result).toBe(true);
    });

    it('should throw ForbiddenException if no user is present', () => {
      reflector.getAllAndOverride.mockReturnValue([1, 2]);
      mockRequest.user = null;

      expect(() => guard.canActivate(mockExecutionContext)).toThrow(
        new ForbiddenException('No user functions found'),
      );
      expect(reflector.getAllAndOverride).toHaveBeenCalled();
    });

    it('should throw ForbiddenException if user has no functions', () => {
      reflector.getAllAndOverride.mockReturnValue([1, 2]);
      mockRequest.user = { functions: undefined };

      expect(() => guard.canActivate(mockExecutionContext)).toThrow(
        new ForbiddenException('No user functions found'),
      );
      expect(reflector.getAllAndOverride).toHaveBeenCalled();
    });

    it('should throw ForbiddenException if user functions array is empty', () => {
      reflector.getAllAndOverride.mockReturnValue([1, 2]);
      mockRequest.user = { functions: [] };

      expect(() => guard.canActivate(mockExecutionContext)).toThrow(
        new ForbiddenException('No user functions found'),
      );
      expect(reflector.getAllAndOverride).toHaveBeenCalled();
    });

    it('should allow access if user has all required permissions', () => {
      reflector.getAllAndOverride.mockReturnValue([1, 2]);
      mockRequest.user = userWithPermissions;

      const result = guard.canActivate(mockExecutionContext);

      expect(reflector.getAllAndOverride).toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it('should throw ForbiddenException if user lacks some required permissions', () => {
      reflector.getAllAndOverride.mockReturnValue([1, 2, 4]);
      mockRequest.user = userWithPermissions;

      expect(() => guard.canActivate(mockExecutionContext)).toThrow(
        new ForbiddenException('You do not have permission to access this resource.'),
      );
      expect(reflector.getAllAndOverride).toHaveBeenCalled();
    });

    it('should throw ForbiddenException if user has no matching permissions', () => {
      reflector.getAllAndOverride.mockReturnValue([4, 5]);
      mockRequest.user = userWithPermissions;

      expect(() => guard.canActivate(mockExecutionContext)).toThrow(
        new ForbiddenException('You do not have permission to access this resource.'),
      );
      expect(reflector.getAllAndOverride).toHaveBeenCalled();
    });
  });
});