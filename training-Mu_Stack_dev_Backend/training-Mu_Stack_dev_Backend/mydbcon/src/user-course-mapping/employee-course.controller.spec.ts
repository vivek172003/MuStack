import { Test, TestingModule } from '@nestjs/testing';
import { EmployeeCourseController } from './employee-course.controller';
import { EmployeeCourseService } from './employee-course.service';
import { ValidationService } from '../validations/validation.service';
import { AuthGuard } from '../auth/auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { CreateUserCourseMappingDto } from './dto/create-employee-course.dto';
import { UpdateEmployeeCourseDto } from './dto/update-employee-course.dto';
import { InternalServerErrorException, BadRequestException, NotFoundException } from '@nestjs/common';

describe('EmployeeCourseController', () => {
  let controller: EmployeeCourseController;
  let employeeCourseService: EmployeeCourseService;
  let validationService: ValidationService;

  const mockEmployeeCourseService = {
    create: jest.fn(),
    findByEmployeeID: jest.fn(),
    updateFeedback: jest.fn(),
  };

  const mockValidationService = {
    validateFeedback: jest.fn(),
  };

  const mockRequest = {
    user: {
      userID: 1,
      permissions: [19, 28, 70],
    },
  };

  const mockCreateDto: CreateUserCourseMappingDto = {
    courseID: 1,
    startDate: new Date(),
    ratings: 4,
    feedback: 'Great course',
    dueDate: new Date(),
    completionDate: new Date(),
    createdBy: 1,
    updatedBy: null,
    comments: 'Test comment',
  };

  const mockUpdateDto: UpdateEmployeeCourseDto = {
    courseID: 1,
    ratings: 5,
    feedback: 'Excellent course!',
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EmployeeCourseController],
      providers: [
        {
          provide: EmployeeCourseService,
          useValue: mockEmployeeCourseService,
        },
        {
          provide: ValidationService,
          useValue: mockValidationService,
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<EmployeeCourseController>(EmployeeCourseController);
    employeeCourseService = module.get<EmployeeCourseService>(EmployeeCourseService);
    validationService = module.get<ValidationService>(ValidationService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a course enrollment successfully', async () => {
      const result = {
        message: 'You are enrolled in new Course with ID 1',
        courseID: 1,
        courseName: 'Test Course',
        courseDescription: 'Test Description',
        subtopicsTotal: 10,
        subtopicsCovered: 0,
        courseProgress: 0,
      };

      mockEmployeeCourseService.create.mockResolvedValue(result);

      const response = await controller.create(mockRequest, mockCreateDto);

      expect(employeeCourseService.create).toHaveBeenCalledWith(mockRequest.user.userID, mockCreateDto);
      expect(response).toEqual(result);
    });

    it('should throw InternalServerErrorException when service throws an unexpected error', async () => {
      const errorMessage = 'Failed to enroll';
      mockEmployeeCourseService.create.mockRejectedValue(new Error(errorMessage));

      await expect(controller.create(mockRequest, mockCreateDto)).rejects.toThrow(InternalServerErrorException);
      await expect(controller.create(mockRequest, mockCreateDto)).rejects.toThrow(errorMessage);
      expect(employeeCourseService.create).toHaveBeenCalledWith(mockRequest.user.userID, mockCreateDto);
    });

    it('should handle BadRequestException from service', async () => {
      const errorMessage = 'You are already enrolled in this course';
      mockEmployeeCourseService.create.mockRejectedValue(new BadRequestException(errorMessage));

      await expect(controller.create(mockRequest, mockCreateDto)).rejects.toThrow(BadRequestException);
      await expect(controller.create(mockRequest, mockCreateDto)).rejects.toThrow(errorMessage);
      expect(employeeCourseService.create).toHaveBeenCalledWith(mockRequest.user.userID, mockCreateDto);
    });

    it('should handle NotFoundException from service', async () => {
      const errorMessage = 'Course not found';
      mockEmployeeCourseService.create.mockRejectedValue(new NotFoundException(errorMessage));

      await expect(controller.create(mockRequest, mockCreateDto)).rejects.toThrow(NotFoundException);
      await expect(controller.create(mockRequest, mockCreateDto)).rejects.toThrow(errorMessage);
      expect(employeeCourseService.create).toHaveBeenCalledWith(mockRequest.user.userID, mockCreateDto);
    });

    it('should handle empty DTO', async () => {
      const emptyDto = {} as CreateUserCourseMappingDto;
      const errorMessage = 'Validation failed';
      mockEmployeeCourseService.create.mockRejectedValue(new Error(errorMessage));

      await expect(controller.create(mockRequest, emptyDto)).rejects.toThrow(InternalServerErrorException);
      await expect(controller.create(mockRequest, emptyDto)).rejects.toThrow(errorMessage);
      expect(employeeCourseService.create).toHaveBeenCalledWith(mockRequest.user.userID, emptyDto);
    });
  });

  describe('findByEmployeeID', () => {
    it('should return enrolled courses for the employee', async () => {
      const result = {
        message: 'Success',
        responseBody: [
          {
            courseID: 1,
            courseName: 'Test Course',
            courseDescription: 'Test Description',
            subtopicsCovered: 5,
            subtopicsTotal: 10,
            courseProgress: 50,
            createdBy: 'John Doe',
            enrolledOn: '2025-04-30',
          },
        ],
      };

      mockEmployeeCourseService.findByEmployeeID.mockResolvedValue(result);

      const response = await controller.findByEmployeeID(mockRequest);

      expect(employeeCourseService.findByEmployeeID).toHaveBeenCalledWith(mockRequest.user.userID);
      expect(response).toEqual(result);
    });

    it('should return empty array when no courses are enrolled', async () => {
      const result = {
        message: 'Enroll into any courses',
        responseBody: [],
      };

      mockEmployeeCourseService.findByEmployeeID.mockResolvedValue(result);

      const response = await controller.findByEmployeeID(mockRequest);

      expect(employeeCourseService.findByEmployeeID).toHaveBeenCalledWith(mockRequest.user.userID);
      expect(response).toEqual(result);
    });

    it('should throw InternalServerErrorException when service throws an error', async () => {
      const errorMessage = 'Failed to retrieve courses';
      mockEmployeeCourseService.findByEmployeeID.mockRejectedValue(new Error(errorMessage));

      await expect(controller.findByEmployeeID(mockRequest)).rejects.toThrow(InternalServerErrorException);
      await expect(controller.findByEmployeeID(mockRequest)).rejects.toThrow(errorMessage);
    });

    it('should handle invalid userID in request', async () => {
      const invalidRequest = { user: { userID: undefined } };
      const errorMessage = 'Invalid user ID';
      mockEmployeeCourseService.findByEmployeeID.mockRejectedValue(new Error(errorMessage));

      await expect(controller.findByEmployeeID(invalidRequest as any)).rejects.toThrow(InternalServerErrorException);
      await expect(controller.findByEmployeeID(invalidRequest as any)).rejects.toThrow(errorMessage);
    });
  });

  describe('updateFeedback', () => {
    it('should update feedback successfully', async () => {
      const result = { message: 'Feedback Submitted' };
      mockValidationService.validateFeedback.mockReturnValue({ valid: true, message: '' });
      mockEmployeeCourseService.updateFeedback.mockResolvedValue(result);

      const response = await controller.updateFeedback(mockRequest, mockUpdateDto);

      expect(validationService.validateFeedback).toHaveBeenCalledWith(mockUpdateDto.feedback);
      expect(employeeCourseService.updateFeedback).toHaveBeenCalledWith(mockRequest.user.userID, mockUpdateDto);
      expect(response).toEqual(result);
    });

    it('should throw BadRequestException if courseID is missing', async () => {
      const invalidDto = { ...mockUpdateDto, courseID: undefined };

      await expect(controller.updateFeedback(mockRequest, invalidDto as any)).rejects.toThrow(BadRequestException);
      await expect(controller.updateFeedback(mockRequest, invalidDto as any)).rejects.toThrow(
        'courseID, ratings, and feedback are required',
      );
    });

    it('should throw BadRequestException if ratings is missing', async () => {
      const invalidDto = { ...mockUpdateDto, ratings: undefined };

      await expect(controller.updateFeedback(mockRequest, invalidDto as any)).rejects.toThrow(BadRequestException);
      await expect(controller.updateFeedback(mockRequest, invalidDto as any)).rejects.toThrow(
        'courseID, ratings, and feedback are required',
      );
    });

    it('should throw BadRequestException if feedback is missing', async () => {
      const invalidDto = { ...mockUpdateDto, feedback: undefined };

      await expect(controller.updateFeedback(mockRequest, invalidDto as any)).rejects.toThrow(BadRequestException);
      await expect(controller.updateFeedback(mockRequest, invalidDto as any)).rejects.toThrow(
        'courseID, ratings, and feedback are required',
      );
    });

    it('should throw BadRequestException if feedback validation fails', async () => {
      const errorMessage = 'Invalid feedback text';
      mockValidationService.validateFeedback.mockReturnValue({ valid: false, message: errorMessage });

      await expect(controller.updateFeedback(mockRequest, mockUpdateDto)).rejects.toThrow(BadRequestException);
      await expect(controller.updateFeedback(mockRequest, mockUpdateDto)).rejects.toThrow(errorMessage);
      expect(validationService.validateFeedback).toHaveBeenCalledWith(mockUpdateDto.feedback);
    });

    it('should throw BadRequestException if ratings is out of range', async () => {
      const invalidDto = { ...mockUpdateDto, ratings: 6 };
      mockValidationService.validateFeedback.mockReturnValue({ valid: true, message: '' });

      await expect(controller.updateFeedback(mockRequest, invalidDto)).rejects.toThrow(BadRequestException);
      await expect(controller.updateFeedback(mockRequest, invalidDto)).rejects.toThrow('Rating must be a number between 1 and 5');
    });

    it('should throw BadRequestException if ratings is less than 1', async () => {
      const invalidDto = { ...mockUpdateDto, ratings: 0 };
      mockValidationService.validateFeedback.mockReturnValue({ valid: true, message: '' });

      await expect(controller.updateFeedback(mockRequest, invalidDto)).rejects.toThrow(BadRequestException);
      await expect(controller.updateFeedback(mockRequest, invalidDto)).rejects.toThrow('Rating must be a number between 1 and 5');
    });

    it('should throw NotFoundException if course is not found', async () => {
      const errorMessage = 'Invalid CourseID!!';
      mockValidationService.validateFeedback.mockReturnValue({ valid: true, message: '' });
      mockEmployeeCourseService.updateFeedback.mockRejectedValue(new NotFoundException(errorMessage));

      await expect(controller.updateFeedback(mockRequest, mockUpdateDto)).rejects.toThrow(NotFoundException);
      await expect(controller.updateFeedback(mockRequest, mockUpdateDto)).rejects.toThrow(errorMessage);
    });

    it('should throw NotFoundException if user is not enrolled', async () => {
      const errorMessage = 'You are not enrolled in this course';
      mockValidationService.validateFeedback.mockReturnValue({ valid: true, message: '' });
      mockEmployeeCourseService.updateFeedback.mockRejectedValue(new NotFoundException(errorMessage));

      await expect(controller.updateFeedback(mockRequest, mockUpdateDto)).rejects.toThrow(NotFoundException);
      await expect(controller.updateFeedback(mockRequest, mockUpdateDto)).rejects.toThrow(errorMessage);
    });

    it('should rethrow Error on unexpected service error', async () => {
      const errorMessage = 'Unexpected error';
      mockValidationService.validateFeedback.mockReturnValue({ valid: true, message: '' });
      mockEmployeeCourseService.updateFeedback.mockRejectedValue(new Error(errorMessage));

      await expect(controller.updateFeedback(mockRequest, mockUpdateDto)).rejects.toThrow(Error);
      await expect(controller.updateFeedback(mockRequest, mockUpdateDto)).rejects.toThrow(errorMessage);
    });

    it('should handle non-numeric ratings', async () => {
      const invalidDto = { ...mockUpdateDto, ratings: 'invalid' as any };
      mockValidationService.validateFeedback.mockReturnValue({ valid: true, message: '' });

      await expect(controller.updateFeedback(mockRequest, invalidDto)).rejects.toThrow(BadRequestException);
      await expect(controller.updateFeedback(mockRequest, invalidDto)).rejects.toThrow('Rating must be a number between 1 and 5');
    });
  });
});