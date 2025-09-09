import { Test, TestingModule } from '@nestjs/testing';
import { EmployeeCourseService } from './employee-course.service';
import { Repository, DataSource } from 'typeorm';
import { UserCourseMapping } from './entity/employee-course.entity';
import { CoursesLookup } from '../courses-lookup/entity/courses.entity';
import { UserDetails } from '../user-details/entity/employee.entity';
import { TopicCourseMapping } from '../topic_course_mapping/entity/topic_course_mapping.entity';
import { Subtopic } from '../subtopics-lookup/entity/subtopics.entity';
import { UserTopicMapping } from '../user-topic-mapping/entity/employee-topic-map.entity';
import { UserSubtopicMapping } from '../user-subtopic-mapping/entity/user-subtopic-mapping.entity';
import { UserNotificationService } from '../user-notification-mapping/user-notification.service';
import { CreateUserCourseMappingDto } from './dto/create-employee-course.dto';
import { UpdateEmployeeCourseDto } from './dto/update-employee-course.dto';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, InternalServerErrorException, NotFoundException } from '@nestjs/common';

describe('EmployeeCourseService', () => {
  let service: EmployeeCourseService;
  let userCourseMappingRepository: Repository<UserCourseMapping>;
  let courseRepository: Repository<CoursesLookup>;
  let userNotificationService: UserNotificationService;
  let dataSource: DataSource;

  const mockUserCourseMappingRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockCourseRepository = {
    findOne: jest.fn(),
  };

  const mockUserNotificationService = {
    sendCourseEnrollmentNotification: jest.fn(),
  };

  const mockQueryRunner = {
    connect: jest.fn().mockResolvedValue(undefined),
    startTransaction: jest.fn().mockResolvedValue(undefined),
    commitTransaction: jest.fn().mockResolvedValue(undefined),
    rollbackTransaction: jest.fn().mockResolvedValue(undefined),
    release: jest.fn().mockResolvedValue(undefined),
    manager: {
      find: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      query: jest.fn(),
    },
  };

  const mockDataSource = {
    createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
    query: jest.fn(),
  };

  const mockUser = {
    pk_user_id: 1,
    employee_name: 'John Doe',
  };

  const mockCourse = {
    pk_course_id: 1,
    course_title: 'Test Course',
    course_description: 'Test Description',
    course_duration: { duration: 7, metrics: 'days' },
    is_active: true,
    created_by: 1,
  };

  const mockUserCourseMapping = {
    pk_user_course_map_id: 1,
    fk_user_id: 1,
    fk_course_id: 1,
    start_date: new Date(),
    due_date: new Date(),
    created_by: 1,
    created_date: new Date(),
    comments: 'Test comment',
    course: mockCourse,
  };

  const mockCreateDto: CreateUserCourseMappingDto = {
    courseID: 1,
    startDate: new Date(),
    ratings: null,
    feedback: null,
    dueDate: null,
    completionDate: null,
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
      providers: [
        EmployeeCourseService,
        {
          provide: getRepositoryToken(UserCourseMapping),
          useValue: mockUserCourseMappingRepository,
        },
        {
          provide: getRepositoryToken(CoursesLookup),
          useValue: mockCourseRepository,
        },
        {
          provide: UserNotificationService,
          useValue: mockUserNotificationService,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
      ],
    }).compile();

    service = module.get<EmployeeCourseService>(EmployeeCourseService);
    userCourseMappingRepository = module.get<Repository<UserCourseMapping>>(getRepositoryToken(UserCourseMapping));
    courseRepository = module.get<Repository<CoursesLookup>>(getRepositoryToken(CoursesLookup));
    userNotificationService = module.get<UserNotificationService>(UserNotificationService);
    dataSource = module.get<DataSource>(DataSource);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      mockQueryRunner.connect.mockResolvedValue(undefined);
      mockQueryRunner.startTransaction.mockResolvedValue(undefined);
      mockQueryRunner.commitTransaction.mockResolvedValue(undefined);
      mockQueryRunner.rollbackTransaction.mockResolvedValue(undefined);
      mockQueryRunner.release.mockResolvedValue(undefined);
    });

    it('should create a course enrollment successfully', async () => {
      mockQueryRunner.manager.find.mockResolvedValue([]);
      mockQueryRunner.manager.findOne.mockImplementation((entity) => {
        if (entity === CoursesLookup) return Promise.resolve(mockCourse);
        if (entity === UserDetails) return Promise.resolve(mockUser);
        return Promise.resolve(null);
      });
      mockQueryRunner.manager.find.mockImplementation((entity) => {
        if (entity === TopicCourseMapping) return Promise.resolve([{ fk_topic_id: 1 }]);
        if (entity === Subtopic) return Promise.resolve([{ pk_subtopic_id: 1 }]);
        return Promise.resolve([]);
      });
      mockQueryRunner.manager.create.mockImplementation((entity, data) => ({ ...data }));
      mockQueryRunner.manager.save.mockResolvedValue(mockUserCourseMapping);
      mockQueryRunner.manager.query.mockImplementation((query) => {
        if (query.includes('total_subtopics') && !query.includes('is_completed')) {
          return Promise.resolve([{ total_subtopics: '10' }]);
        }
        if (query.includes('is_completed = true')) {
          return Promise.resolve([{ total_subtopics: '0' }]);
        }
        return Promise.resolve([]);
      });
      mockUserNotificationService.sendCourseEnrollmentNotification.mockResolvedValue(undefined);

      const result = await service.create(1, mockCreateDto);

      expect(mockQueryRunner.connect).toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.manager.find).toHaveBeenCalledWith(UserCourseMapping, {
        where: { fk_user_id: 1, fk_course_id: mockCreateDto.courseID },
      });
      expect(mockQueryRunner.manager.findOne).toHaveBeenCalledWith(CoursesLookup, {
        where: { pk_course_id: mockCreateDto.courseID },
      });
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
      expect(result).toEqual({
        message: `You are enrolled in new Course with ID ${mockCreateDto.courseID}`,
        courseID: mockCourse.pk_course_id,
        courseName: mockCourse.course_title,
        courseDescription: mockCourse.course_description,
        subtopicsTotal: 10,
        subtopicsCovered: 0,
        courseProgress: 0,
      });
    });

    it('should throw BadRequestException if user is already enrolled', async () => {
      mockQueryRunner.manager.find.mockResolvedValue([mockUserCourseMapping]);

      await expect(service.create(1, mockCreateDto)).rejects.toThrow(BadRequestException);
      await expect(service.create(1, mockCreateDto)).rejects.toThrow('You are already enrolled in this course');
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });

    it('should throw NotFoundException if course is not found', async () => {
      mockQueryRunner.manager.find.mockResolvedValue([]);
      mockQueryRunner.manager.findOne.mockImplementation((entity) => {
        if (entity === CoursesLookup) return Promise.resolve(null);
        return Promise.resolve(null);
      });

      await expect(service.create(1, mockCreateDto)).rejects.toThrow(NotFoundException);
      await expect(service.create(1, mockCreateDto)).rejects.toThrow('Course not found');
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });

    it('should throw BadRequestException on invalid course duration metrics', async () => {
      mockQueryRunner.manager.find.mockResolvedValue([]);
      mockQueryRunner.manager.findOne.mockImplementation((entity) => {
        if (entity === CoursesLookup) {
          return Promise.resolve({ ...mockCourse, course_duration: { duration: 7, metrics: 'invalid' } });
        }
        return Promise.resolve(null);
      });

      await expect(service.create(1, mockCreateDto)).rejects.toThrow(BadRequestException);
      await expect(service.create(1, mockCreateDto)).rejects.toThrow('Invalid course duration metrics');
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });

    it('should handle different course duration metrics', async () => {
      const durationMetrics = ['hours', 'weeks', 'months', 'years'];
      for (const metric of durationMetrics) {
        jest.clearAllMocks();
        mockQueryRunner.connect.mockResolvedValue(undefined);
        mockQueryRunner.startTransaction.mockResolvedValue(undefined);
        mockQueryRunner.commitTransaction.mockResolvedValue(undefined);
        mockQueryRunner.rollbackTransaction.mockResolvedValue(undefined);
        mockQueryRunner.release.mockResolvedValue(undefined);

        mockQueryRunner.manager.find.mockResolvedValue([]);
        mockQueryRunner.manager.findOne.mockImplementation((entity) => {
          if (entity === CoursesLookup) {
            return Promise.resolve({ ...mockCourse, course_duration: { duration: 1, metrics: metric } });
          }
          if (entity === UserDetails) return Promise.resolve(mockUser);
          return Promise.resolve(null);
        });
        mockQueryRunner.manager.find.mockResolvedValue([]);
        mockQueryRunner.manager.create.mockReturnValue(mockUserCourseMapping);
        mockQueryRunner.manager.save.mockResolvedValue(mockUserCourseMapping);
        mockQueryRunner.manager.query.mockResolvedValue([{ total_subtopics: '0' }]);
        mockUserNotificationService.sendCourseEnrollmentNotification.mockResolvedValue(undefined);

        await service.create(1, mockCreateDto);
        expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      }
    });

    it('should handle transaction rollback on error', async () => {
      mockQueryRunner.manager.find.mockResolvedValue([]);
      mockQueryRunner.manager.findOne.mockResolvedValue(mockCourse);
      mockQueryRunner.manager.create.mockImplementation(() => {
        throw new Error('Database error');
      });

      await expect(service.create(1, mockCreateDto)).rejects.toThrow(InternalServerErrorException);
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });

    it('should handle missing comments in DTO', async () => {
      const dtoWithoutComments = { ...mockCreateDto, comments: undefined };
      mockQueryRunner.manager.find.mockResolvedValue([]);
      mockQueryRunner.manager.findOne.mockImplementation((entity) => {
        if (entity === CoursesLookup) return Promise.resolve(mockCourse);
        if (entity === UserDetails) return Promise.resolve(mockUser);
        return Promise.resolve(null);
      });
      mockQueryRunner.manager.find.mockResolvedValue([]);
      mockQueryRunner.manager.create.mockReturnValue(mockUserCourseMapping);
      mockQueryRunner.manager.save.mockResolvedValue(mockUserCourseMapping);
      mockQueryRunner.manager.query.mockResolvedValue([{ total_subtopics: '0' }]);
      mockUserNotificationService.sendCourseEnrollmentNotification.mockResolvedValue(undefined);

      await service.create(1, dtoWithoutComments);
      expect(mockQueryRunner.manager.create).toHaveBeenCalledWith(UserCourseMapping, expect.objectContaining({ comments: undefined }));
    });
  });

  describe('findByEmployeeID', () => {
    it('should return enrolled courses for the employee', async () => {
      mockUserCourseMappingRepository.find.mockResolvedValue([mockUserCourseMapping]);
      mockDataSource.query.mockImplementation((query, params) => {
        if (query.includes('total_subtopics') && !query.includes('is_completed')) {
          return Promise.resolve([{ fk_course_id: 1, total_subtopics: '10' }]);
        }
        if (query.includes('is_completed = true')) {
          return Promise.resolve([{ fk_course_id: 1, total_subtopics: '5' }]);
        }
        if (query.includes('user_details')) {
          return Promise.resolve([{ user_id: 1, name: 'John Doe' }]);
        }
        return Promise.resolve([]);
      });

      const result = await service.findByEmployeeID(1);

      expect(userCourseMappingRepository.find).toHaveBeenCalledWith({
        where: { fk_user_id: 1 },
        relations: ['course'],
      });
      expect(result).toEqual({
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
            enrolledOn: expect.any(String),
          },
        ],
      });
    });

    it('should return empty array when no courses are enrolled', async () => {
      mockUserCourseMappingRepository.find.mockResolvedValue([]);

      const result = await service.findByEmployeeID(1);

      expect(result).toEqual({
        message: 'Enroll into any courses',
        responseBody: [],
      });
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockUserCourseMappingRepository.find.mockRejectedValue(new Error('Database error'));

      await expect(service.findByEmployeeID(1)).rejects.toThrow(InternalServerErrorException);
      await expect(service.findByEmployeeID(1)).rejects.toThrow('Database error');
    });

    it('should handle inactive courses', async () => {
      mockUserCourseMappingRepository.find.mockResolvedValue([
        { ...mockUserCourseMapping, course: { ...mockCourse, is_active: false } },
      ]);
      mockDataSource.query.mockResolvedValue([]);

      const result = await service.findByEmployeeID(1);

      expect(result.responseBody).toEqual([]);
    });

    it('should handle zero total subtopics', async () => {
      mockUserCourseMappingRepository.find.mockResolvedValue([mockUserCourseMapping]);
      mockDataSource.query.mockImplementation((query, params) => {
        if (query.includes('total_subtopics') && !query.includes('is_completed')) {
          return Promise.resolve([{ fk_course_id: 1, total_subtopics: '0' }]);
        }
        if (query.includes('is_completed = true')) {
          return Promise.resolve([{ fk_course_id: 1, total_subtopics: '0' }]);
        }
        if (query.includes('user_details')) {
          return Promise.resolve([{ user_id: 1, name: 'John Doe' }]);
        }
        return Promise.resolve([]);
      });

      const result = await service.findByEmployeeID(1);

      expect(result.responseBody[0].courseProgress).toBe(0);
    });
  });

  describe('updateFeedback', () => {
    it('should update feedback successfully', async () => {
      mockCourseRepository.findOne.mockResolvedValue(mockCourse);
      mockUserCourseMappingRepository.findOne.mockResolvedValue(mockUserCourseMapping);
      mockUserCourseMappingRepository.save.mockResolvedValue({
        ...mockUserCourseMapping,
        ratings: mockUpdateDto.ratings,
        feedback_description: mockUpdateDto.feedback,
      });

      const result = await service.updateFeedback(1, mockUpdateDto);

      expect(courseRepository.findOne).toHaveBeenCalledWith({ where: { pk_course_id: mockUpdateDto.courseID } });
      expect(userCourseMappingRepository.findOne).toHaveBeenCalledWith({
        where: { fk_user_id: 1, fk_course_id: mockUpdateDto.courseID },
      });
      expect(userCourseMappingRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          ratings: mockUpdateDto.ratings,
          feedback_description: mockUpdateDto.feedback,
          updated_date: expect.any(Date),
        }),
      );
      expect(result).toEqual({ message: 'Feedback Submitted' });
    });

    it('should throw NotFoundException if course is not found', async () => {
      mockCourseRepository.findOne.mockResolvedValue(null);

      await expect(service.updateFeedback(1, mockUpdateDto)).rejects.toThrow(NotFoundException);
      await expect(service.updateFeedback(1, mockUpdateDto)).rejects.toThrow('Invalid CourseID!!');
    });

    it('should throw NotFoundException if user is not enrolled', async () => {
      mockCourseRepository.findOne.mockResolvedValue(mockCourse);
      mockUserCourseMappingRepository.findOne.mockResolvedValue(null);

      await expect(service.updateFeedback(1, mockUpdateDto)).rejects.toThrow(NotFoundException);
      await expect(service.updateFeedback(1, mockUpdateDto)).rejects.toThrow('You are not enrolled in this course');
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockCourseRepository.findOne.mockResolvedValue(mockCourse);
      mockUserCourseMappingRepository.findOne.mockResolvedValue(mockUserCourseMapping);
      mockUserCourseMappingRepository.save.mockRejectedValue(new Error('Database error'));

      await expect(service.updateFeedback(1, mockUpdateDto)).rejects.toThrow(InternalServerErrorException);
      await expect(service.updateFeedback(1, mockUpdateDto)).rejects.toThrow('Database error');
    });

    it('should update feedback with minimal DTO', async () => {
      const minimalDto = { courseID: 1, ratings: 3, feedback: 'Good' };
      mockCourseRepository.findOne.mockResolvedValue(mockCourse);
      mockUserCourseMappingRepository.findOne.mockResolvedValue(mockUserCourseMapping);
      mockUserCourseMappingRepository.save.mockResolvedValue({
        ...mockUserCourseMapping,
        ratings: minimalDto.ratings,
        feedback_description: minimalDto.feedback,
      });

      const result = await service.updateFeedback(1, minimalDto);

      expect(userCourseMappingRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          ratings: minimalDto.ratings,
          feedback_description: minimalDto.feedback,
        }),
      );
      expect(result).toEqual({ message: 'Feedback Submitted' });
    });
  });
});