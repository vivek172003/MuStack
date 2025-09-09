import { Test, TestingModule } from '@nestjs/testing';
import { MaterialsController } from './materials.controller';
import { MaterialsService } from './materials.service';
import { ValidationService } from '../validations/validation.service';
import { JwtService } from '@nestjs/jwt';
import { BadRequestException, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { CreateMaterialDto } from './dto/create-materials.dto';
import { UpdateMaterialDto } from './dto/update-materials.dto';
import { CoursesLookup } from '../courses-lookup/entity/courses.entity';

describe('MaterialsController', () => {
  let controller: MaterialsController;
  let materialsService: jest.Mocked<MaterialsService>;
  let validationService: jest.Mocked<ValidationService>;
  let jwtService: jest.Mocked<JwtService>;

  // Define mock services with explicit method mocks
  const mockMaterialsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findByCourseID: jest.fn(),
    update: jest.fn(),
    toggleIsActive: jest.fn(),
  };

  const mockValidationService = {
    validateForumText: jest.fn(),
    isValidURL: jest.fn(),
    validateCourseID: jest.fn(),
  };

  const mockJwtService = {
    verifyAsync: jest.fn(),
    verify: jest.fn(),
  };

  // Mock CoursesLookup object matching the CoursesLookup entity
  const mockCourse: CoursesLookup = {
    pk_course_id: 1,
    course_title: 'Test Course',
    course_description: 'Test Course Description',
    course_duration: { duration: 30, metrics: 'days' },
    prerequisite: 'None',
    course_intro: [{ heading: 'Intro', content: ['Welcome to the course'] }],
    is_active: true,
    created_by: 1,
    created_date: new Date(),
    updated_by: null,
    updated_date: null,
    comments: 'Test Comments',
    userCourseMapping: [],
    topic_course_map: [],
    referenceMaterials: [],
    forums: [],
    createdBy: null,
    updatedBy: null,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MaterialsController],
      providers: [
        { provide: MaterialsService, useValue: mockMaterialsService },
        { provide: ValidationService, useValue: mockValidationService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    controller = module.get<MaterialsController>(MaterialsController);
    materialsService = module.get(MaterialsService) as jest.Mocked<MaterialsService>;
    validationService = module.get(ValidationService) as jest.Mocked<ValidationService>;
    jwtService = module.get(JwtService) as jest.Mocked<JwtService>;

    // Reset mocks before each test to avoid state leakage
    jest.clearAllMocks();

    // Mock JwtService.verifyAsync to return a user payload
    mockJwtService.verifyAsync.mockResolvedValue({ userID: 1 });
    mockJwtService.verify.mockReturnValue({ userID: 1 });
  });

  describe('create', () => {
    const createMaterialDto: CreateMaterialDto = {
      courseID: 1,
      materialTitle: 'Test Material',
      materialDescription: 'Test Description',
      referenceMaterialPath: 'https://example.com',
      comments: 'Test Comments',
    };

    const request = { user: { userID: 1 } };

    it('should create a material successfully', async () => {
      validationService.validateForumText
        .mockReturnValueOnce({ valid: true, normalizedText: 'Test Material' })
        .mockReturnValueOnce({ valid: true, normalizedText: 'Test Description' })
        .mockReturnValueOnce({ valid: true, normalizedText: 'Test Comments' });
      validationService.isValidURL.mockReturnValue(true);
      validationService.validateCourseID.mockReturnValue({ valid: true, message: '' });
      materialsService.create.mockResolvedValue({
        message: 'Successfully created a reference material',
        responseBody: { material: { referenceMaterialID: 1, ...createMaterialDto } },
      });

      const result = await controller.create(request, createMaterialDto);
      expect(result).toEqual({
        message: 'Successfully created a reference material',
        responseBody: { material: { referenceMaterialID: 1, ...createMaterialDto } },
      });
      expect(materialsService.create).toHaveBeenCalledWith(1, {
        ...createMaterialDto,
        materialTitle: 'Test Material',
        materialDescription: 'Test Description',
        comments: 'Test Comments',
      });
    });

    it('should throw BadRequestException for invalid material title', async () => {
      validationService.validateForumText.mockReturnValueOnce({
        valid: false,
        message: 'Invalid title',
      });
      await expect(controller.create(request, createMaterialDto)).rejects.toThrow(
        new BadRequestException('Material title: Invalid title'),
      );
    });

    it('should throw BadRequestException for invalid material description', async () => {
      validationService.validateForumText
        .mockReturnValueOnce({ valid: true, normalizedText: 'Test Material' })
        .mockReturnValueOnce({ valid: false, message: 'Invalid description' });
      await expect(controller.create(request, createMaterialDto)).rejects.toThrow(
        new BadRequestException('Material description: Invalid description'),
      );
    });

    it('should throw BadRequestException for invalid URL', async () => {
      validationService.validateForumText
        .mockReturnValueOnce({ valid: true, normalizedText: 'Test Material' })
        .mockReturnValueOnce({ valid: true, normalizedText: 'Test Description' });
      validationService.isValidURL.mockReturnValue(false);
      await expect(controller.create(request, createMaterialDto)).rejects.toThrow(
        new BadRequestException('Reference material path must be a valid URL'),
      );
    });

    it('should throw BadRequestException for invalid comments', async () => {
      validationService.validateForumText
        .mockReturnValueOnce({ valid: true, normalizedText: 'Test Material' })
        .mockReturnValueOnce({ valid: true, normalizedText: 'Test Description' })
        .mockReturnValueOnce({ valid: false, message: 'Invalid comments' });
      validationService.isValidURL.mockReturnValue(true);
      
      // Don't mock validateCourseID here to avoid reaching the service call
      await expect(controller.create(request, createMaterialDto)).rejects.toThrow(
        new BadRequestException('Comments: Invalid comments'),
      );
    });

    it('should throw BadRequestException for invalid courseID', async () => {
      validationService.validateForumText
        .mockReturnValueOnce({ valid: true, normalizedText: 'Test Material' })
        .mockReturnValueOnce({ valid: true, normalizedText: 'Test Description' })
        .mockReturnValueOnce({ valid: true, normalizedText: 'Test Comments' });
      validationService.isValidURL.mockReturnValue(true);
      validationService.validateCourseID.mockReturnValue({
        valid: false,
        message: 'Invalid course ID',
      });
      
      await expect(controller.create(request, createMaterialDto)).rejects.toThrow(
        new BadRequestException('Invalid course ID'),
      );
    });

    it('should throw error from service', async () => {
      validationService.validateForumText
        .mockReturnValueOnce({ valid: true, normalizedText: 'Test Material' })
        .mockReturnValueOnce({ valid: true, normalizedText: 'Test Description' })
        .mockReturnValueOnce({ valid: true, normalizedText: 'Test Comments' });
      validationService.isValidURL.mockReturnValue(true);
      validationService.validateCourseID.mockReturnValue({ valid: true, message: '' });
      materialsService.create.mockRejectedValue(new Error('Service error'));
      await expect(controller.create(request, createMaterialDto)).rejects.toThrow('Service error');
    });
  });

  describe('find', () => {
    const request = { user: { userID: 1 } };

    it('should find materials by courseID successfully', async () => {
      validationService.validateCourseID.mockReturnValue({ valid: true, message: '' });
      materialsService.findByCourseID.mockResolvedValue([
        {
          pk_reference_material_id: 1,
          fk_course_id: 1,
          material_title: 'Test Material',
          reference_material_path: 'https://example.com',
          material_description: 'Test Description',
          is_active: true,
          created_by: 1,
          created_by_name: 'User',
          created_date: new Date(),
          updated_by: null,
          updated_by_name: null,
          updated_date: null,
          course_title: 'Test Course',
        },
      ]);

      const result = await controller.find(request, '1');
      expect(result).toEqual({
        responseBody: [
          {
            referenceMaterialID: 1,
            materialTitle: 'Test Material',
            materialPath: 'https://example.com',
            materialDescription: 'Test Description',
            isActive: true,
            createdBy: 1,
            createdByName: 'User',
            materialDate: expect.any(String),
            updatedBy: null,
            updatedByName: null,
            updatedDate: null,
          },
        ],
      });
    });

    it('should throw BadRequestException for invalid courseID', async () => {
      validationService.validateCourseID.mockReturnValue({
        valid: false,
        message: 'Invalid course ID',
      });
      await expect(controller.find(request, 'invalid')).rejects.toThrow(
        new BadRequestException('Invalid course ID'),
      );
    });

    it('should throw NotFoundException when no materials found for courseID', async () => {
      validationService.validateCourseID.mockReturnValue({ valid: true, message: '' });
      materialsService.findByCourseID.mockResolvedValue([]);
      await expect(controller.find(request, '1')).rejects.toThrow(
        new NotFoundException('No reference materials found for this course.'),
      );
    });

    it('should find all materials successfully when no courseID provided', async () => {
      materialsService.findAll.mockResolvedValue({
        message: 'Success',
        responseBody: [{ referenceMaterialID: 1 }],
      });
      const result = await controller.find(request);
      expect(result).toEqual({ responseBody: [{ referenceMaterialID: 1 }] });
    });

    it('should throw InternalServerErrorException on service error', async () => {
      materialsService.findAll.mockRejectedValue(new Error('Service error'));
      await expect(controller.find(request)).rejects.toThrow(
        new InternalServerErrorException('Failed to retrieve reference materials.'),
      );
    });
  });

  describe('update', () => {
    const updateMaterialDto: UpdateMaterialDto = {
      referenceMaterialID: 1,
      courseID: 1,
      materialTitle: 'Updated Material',
      materialDescription: 'Updated Description',
      referenceMaterialPath: 'https://example.com',
      comments: 'Updated Comments',
    };

    const request = { user: { userID: 1 } };

    it('should update a material successfully', async () => {
      validationService.validateForumText
        .mockReturnValueOnce({ valid: true, normalizedText: 'Updated Material' })
        .mockReturnValueOnce({ valid: true, normalizedText: 'Updated Description' })
        .mockReturnValueOnce({ valid: true, normalizedText: 'Updated Comments' });
      validationService.isValidURL.mockReturnValue(true);
      validationService.validateCourseID.mockReturnValue({ valid: true, message: '' });
      materialsService.update.mockResolvedValue({
        pk_reference_material_id: 1,
        fk_course_id: 1,
        material_title: 'Updated Material',
        material_description: 'Updated Description',
        reference_material_path: 'https://example.com',
        course: mockCourse,
        is_active: true,
        created_by: 1,
        created_date: new Date(),
        updated_by: 1,
        updated_date: new Date(),
        comments: 'Updated Comments',
        createdBy: null,
        updatedBy: null,
      });

      const result = await controller.update(request, updateMaterialDto);
      expect(result).toEqual({
        responseBody: {
          referenceMaterialID: 1,
          materialTitle: 'Updated Material',
          materialPath: 'https://example.com',
          materialDescription: 'Updated Description',
          courseID: 1,
          isActive: true,
          updatedBy: 1,
          updatedDate: expect.any(Date),
        },
      });
    });

    it('should throw BadRequestException if referenceMaterialID is missing', async () => {
      const invalidDto = { ...updateMaterialDto, referenceMaterialID: undefined };
      await expect(controller.update(request, invalidDto)).rejects.toThrow(
        new BadRequestException('referenceMaterialID is required'),
      );
    });

    it('should throw BadRequestException if referenceMaterialID is invalid', async () => {
      // Create a dto with NaN value that will pass the first check but fail the second
      const invalidDto = { ...updateMaterialDto };
      Object.defineProperty(invalidDto, 'referenceMaterialID', {
        value: NaN,
        enumerable: true
      });
      
      await expect(controller.update(request, invalidDto)).rejects.toThrow(
        new BadRequestException('referenceMaterialID is required'),
      );
    });

    it('should throw BadRequestException for invalid material title', async () => {
      validationService.validateForumText.mockReturnValueOnce({
        valid: false,
        message: 'Invalid title',
      });
      
      await expect(controller.update(request, updateMaterialDto)).rejects.toThrow(
        new BadRequestException('Material title: Invalid title'),
      );
    });

    it('should throw BadRequestException for invalid material description', async () => {
      validationService.validateForumText
        .mockReturnValueOnce({ valid: true, normalizedText: 'Updated Material' })
        .mockReturnValueOnce({ valid: false, message: 'Invalid description' });
      
      await expect(controller.update(request, updateMaterialDto)).rejects.toThrow(
        new BadRequestException('Material description: Invalid description'),
      );
    });

    it('should throw BadRequestException for invalid URL', async () => {
      validationService.validateForumText
        .mockReturnValueOnce({ valid: true, normalizedText: 'Updated Material' })
        .mockReturnValueOnce({ valid: true, normalizedText: 'Updated Description' });
      validationService.isValidURL.mockReturnValue(false);
      
      await expect(controller.update(request, updateMaterialDto)).rejects.toThrow(
        new BadRequestException('Material path must be a valid URL'),
      );
    });

    it('should throw BadRequestException for invalid comments', async () => {
      validationService.validateForumText
        .mockReturnValueOnce({ valid: true, normalizedText: 'Updated Material' })
        .mockReturnValueOnce({ valid: true, normalizedText: 'Updated Description' })
        .mockReturnValueOnce({ valid: false, message: 'Invalid comments' });
      validationService.isValidURL.mockReturnValue(true);
      
      await expect(controller.update(request, updateMaterialDto)).rejects.toThrow(
        new BadRequestException('Comments: Invalid comments'),
      );
    });

    it('should throw BadRequestException for invalid courseID', async () => {
      validationService.validateForumText
        .mockReturnValueOnce({ valid: true, normalizedText: 'Updated Material' })
        .mockReturnValueOnce({ valid: true, normalizedText: 'Updated Description' })
        .mockReturnValueOnce({ valid: true, normalizedText: 'Updated Comments' });
      validationService.isValidURL.mockReturnValue(true);
      validationService.validateCourseID.mockReturnValue({
        valid: false,
        message: 'Invalid course ID',
      });
      
      await expect(controller.update(request, updateMaterialDto)).rejects.toThrow(
        new BadRequestException('Invalid course ID'),
      );
    });

    it('should throw error from service', async () => {
      validationService.validateForumText
        .mockReturnValueOnce({ valid: true, normalizedText: 'Updated Material' })
        .mockReturnValueOnce({ valid: true, normalizedText: 'Updated Description' })
        .mockReturnValueOnce({ valid: true, normalizedText: 'Updated Comments' });
      validationService.isValidURL.mockReturnValue(true);
      validationService.validateCourseID.mockReturnValue({ valid: true, message: '' });
      materialsService.update.mockRejectedValue(new Error('Service error'));
      await expect(controller.update(request, updateMaterialDto)).rejects.toThrow('Service error');
    });
  });

  describe('toggleIsActive', () => {
    const request = { user: { userID: 1 } };
    const body = { referenceMaterialID: 1, comments: 'Toggle comments' };

    it('should toggle isActive successfully', async () => {
      validationService.validateForumText.mockReturnValue({
        valid: true,
        normalizedText: 'Toggle comments',
      });
      materialsService.toggleIsActive.mockResolvedValue({
        pk_reference_material_id: 1,
        fk_course_id: 1,
        material_title: 'Test Material',
        material_description: 'Test Description',
        reference_material_path: 'https://example.com',
        course: mockCourse,
        is_active: false,
        created_by: 1,
        created_date: new Date(),
        updated_by: 1,
        updated_date: new Date(),
        comments: 'Toggle comments',
        createdBy: null,
        updatedBy: null,
      });

      const result = await controller.toggleIsActive(request, body);
      expect(result).toEqual({
        statusMessage: 'Reference Material active status updated successfully',
        isActive: false,
        comments: 'Toggle comments',
      });
    });

    it('should throw BadRequestException if referenceMaterialID is missing', async () => {
      const invalidBody = { ...body, referenceMaterialID: undefined };
      await expect(controller.toggleIsActive(request, invalidBody)).rejects.toThrow(
        new BadRequestException('referenceMaterialID is required'),
      );
    });

    it('should throw BadRequestException if referenceMaterialID is invalid', async () => {
      // Create an object with NaN value that will pass the first check but fail the second
      const invalidBody = { ...body };
      Object.defineProperty(invalidBody, 'referenceMaterialID', {
        value: NaN,
        enumerable: true
      });
      
      await expect(controller.toggleIsActive(request, invalidBody)).rejects.toThrow(
        new BadRequestException('referenceMaterialID is required'),
      );
    });

    it('should throw BadRequestException for invalid comments', async () => {
      validationService.validateForumText.mockReturnValue({
        valid: false,
        message: 'Invalid comments',
      });
      
      await expect(controller.toggleIsActive(request, body)).rejects.toThrow(
        new BadRequestException('Comments: Invalid comments'),
      );
    });

    it('should throw error from service', async () => {
      validationService.validateForumText.mockReturnValue({
        valid: true,
        normalizedText: 'Toggle comments',
      });
      materialsService.toggleIsActive.mockRejectedValue(new Error('Service error'));
      await expect(controller.toggleIsActive(request, body)).rejects.toThrow('Service error');
    });
  });
});