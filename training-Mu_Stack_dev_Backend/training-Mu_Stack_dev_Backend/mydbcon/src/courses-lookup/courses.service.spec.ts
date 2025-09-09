import { Test, TestingModule } from '@nestjs/testing';
import { CoursesService } from './courses.service';
import { Repository, DataSource } from 'typeorm';
import { CoursesLookup } from './entity/courses.entity';
import { CreateCourseDto } from './dto/create-courses.dto';
import { UpdateCourseDto } from './dto/update-courses.dto';
import { UserCourseMapping } from 'src/user-course-mapping/entity/employee-course.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { TopicLookup } from 'src/topics-lookup/entity/topics.entity';
import { Subtopic } from 'src/subtopics-lookup/entity/subtopics.entity';
import { TopicCourseMapping } from 'src/topic_course_mapping/entity/topic_course_mapping.entity';
import { UserNotificationService } from 'src/user-notification-mapping/user-notification.service';
import { ValidationService } from 'src/validations/validation.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  InternalServerErrorException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

describe('CoursesService', () => {
  let service: CoursesService;
  let courseRepository: Repository<CoursesLookup>;
  let userCourseMappingRepository: Repository<UserCourseMapping>;
  let employeeRepository: Repository<UserDetails>;
  let topicRepository: Repository<TopicLookup>;
  let topicCourseRepository: Repository<TopicCourseMapping>;
  let subtopicRepository: Repository<Subtopic>;
  let dataSource: DataSource;
  let userNotificationService: UserNotificationService;
  let validationService: ValidationService;

  const mockCourse = {
    pk_course_id: 1,
    course_title: 'Test Course',
    course_description: 'Test Description',
    course_duration: { duration: 30, metrics: 'days' },
    is_active: true,
    created_by: 1,
    created_date: new Date('2025-04-30'),
    course_intro: [{ heading: 'Intro', content: ['Content'] }],
    prerequisite: 'None',
    comments: '',
  };

  const mockUser = {
    pk_user_id: 1,
    employee_name: 'Test User',
    is_active: true,
  };

  const mockTopic = {
    pk_topic_id: 1,
    topic_name: 'Topic 1',
    is_active: true,
    comments: '',
  };

  const mockSubtopic = {
    pk_subtopic_id: 1,
    fk_topic_id: 1,
    subtopic_name: 'Subtopic 1',
    subtopic_content: 'Content',
    is_active: true,
  };

  const mockCourseRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
  };

  const mockUserCourseMappingRepository = {
    findOne: jest.fn(),
  };

  const mockEmployeeRepository = {
    findOne: jest.fn(),
  };

  const mockTopicRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
  };

  const mockTopicCourseRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
  };

  const mockSubtopicRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
  };

  const mockDataSource = {
    query: jest.fn(),
    createQueryRunner: jest.fn(),
  };

  const mockUserNotificationService = {
    sendCourseAssignedNotification: jest.fn(),
  };

  const mockValidationService = {
    validateCourseObject: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CoursesService,
        {
          provide: getRepositoryToken(CoursesLookup),
          useValue: mockCourseRepository,
        },
        {
          provide: getRepositoryToken(UserCourseMapping),
          useValue: mockUserCourseMappingRepository,
        },
        {
          provide: getRepositoryToken(UserDetails),
          useValue: mockEmployeeRepository,
        },
        {
          provide: getRepositoryToken(TopicLookup),
          useValue: mockTopicRepository,
        },
        {
          provide: getRepositoryToken(TopicCourseMapping),
          useValue: mockTopicCourseRepository,
        },
        {
          provide: getRepositoryToken(Subtopic),
          useValue: mockSubtopicRepository,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: UserNotificationService,
          useValue: mockUserNotificationService,
        },
        {
          provide: ValidationService,
          useValue: mockValidationService,
        },
      ],
    }).compile();

    service = module.get<CoursesService>(CoursesService);
    courseRepository = module.get<Repository<CoursesLookup>>(getRepositoryToken(CoursesLookup));
    userCourseMappingRepository = module.get<Repository<UserCourseMapping>>(
      getRepositoryToken(UserCourseMapping),
    );
    employeeRepository = module.get<Repository<UserDetails>>(getRepositoryToken(UserDetails));
    topicRepository = module.get<Repository<TopicLookup>>(getRepositoryToken(TopicLookup));
    topicCourseRepository = module.get<Repository<TopicCourseMapping>>(
      getRepositoryToken(TopicCourseMapping),
    );
    subtopicRepository = module.get<Repository<Subtopic>>(getRepositoryToken(Subtopic));
    dataSource = module.get<DataSource>(DataSource);
    userNotificationService = module.get<UserNotificationService>(UserNotificationService);
    validationService = module.get<ValidationService>(ValidationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAllCourses', () => {
    it('should return all courses successfully', async () => {
      const mockCourses = [
        {
          pk_course_id: 1,
          course_title: 'Test Course',
          course_description: 'Test Description',
          course_duration: { duration: 30, metrics: 'days' },
          created_by: 1,
          employee_name: 'Test User',
          created_date: new Date('2025-04-30'),
          is_active: true,
          average_rating: 4.5,
        },
      ];
      mockDataSource.query.mockResolvedValue(mockCourses);
      mockUserCourseMappingRepository.findOne.mockResolvedValue(null);

      const result = await service.findAllCourses(1);

      expect(result).toEqual({
        responseBody: [
          {
            courseID: 1,
            courseName: 'Test Course',
            courseDescription: 'Test Description',
            courseDuration: { duration: 30, metrics: 'days' },
            isActive: true,
            isEnrolled: false,
            avgCourseRating: 4.5,
            ratingScale: 5,
            createdBy: 1,
            createdByName: 'Test User',
            createdDate: mockCourses[0].created_date.toLocaleDateString(),
          },
        ],
      });
      expect(mockDataSource.query).toHaveBeenCalled();
      expect(mockUserCourseMappingRepository.findOne).toHaveBeenCalledWith({
        where: { fk_course_id: 1, fk_user_id: 1 },
      });
    });

    it('should mark course as enrolled if user is enrolled', async () => {
      const mockCourses = [
        {
          pk_course_id: 1,
          course_title: 'Test Course',
          course_description: 'Test Description',
          course_duration: { duration: 30, metrics: 'days' },
          created_by: 1,
          employee_name: 'Test User',
          created_date: new Date('2025-04-30'),
          is_active: true,
          average_rating: 4.5,
        },
      ];
      mockDataSource.query.mockResolvedValue(mockCourses);
      mockUserCourseMappingRepository.findOne.mockResolvedValue({ fk_course_id: 1, fk_user_id: 1 });

      const result = await service.findAllCourses(1);

      expect(result.responseBody[0].isEnrolled).toBe(true);
    });

    it('should throw InternalServerErrorException on query failure', async () => {
      mockDataSource.query.mockRejectedValue(new Error('Query failed'));

      await expect(service.findAllCourses(1)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('filterCourses', () => {
    it('should return top-rated courses', async () => {
      const mockCourses = [
        {
          pk_course_id: 1,
          course_title: 'Test Course',
          course_description: 'Test Description',
          course_duration: { duration: 30, metrics: 'days' },
          created_by: 1,
          employee_name: 'Test User',
          created_date: new Date('2025-04-30'),
          is_active: true,
          average_rating: 4.5,
        },
      ];
      mockDataSource.query.mockResolvedValue(mockCourses);
      mockUserCourseMappingRepository.findOne.mockResolvedValue(null);

      const result = await service.filterCourses(1, true, false);

      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: [
          {
            courseID: 1,
            courseName: 'Test Course',
            courseDescription: 'Test Description',
            courseDuration: { duration: 30, metric: 'days' },
            isEnrolled: false,
            avgCourseRating: 4.5,
            ratingScale: 5,
            createdBy: 1,
            createdByName: 'Test User',
            createdDate: mockCourses[0].created_date.toLocaleDateString(),
          },
        ],
      });
      expect(mockDataSource.query).toHaveBeenCalledWith(expect.stringContaining('LIMIT 10'));
    });

    it('should return active courses', async () => {
      const mockCourses = [
        {
          pk_course_id: 1,
          course_title: 'Test Course',
          course_description: 'Test Description',
          course_duration: { duration: 30, metrics: 'days' },
          created_by: 1,
          employee_name: 'Test User',
          created_date: new Date('2025-04-30'),
          is_active: true,
          average_rating: 4.5,
        },
      ];
      mockDataSource.query.mockResolvedValue(mockCourses);
      mockUserCourseMappingRepository.findOne.mockResolvedValue(null);

      const result = await service.filterCourses(1, false, true);

      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: [
          {
            courseID: 1,
            courseName: 'Test Course',
            courseDescription: 'Test Description',
            courseDuration: { duration: 30, metric: 'days' },
            isEnrolled: false,
            avgCourseRating: 4.5,
            ratingScale: 5,
            createdBy: 1,
            createdByName: 'Test User',
            createdDate: mockCourses[0].created_date.toLocaleDateString(),
          },
        ],
      });
      expect(mockDataSource.query).toHaveBeenCalledWith(expect.stringContaining('cl.is_active = true'));
    });

    it('should throw InternalServerErrorException on query failure', async () => {
      mockDataSource.query.mockRejectedValue(new Error('Query failed'));

      await expect(service.filterCourses(1, false, false)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('getFullCourseDetails', () => {
    it('should return full course details successfully', async () => {
      mockDataSource.query
        .mockResolvedValueOnce([{ pk_user_id: 1 }]) // User exists
        .mockResolvedValueOnce([
          {
            pk_course_id: 1,
            course_title: 'Test Course',
            course_description: 'Test Description',
            course_duration: { duration: 30, metrics: 'days' },
            course_intro: mockCourse.course_intro,
            prerequisite: 'None',
            comments: '',
            is_active: true,
            created_by: 1,
            created_date: new Date('2025-04-30'),
            start_date: null,
            average_rating: 4.5,
          },
        ])
        .mockResolvedValueOnce([{ total: 10 }]) // Subtopics total
        .mockResolvedValueOnce([{ total: 5 }]) // Subtopics covered
        .mockResolvedValueOnce([{ fk_topic_id: 1, topic_name: 'Topic 1', is_active: true, comments: '' }])
        .mockResolvedValueOnce([
          { pk_subtopic_id: 1, subtopic_name: 'Subtopic 1', is_active: true, isCompleted: false },
        ]);
      mockUserCourseMappingRepository.findOne.mockResolvedValue(null);

      const result = await service.getFullCourseDetails(1, 1);

      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: {
          courseID: 1,
          courseName: 'Test Course',
          courseDescription: 'Test Description',
          courseDuration: { duration: 30, metrics: 'days' },
          isActive: true,
          isEnrolled: false,
          comments: '',
          courseOverview: mockCourse.course_intro,
          topics: [
            {
              topicID: 1,
              topicName: 'Topic 1',
              isActive: true,
              comments: '',
              subtopics: [{ subtopicID: 1, subtopicName: 'Subtopic 1', isActive: true }],
            },
          ],
          createdBy: 1,
          createdDate: expect.any(Date),
          startDate: null,
          subtopicsTotal: 10,
          subtopicsCovered: 5,
          courseProgress: 50,
        },
      });
    });

    it('should throw NotFoundException if user not found', async () => {
      mockDataSource.query.mockResolvedValue([]);

      await expect(service.getFullCourseDetails(1, 1)).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if course not found', async () => {
      mockDataSource.query
        .mockResolvedValueOnce([{ pk_user_id: 1 }])
        .mockResolvedValueOnce([]);

      await expect(service.getFullCourseDetails(1, 1)).rejects.toThrow(NotFoundException);
    });

    it('should throw InternalServerErrorException on query failure', async () => {
      mockDataSource.query.mockRejectedValue(new Error('Query failed'));

      await expect(service.getFullCourseDetails(1, 1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('getSubtopicDetails', () => {
    it('should return subtopic details successfully', async () => {
      mockDataSource.query.mockResolvedValue([{ pk_user_id: 1 }]);
      mockTopicRepository.findOne.mockResolvedValue(mockTopic);
      mockDataSource.query.mockResolvedValue([
        {
          subtopicid: 1,
          subtopicname: 'Subtopic 1',
          subtopiccontent: 'Content',
          isactive: true,
          iscompleted: false,
        },
      ]);

      const result = await service.getSubtopicDetails(1, 1, 1);

      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: {
          topicID: 1,
          topicName: 'Topic 1',
          isActive: true,
          comments: '',
          subtopics: [
            {
              subtopicID: 1,
              subtopicName: 'Subtopic 1',
              subtopicContent: 'Content',
              isActive: true,
              isCompleted: false,
            },
          ],
        },
      });
    });

    it('should throw NotFoundException if user not found', async () => {
      mockDataSource.query.mockResolvedValue([]);

      await expect(service.getSubtopicDetails(1, 1, 1)).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if topic not found', async () => {
      mockDataSource.query.mockResolvedValue([{ pk_user_id: 1 }]);
      mockTopicRepository.findOne.mockResolvedValue(null);

      await expect(service.getSubtopicDetails(1, 1, 1)).rejects.toThrow(NotFoundException);
    });

    it('should throw InternalServerErrorException on query failure', async () => {
      mockDataSource.query.mockRejectedValue(new Error('Query failed'));

      await expect(service.getSubtopicDetails(1, 1, 1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('getFormattedTopics', () => {
    it('should return formatted topics successfully', async () => {
      mockDataSource.query.mockResolvedValue([
        {
          courseID: 1,
          courseName: 'Test Course',
          topicCourseMappingID: 1,
          topicID: 1,
          topicName: 'Topic 1',
        },
      ]);

      const result = await service.getFormattedTopics();

      expect(result).toEqual({
        statusCode: 200,
        statusMessage: 'Success',
        responseBody: [
          {
            courseID: 1,
            courseName: 'Test Course',
            topics: [{ topicID: 1, topicName: 'Topic 1' }],
          },
        ],
      });
    });

    it('should throw InternalServerErrorException on query failure', async () => {
      mockDataSource.query.mockRejectedValue(new Error('Query failed'));

      await expect(service.getFormattedTopics()).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('update', () => {
    it('should update a course successfully', async () => {
      const updateCourseDto: UpdateCourseDto = {
        courseTitle: 'Updated Course',
        courseDescription: 'Updated Description',
      };
      mockCourseRepository.findOne.mockResolvedValue(mockCourse);
      mockCourseRepository.save.mockResolvedValue({
        ...mockCourse,
        course_title: 'Updated Course',
        course_description: 'Updated Description',
        updated_date: new Date(),
      });

      const result = await service.update(1, updateCourseDto);

      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: {
          courseID: 1,
          courseName: 'Updated Course',
          courseDuration: { duration: 30, metric: 'days' },
          courseOverview: mockCourse.course_intro,
        },
      });
    });

    it('should return message if course not found', async () => {
      mockCourseRepository.findOne.mockResolvedValue(null);

      const result = await service.update(1, {});

      expect(result).toEqual({ message: 'Course Not Found' });
    });

    it('should throw InternalServerErrorException on save failure', async () => {
      mockCourseRepository.findOne.mockResolvedValue(mockCourse);
      mockCourseRepository.save.mockRejectedValue(new Error('Save failed'));

      await expect(service.update(1, {})).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('remove', () => {
    it('should deactivate a course successfully', async () => {
      mockCourseRepository.findOne.mockResolvedValue({ ...mockCourse, is_active: true });
      mockCourseRepository.update.mockResolvedValue({ affected: 1 });

      const result = await service.remove(1);

      expect(result).toEqual({ message: 'Your course is successfully Deactivated' });
      expect(mockCourseRepository.update).toHaveBeenCalledWith(
        { pk_course_id: 1 },
        { is_active: false },
      );
    });

    it('should activate a course successfully', async () => {
      mockCourseRepository.findOne.mockResolvedValue({ ...mockCourse, is_active: false });
      mockCourseRepository.update.mockResolvedValue({ affected: 1 });

      const result = await service.remove(1);

      expect(result).toEqual({ message: 'Your course is successfully Activated' });
      expect(mockCourseRepository.update).toHaveBeenCalledWith(
        { pk_course_id: 1 },
        { is_active: true },
      );
    });

    it('should throw NotFoundException if course not found', async () => {
      mockCourseRepository.findOne.mockResolvedValue(null);

      await expect(service.remove(1)).rejects.toThrow(NotFoundException);
    });

    it('should return message if update fails', async () => {
      mockCourseRepository.findOne.mockResolvedValue(mockCourse);
      mockCourseRepository.update.mockResolvedValue({ affected: 0 });

      const result = await service.remove(1);

      expect(result).toEqual({ message: 'Course Not Found' });
    });
  });

  describe('createCourse', () => {
    const createCourseDto: CreateCourseDto = {
      courseID: 1,
      courseTitle: 'New Course',
      courseDescription: 'New Description',
      courseDuration: { duration: 30, metrics: 'days' },
      isActive: true,
      courseIntro: [{ heading: 'Intro', content: ['Content'] }],
      prerequisite: 'None',
      comments: '',
      topics: [
        {
          topicName: 'Topic 1',
          isActive: true,
          subtopics: [{ subtopicName: 'Subtopic 1', subtopicContent: 'Content', isActive: true }],
        },
      ],
    };
    const mockRequest = { user: { userID: 1 } };

    beforeEach(() => {
      const queryRunner = {
        connect: jest.fn(),
        startTransaction: jest.fn(),
        commitTransaction: jest.fn(),
        rollbackTransaction: jest.fn(),
        release: jest.fn(),
        manager: {
          save: jest.fn(),
        },
      };
      mockDataSource.createQueryRunner.mockReturnValue(queryRunner);
      mockValidationService.validateCourseObject.mockReturnValue([]);
    });

    it('should create a new course successfully', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(mockUser);
      mockCourseRepository.create.mockReturnValue(mockCourse);
      mockDataSource.createQueryRunner().manager.save.mockResolvedValue({
        ...mockCourse,
        pk_course_id: 1,
      });
      mockTopicRepository.create.mockReturnValue(mockTopic);
      mockTopicCourseRepository.create.mockReturnValue({ fk_course_id: 1, fk_topic_id: 1 });
      mockSubtopicRepository.create.mockReturnValue(mockSubtopic);
      mockTopicCourseRepository.find.mockResolvedValue([]);

      const result = await service.createCourse(createCourseDto, mockRequest);

      expect(result).toEqual({
        statusMessage: 'Created',
        responseBody: {
          courseID: 1,
          courseName: mockCourse.course_title,
          courseDescription: mockCourse.course_description,
          courseDuration: mockCourse.course_duration,
          isActive: mockCourse.is_active,
          createdBy: mockCourse.created_by,
          createdDate: expect.any(Date),
        },
      });
      expect(mockUserNotificationService.sendCourseAssignedNotification).toHaveBeenCalled();
    });

    it('should update an existing course successfully', async () => {
      const existingCourse = { ...mockCourse, pk_course_id: 1 };
      mockEmployeeRepository.findOne.mockResolvedValue(mockUser);
      mockCourseRepository.findOne.mockResolvedValue(existingCourse);
      mockDataSource.createQueryRunner().manager.save.mockResolvedValue(existingCourse);

      const result = await service.createCourse({ ...createCourseDto, courseID: 1 }, mockRequest);

      expect(result).toEqual({
        statusMessage: 'Created',
        responseBody: {
          courseID: 1,
          courseName: mockCourse.course_title,
          courseDescription: mockCourse.course_description,
          courseDuration: mockCourse.course_duration,
          isActive: mockCourse.is_active,
          createdBy: mockCourse.created_by,
          createdDate: expect.any(Date),
        },
      });
    });

    it('should throw BadRequestException on validation failure', async () => {
      mockValidationService.validateCourseObject.mockReturnValue(['Invalid course title']);

      await expect(service.createCourse(createCourseDto, mockRequest)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw NotFoundException if user not found', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(null);

      await expect(service.createCourse(createCourseDto, mockRequest)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw InternalServerErrorException on transaction failure', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(mockUser);
      mockDataSource.createQueryRunner().manager.save.mockRejectedValue(new Error('Save failed'));

      await expect(service.createCourse(createCourseDto, mockRequest)).rejects.toThrow(
        InternalServerErrorException,
      );
      expect(mockDataSource.createQueryRunner().rollbackTransaction).toHaveBeenCalled();
    });
  });
});