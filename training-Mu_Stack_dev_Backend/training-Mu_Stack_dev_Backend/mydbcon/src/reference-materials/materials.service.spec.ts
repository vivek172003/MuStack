import { Test, TestingModule } from '@nestjs/testing';
import { MaterialsService } from './materials.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ReferenceMaterial } from './entity/materials.entity';
import { CoursesLookup } from '../courses-lookup/entity/courses.entity';
import { DataSource, EntityMetadata, Repository } from 'typeorm';
import { BadRequestException, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { CreateMaterialDto } from './dto/create-materials.dto';
import { UpdateMaterialDto } from './dto/update-materials.dto';

describe('MaterialsService', () => {
  let service: MaterialsService;
  let materialRepository: jest.Mocked<Repository<ReferenceMaterial>>;
  let courseRepository: jest.Mocked<Repository<CoursesLookup>>;
  let dataSource: jest.Mocked<DataSource>;

  const mockMaterialRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
  };

  const mockCourseRepository = {
    findOne: jest.fn(),
  };

  const mockDataSource = {
    getMetadata: jest.fn(),
    query: jest.fn(),
    createQueryRunner: jest.fn(),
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

  // Mock EntityMetadata for getMetadata
  const mockEntityMetadata: Partial<EntityMetadata> = {
    schema: 'mustack',
    tableName: 'courses_lookup',
    connection: {} as any,
    tableMetadataArgs: {
      name: 'courses_lookup',
      type: 'regular',
      schema: 'mustack',
    } as any,
    // Minimal properties to satisfy EntityMetadata type
    columns: [],
    relations: [],
    indices: [],
    uniques: [],
    checks: [],
    exclusions: [],
    listeners: [],
    synchronize: false,
    // Add a dummy @instanceof to satisfy TypeScript
    '@instanceof': Symbol('EntityMetadata'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MaterialsService,
        { provide: getRepositoryToken(ReferenceMaterial), useValue: mockMaterialRepository },
        { provide: getRepositoryToken(CoursesLookup), useValue: mockCourseRepository },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<MaterialsService>(MaterialsService);
    materialRepository = module.get(getRepositoryToken(ReferenceMaterial)) as jest.Mocked<Repository<ReferenceMaterial>>;
    courseRepository = module.get(getRepositoryToken(CoursesLookup)) as jest.Mocked<Repository<CoursesLookup>>;
    dataSource = module.get(DataSource) as jest.Mocked<DataSource>;
  });

  describe('create', () => {
    const createMaterialDto: CreateMaterialDto = {
      courseID: 1,
      materialTitle: 'Test Material',
      materialDescription: 'Test Description',
      referenceMaterialPath: 'https://example.com',
      comments: 'Test Comments',
    };

    it('should create a material successfully', async () => {
      courseRepository.findOne.mockResolvedValue(mockCourse);
      materialRepository.create.mockReturnValue({
        fk_course_id: 1,
        material_title: 'Test Material',
        material_description: 'Test Description',
        reference_material_path: 'https://example.com',
        created_by: 1,
        comments: 'Test Comments',
        pk_reference_material_id: 0,
        course: null,
        is_active: true,
        created_date: new Date(),
        updated_by: null,
        updated_date: null,
        createdBy: null,
        updatedBy: null,
      });
      materialRepository.save.mockResolvedValue({
        pk_reference_material_id: 1,
        fk_course_id: 1,
        material_title: 'Test Material',
        material_description: 'Test Description',
        reference_material_path: 'https://example.com',
        course: null,
        is_active: true,
        created_by: 1,
        created_date: new Date(),
        updated_by: null,
        updated_date: null,
        comments: 'Test Comments',
        createdBy: null,
        updatedBy: null,
      });

      const result = await service.create(1, createMaterialDto);
      expect(result).toEqual({
        message: 'Successfully created a reference material',
        responseBody: {
          material: {
            referenceMaterialID: 1,
            courseID: 1,
            materialTitle: 'Test Material',
            materialDescription: 'Test Description',
            referenceMaterialPath: 'https://example.com',
            createdBy: 1,
            comments: 'Test Comments',
            createdDate: expect.any(Date),
          },
        },
      });
    });

    it('should throw BadRequestException for invalid courseID', async () => {
      await expect(service.create(1, { ...createMaterialDto, courseID: NaN })).rejects.toThrow(
        new BadRequestException('Invalid course ID'),
      );
    });

    it('should throw NotFoundException if course not found', async () => {
      courseRepository.findOne.mockResolvedValue(null);
      await expect(service.create(1, createMaterialDto)).rejects.toThrow(
        new NotFoundException('Course not found'),
      );
    });

    it('should throw error from repository', async () => {
      courseRepository.findOne.mockResolvedValue(mockCourse);
      materialRepository.create.mockReturnValue({
        fk_course_id: 1,
        material_title: 'Test Material',
        material_description: 'Test Description',
        reference_material_path: 'https://example.com',
        created_by: 1,
        comments: 'Test Comments',
        pk_reference_material_id: 0,
        course: null,
        is_active: true,
        created_date: new Date(),
        updated_by: null,
        updated_date: null,
        createdBy: null,
        updatedBy: null,
      });
      materialRepository.save.mockRejectedValue(new Error('Database error'));
      await expect(service.create(1, createMaterialDto)).rejects.toThrow('Database error');
    });
  });

  describe('findAll', () => {
    it('should find all materials successfully', async () => {
      dataSource.getMetadata.mockReturnValue(mockEntityMetadata as EntityMetadata);
      dataSource.query.mockResolvedValue([
        {
          pk_reference_material_id: 1,
          fk_course_id: 1,
          course_title: 'Test Course',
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
        },
      ]);

      const result = await service.findAll();
      expect(result).toEqual({
        message: 'Reference materials and courses fetched successfully',
        responseBody: [
          {
            referenceMaterialID: 1,
            courseID: 1,
            courseName: 'Test Course',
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

    it('should throw InternalServerErrorException on query error', async () => {
      dataSource.getMetadata.mockReturnValue(mockEntityMetadata as EntityMetadata);
      dataSource.query.mockRejectedValue(new Error('Query error'));
      await expect(service.findAll()).rejects.toThrow(
        new InternalServerErrorException('Failed to retrieve reference materials'),
      );
    });
  });

  describe('findOne', () => {
    it('should find a material successfully', async () => {
      materialRepository.findOne.mockResolvedValue({
        pk_reference_material_id: 1,
        fk_course_id: 1,
        material_title: 'Test Material',
        material_description: 'Test Description',
        reference_material_path: 'https://example.com',
        course: null,
        is_active: true,
        created_by: 1,
        created_date: new Date(),
        updated_by: null,
        updated_date: null,
        comments: 'Test Comments',
        createdBy: null,
        updatedBy: null,
      });

      const result = await service.findOne(1);
      expect(result).toEqual({
        pk_reference_material_id: 1,
        fk_course_id: 1,
        material_title: 'Test Material',
        material_description: 'Test Description',
        reference_material_path: 'https://example.com',
        course: null,
        is_active: true,
        created_by: 1,
        created_date: expect.any(Date),
        updated_by: null,
        updated_date: null,
        comments: 'Test Comments',
        createdBy: null,
        updatedBy: null,
      });
    });

    it('should throw NotFoundException if material not found', async () => {
      materialRepository.findOne.mockResolvedValue(null);
      await expect(service.findOne(1)).rejects.toThrow(new NotFoundException('Material not found'));
    });

    it('should throw error from repository', async () => {
      materialRepository.findOne.mockRejectedValue(new Error('Database error'));
      await expect(service.findOne(1)).rejects.toThrow('Database error');
    });
  });

  describe('findByCourseID', () => {
    it('should find materials by courseID successfully', async () => {
      dataSource.query.mockResolvedValue([
        {
          pk_reference_material_id: 1,
          fk_course_id: 1,
          course_title: 'Test Course',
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
        },
      ]);

      const result = await service.findByCourseID(1);
      expect(result).toEqual([
        {
          pk_reference_material_id: 1,
          fk_course_id: 1,
          course_title: 'Test Course',
          material_title: 'Test Material',
          reference_material_path: 'https://example.com',
          material_description: 'Test Description',
          is_active: true,
          created_by: 1,
          created_by_name: 'User',
          created_date: expect.any(Date),
          updated_by: null,
          updated_by_name: null,
          updated_date: null,
        },
      ]);
    });

    it('should return empty array if no materials found', async () => {
      dataSource.query.mockResolvedValue([]);
      const result = await service.findByCourseID(1);
      expect(result).toEqual([]);
    });

    it('should throw InternalServerErrorException on query error', async () => {
      dataSource.query.mockRejectedValue(new Error('Query error'));
      await expect(service.findByCourseID(1)).rejects.toThrow(
        new InternalServerErrorException('Failed to retrieve materials for the course'),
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

    it('should update a material successfully', async () => {
      materialRepository.findOne.mockResolvedValue({
        pk_reference_material_id: 1,
        fk_course_id: 1,
        material_title: 'Test Material',
        material_description: 'Test Description',
        reference_material_path: 'https://example.com',
        course: null,
        is_active: true,
        created_by: 1,
        created_date: new Date(),
        updated_by: null,
        updated_date: null,
        comments: 'Test Comments',
        createdBy: null,
        updatedBy: null,
      });
      courseRepository.findOne.mockResolvedValue(mockCourse);
      const mockQueryRunner = {
        connect: jest.fn(),
        startTransaction: jest.fn(),
        query: jest.fn().mockResolvedValue({}),
        manager: {
          save: jest.fn().mockResolvedValue({
            pk_reference_material_id: 1,
            fk_course_id: 1,
            material_title: 'Updated Material',
            material_description: 'Updated Description',
            reference_material_path: 'https://example.com',
            course: null,
            is_active: true,
            created_by: 1,
            created_date: new Date(),
            updated_by: 1,
            updated_date: new Date(),
            comments: 'Updated Comments',
            createdBy: null,
            updatedBy: null,
          }),
        },
        commitTransaction: jest.fn(),
        rollbackTransaction: jest.fn(),
        release: jest.fn(),
      };
      dataSource.createQueryRunner.mockReturnValue(mockQueryRunner as any);

      const result = await service.update(1, updateMaterialDto, 1);
      expect(result).toEqual({
        pk_reference_material_id: 1,
        fk_course_id: 1,
        material_title: 'Updated Material',
        material_description: 'Updated Description',
        reference_material_path: 'https://example.com',
        course: null,
        is_active: true,
        created_by: 1,
        created_date: expect.any(Date),
        updated_by: 1,
        updated_date: expect.any(Date),
        comments: 'Updated Comments',
        createdBy: null,
        updatedBy: null,
      });
    });

    it('should throw NotFoundException if material not found', async () => {
      materialRepository.findOne.mockResolvedValue(null);
      await expect(service.update(1, updateMaterialDto, 1)).rejects.toThrow(
        new NotFoundException('Material not found'),
      );
    });

    it('should throw NotFoundException if course not found', async () => {
      materialRepository.findOne.mockResolvedValue({
        pk_reference_material_id: 1,
        fk_course_id: 1,
        material_title: 'Test Material',
        material_description: 'Test Description',
        reference_material_path: 'https://example.com',
        course: null,
        is_active: true,
        created_by: 1,
        created_date: new Date(),
        updated_by: null,
        updated_date: null,
        comments: 'Test Comments',
        createdBy: null,
        updatedBy: null,
      });
      courseRepository.findOne.mockResolvedValue(null);
      await expect(service.update(1, updateMaterialDto, 1)).rejects.toThrow(
        new NotFoundException('Course with ID 1 not found'),
      );
    });

    it('should throw InternalServerErrorException on transaction error', async () => {
      materialRepository.findOne.mockResolvedValue({
        pk_reference_material_id: 1,
        fk_course_id: 1,
        material_title: 'Test Material',
        material_description: 'Test Description',
        reference_material_path: 'https://example.com',
        course: null,
        is_active: true,
        created_by: 1,
        created_date: new Date(),
        updated_by: null,
        updated_date: null,
        comments: 'Test Comments',
        createdBy: null,
        updatedBy: null,
      });
      courseRepository.findOne.mockResolvedValue(mockCourse);
      const mockQueryRunner = {
        connect: jest.fn(),
        startTransaction: jest.fn(),
        query: jest.fn().mockRejectedValue(new Error('Transaction error')),
        manager: { save: jest.fn() },
        commitTransaction: jest.fn(),
        rollbackTransaction: jest.fn(),
        release: jest.fn(),
      };
      dataSource.createQueryRunner.mockReturnValue(mockQueryRunner as any);

      await expect(service.update(1, updateMaterialDto, 1)).rejects.toThrow(
        new InternalServerErrorException('Failed to update material'),
      );
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
    });
  });

  describe('toggleIsActive', () => {
    it('should toggle isActive successfully', async () => {
      materialRepository.findOne.mockResolvedValue({
        pk_reference_material_id: 1,
        fk_course_id: 1,
        material_title: 'Test Material',
        material_description: 'Test Description',
        reference_material_path: 'https://example.com',
        course: null,
        is_active: true,
        created_by: 1,
        created_date: new Date(),
        updated_by: null,
        updated_date: null,
        comments: 'Test Comments',
        createdBy: null,
        updatedBy: null,
      });
      materialRepository.save.mockResolvedValue({
        pk_reference_material_id: 1,
        fk_course_id: 1,
        material_title: 'Test Material',
        material_description: 'Test Description',
        reference_material_path: 'https://example.com',
        course: null,
        is_active: false,
        created_by: 1,
        created_date: new Date(),
        updated_by: 1,
        updated_date: new Date(),
        comments: 'Toggle Comments',
        createdBy: null,
        updatedBy: null,
      });

      const result = await service.toggleIsActive(1, 'Toggle Comments', 1);
      expect(result).toEqual({
        pk_reference_material_id: 1,
        fk_course_id: 1,
        material_title: 'Test Material',
        material_description: 'Test Description',
        reference_material_path: 'https://example.com',
        course: null,
        is_active: false,
        created_by: 1,
        created_date: expect.any(Date),
        updated_by: 1,
        updated_date: expect.any(Date),
        comments: 'Toggle Comments',
        createdBy: null,
        updatedBy: null,
      });
    });

    it('should throw NotFoundException if material not found', async () => {
      materialRepository.findOne.mockResolvedValue(null);
      await expect(service.toggleIsActive(1, 'Toggle Comments', 1)).rejects.toThrow(
        new NotFoundException('Material not found'),
      );
    });

    it('should throw InternalServerErrorException on save error', async () => {
      materialRepository.findOne.mockResolvedValue({
        pk_reference_material_id: 1,
        fk_course_id: 1,
        material_title: 'Test Material',
        material_description: 'Test Description',
        reference_material_path: 'https://example.com',
        course: null,
        is_active: true,
        created_by: 1,
        created_date: new Date(),
        updated_by: null,
        updated_date: null,
        comments: 'Test Comments',
        createdBy: null,
        updatedBy: null,
      });
      materialRepository.save.mockRejectedValue(new Error('Save error'));
      await expect(service.toggleIsActive(1, 'Toggle Comments', 1)).rejects.toThrow(
        new InternalServerErrorException('Failed to toggle active status'),
      );
    });
  });
});