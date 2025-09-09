import { Test, TestingModule } from '@nestjs/testing';
import { EmployeeRequestController } from './employee-request.controller';
import { EmployeeRequestService } from './employee-request.service';
import { ValidationService } from '../validations/validation.service';
import { BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { CreateUserRequestMappingDto } from './dto/create-employee-request.dto';

describe('EmployeeRequestController', () => {
  let controller: EmployeeRequestController;
  let employeeRequestService: EmployeeRequestService;
  let validationService: ValidationService;

  const mockEmployeeRequestService = {
    findAll: jest.fn(),
    createUserRequest: jest.fn(),
    approveUserRequest: jest.fn(),
    declineUserRequest: jest.fn(),
    searchRequests: jest.fn(),
  };

  const mockValidationService = {
    validateEmployeeId: jest.fn(),
    validateFullName: jest.fn(),
    validateEmail: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EmployeeRequestController],
      providers: [
        { provide: EmployeeRequestService, useValue: mockEmployeeRequestService },
        { provide: ValidationService, useValue: mockValidationService },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<EmployeeRequestController>(EmployeeRequestController);
    employeeRequestService = module.get<EmployeeRequestService>(EmployeeRequestService);
    validationService = module.get<ValidationService>(ValidationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return paginated user requests', async () => {
      const result = {
        items: [{ userRequestID: 1, employeeID: '1234' }],
        meta: { totalItems: 1, itemCount: 1, itemsPerPage: 10, totalPages: 1, currentPage: 1 },
      };
      mockEmployeeRequestService.findAll.mockResolvedValue(result);

      const req = { user: { userID: 1 } };
      const response = await controller.findAll(req, 'true', 1, 10);

      expect(mockEmployeeRequestService.findAll).toHaveBeenCalledWith(true, 1, 10);
      expect(response).toEqual(result);
    });

    it('should use default pagination values', async () => {
      const result = {
        items: [],
        meta: { totalItems: 0, itemCount: 0, itemsPerPage: 10, totalPages: 0, currentPage: 1 },
      };
      mockEmployeeRequestService.findAll.mockResolvedValue(result);

      const req = { user: { userID: 1 } };
      await controller.findAll(req);

      expect(mockEmployeeRequestService.findAll).toHaveBeenCalledWith(false, 1, 10);
    });

    it('should handle service errors', async () => {
      const error = new Error('Service error');
      mockEmployeeRequestService.findAll.mockRejectedValue(error);

      const req = { user: { userID: 1 } };
      await expect(controller.findAll(req)).rejects.toThrow(error);
    });
  });

  describe('requestAccess', () => {
    const createDto: CreateUserRequestMappingDto = {
      employeeID: '1234',
      employeeName: 'John Doe',
      email: 'john.doe@mu-sigma.com',
    };

    it('should create a user request successfully', async () => {
      mockValidationService.validateEmployeeId.mockReturnValue({ valid: true, message: '' });
      mockValidationService.validateFullName.mockReturnValue({ valid: true, message: '' });
      mockValidationService.validateEmail.mockReturnValue({ valid: true, message: '' });
      mockEmployeeRequestService.createUserRequest.mockResolvedValue({});

      const result = await controller.requestAccess(createDto);

      expect(mockValidationService.validateEmployeeId).toHaveBeenCalledWith('1234');
      expect(mockValidationService.validateFullName).toHaveBeenCalledWith('John Doe');
      expect(mockValidationService.validateEmail).toHaveBeenCalledWith('john.doe@mu-sigma.com');
      expect(mockEmployeeRequestService.createUserRequest).toHaveBeenCalledWith({
        employeeId: '1234',
        employeeName: 'John Doe',
        email: 'john.doe@mu-sigma.com',
      });
      expect(result).toEqual({
        responseBody: { message: 'Request submitted successfully. Await admin response' },
      });
    });

    it('should throw BadRequestException for invalid employee ID', async () => {
      mockValidationService.validateEmployeeId.mockReturnValue({
        valid: false,
        message: 'Invalid employee ID',
      });

      await expect(controller.requestAccess(createDto)).rejects.toThrow(
        new BadRequestException('Invalid employee ID'),
      );
      expect(mockEmployeeRequestService.createUserRequest).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for invalid employee name', async () => {
      mockValidationService.validateEmployeeId.mockReturnValue({ valid: true, message: '' });
      mockValidationService.validateFullName.mockReturnValue({
        valid: false,
        message: 'Invalid name',
      });

      await expect(controller.requestAccess(createDto)).rejects.toThrow(
        new BadRequestException('Invalid name'),
      );
      expect(mockEmployeeRequestService.createUserRequest).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for invalid email', async () => {
      mockValidationService.validateEmployeeId.mockReturnValue({ valid: true, message: '' });
      mockValidationService.validateFullName.mockReturnValue({ valid: true, message: '' });
      mockValidationService.validateEmail.mockReturnValue({
        valid: false,
        message: 'Invalid email',
      });

      await expect(controller.requestAccess(createDto)).rejects.toThrow(
        new BadRequestException('Invalid email'),
      );
      expect(mockEmployeeRequestService.createUserRequest).not.toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      mockValidationService.validateEmployeeId.mockReturnValue({ valid: true, message: '' });
      mockValidationService.validateFullName.mockReturnValue({ valid: true, message: '' });
      mockValidationService.validateEmail.mockReturnValue({ valid: true, message: '' });
      const error = new Error('Service error');
      mockEmployeeRequestService.createUserRequest.mockRejectedValue(error);

      await expect(controller.requestAccess(createDto)).rejects.toThrow(error);
    });
  });

  describe('processRequest', () => {
    interface ProcessDto {
      userRequestID: number;
      action: 'approve' | 'decline';
      roleName?: string;
      requestStatusComment?: string;
    }

    const processDto: ProcessDto = {
      userRequestID: 1,
      action: 'approve',
      roleName: 'Admin',
      requestStatusComment: 'Approved',
    };

    it('should approve a request successfully', async () => {
      mockEmployeeRequestService.approveUserRequest.mockResolvedValue({});
      const req = { user: { userID: 1 } };

      const result = await controller.processRequest(req, processDto);

      expect(mockEmployeeRequestService.approveUserRequest).toHaveBeenCalledWith(
        1,
        'Admin',
        1,
      );
      expect(result).toEqual({ statusMessage: 'Request has been approved successfully' });
    });

    it('should decline a request successfully', async () => {
      const declineDto: ProcessDto = { ...processDto, action: 'decline' };
      mockEmployeeRequestService.declineUserRequest.mockResolvedValue({});

      const req = { user: { userID: 1 } };
      const result = await controller.processRequest(req, declineDto);

      expect(mockEmployeeRequestService.declineUserRequest).toHaveBeenCalledWith(
        1,
        'Approved',
      );
      expect(result).toEqual({
        responseBody: { message: 'Request has been declined successfully.' },
      });
    });

    it('should throw HttpException for missing roleName on approve', async () => {
      const invalidDto: ProcessDto = { ...processDto, roleName: undefined };
      const req = { user: { userID: 1 } };

      await expect(controller.processRequest(req, invalidDto)).rejects.toThrow(
        new HttpException(
          {
            statusCode: HttpStatus.BAD_REQUEST,
            statusMessage: 'Bad Request',
            responseBody: 'Role name and action taker ID are required for approval',
          },
          HttpStatus.BAD_REQUEST,
        ),
      );
    });

    it('should throw HttpException for missing requestStatusComment on decline', async () => {
      const invalidDto: ProcessDto = {
        ...processDto,
        action: 'decline',
        requestStatusComment: undefined,
      };
      const req = { user: { userID: 1 } };

      await expect(controller.processRequest(req, invalidDto)).rejects.toThrow(
        new HttpException(
          {
            statusCode: HttpStatus.BAD_REQUEST,
            statusMessage: 'Bad Request',
            responseBody: 'Request status comment is required for declining',
          },
          HttpStatus.BAD_REQUEST,
        ),
      );
    });


    it('should handle HttpException from service', async () => {
      const error = new HttpException('Service error', HttpStatus.BAD_REQUEST);
      mockEmployeeRequestService.approveUserRequest.mockRejectedValue(error);
      const req = { user: { userID: 1 } };

      await expect(controller.processRequest(req, processDto)).rejects.toThrow(error);
    });

    it('should wrap non-HttpException errors in HttpException', async () => {
      const error = new Error('Unexpected error');
      mockEmployeeRequestService.approveUserRequest.mockRejectedValue(error);
      const req = { user: { userID: 1 } };

      await expect(controller.processRequest(req, processDto)).rejects.toThrow(
        new HttpException(
          {
            statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
            statusMessage: 'Internal Server Error',
            responseBody: 'Unexpected error',
          },
          HttpStatus.INTERNAL_SERVER_ERROR,
        ),
      );
    });
  });

  describe('searchRequests', () => {
    it('should search requests successfully', async () => {
      const result = {
        items: [{ userRequestID: 1, employeeID: '1234' }],
        meta: { totalItems: 1, itemCount: 1, itemsPerPage: 10, totalPages: 1, currentPage: 1 },
      };
      mockEmployeeRequestService.searchRequests.mockResolvedValue(result);

      const req = { user: { userID: 1 } };
      const response = await controller.searchRequests(req, 'test', 'employeeID,employeeName', 'true', 1, 10);

      expect(mockEmployeeRequestService.searchRequests).toHaveBeenCalledWith(
        'test',
        ['employee_id', 'employee_name'],
        true,
        1,
        10,
      );
      expect(response).toEqual(result);
    });

    it('should use default fields if none provided', async () => {
      const result = {
        items: [],
        meta: { totalItems: 0, itemCount: 0, itemsPerPage: 10, totalPages: 0, currentPage: 1 },
      };
      mockEmployeeRequestService.searchRequests.mockResolvedValue(result);

      const req = { user: { userID: 1 } };
      await controller.searchRequests(req, 'test');

      expect(mockEmployeeRequestService.searchRequests).toHaveBeenCalledWith(
        'test',
        ['employee_id', 'employee_name', 'email'],
        false,
        1,
        10,
      );
    });

    it('should throw BadRequestException for empty search term', async () => {
      const req = { user: { userID: 1 } };
      await expect(controller.searchRequests(req, '')).rejects.toThrow(
        new BadRequestException('Search term is required'),
      );
      await expect(controller.searchRequests(req, '   ')).rejects.toThrow(
        new BadRequestException('Search term is required'),
      );
      expect(mockEmployeeRequestService.searchRequests).not.toHaveBeenCalled();
    });

    it('should handle service errors', async () => {
      const error = new Error('Service error');
      mockEmployeeRequestService.searchRequests.mockRejectedValue(error);

      const req = { user: { userID: 1 } };
      await expect(controller.searchRequests(req, 'test')).rejects.toThrow(error);
    });
  });
});