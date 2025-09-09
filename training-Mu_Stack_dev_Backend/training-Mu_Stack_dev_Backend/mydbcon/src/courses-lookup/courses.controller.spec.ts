import { Test, TestingModule } from '@nestjs/testing';
import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-courses.dto';
import { InternalServerErrorException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

describe('CoursesController', () => {
  let controller: CoursesController;
  let service: CoursesService;

  const mockCoursesService = {
    createCourse: jest.fn(),
    findAllCourses: jest.fn(),
    filterCourses: jest.fn(),
    getFullCourseDetails: jest.fn(),
    getSubtopicDetails: jest.fn(),
    getFormattedTopics: jest.fn(),
    remove: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn(),
    verify: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CoursesController],
      providers: [
        {
          provide: CoursesService,
          useValue: mockCoursesService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
      ],
    }).compile();

    controller = module.get<CoursesController>(CoursesController);
    service = module.get<CoursesService>(CoursesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('createCourse', () => {
    const createCourseDto: CreateCourseDto = {
      courseID: 1,
      courseTitle: 'Test Course',
      courseDescription: 'Test Description',
      courseDuration: { duration: 30, metrics: 'days' },
      isActive: true,
      courseIntro: [{ heading: 'Intro', content: ['Content'] }],
      topics: [{ topicName: 'Topic 1' }],
      prerequisite: 'None',
      comments: '',
    };

    const mockRequest = { user: { userID: 1 } };

    it('should create a course successfully', async () => {
      const result = {
        statusMessage: 'Created',
        responseBody: {
          courseID: 1,
          courseName: createCourseDto.courseTitle,
          courseDescription: createCourseDto.courseDescription,
          courseDuration: createCourseDto.courseDuration,
          isActive: createCourseDto.isActive,
          createdBy: mockRequest.user.userID,
          createdDate: new Date(),
        },
      };

      mockCoursesService.createCourse.mockResolvedValue(result);

      expect(await controller.createCourse(mockRequest, createCourseDto)).toEqual(result);
      expect(mockCoursesService.createCourse).toHaveBeenCalledWith(createCourseDto, mockRequest);
    });

    it('should throw InternalServerErrorException on service failure', async () => {
      mockCoursesService.createCourse.mockRejectedValue(new Error('Service error'));

      await expect(controller.createCourse(mockRequest, createCourseDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    it('should handle invalid DTO gracefully', async () => {
      const invalidDto = { ...createCourseDto, courseTitle: '' }; // Invalid: empty title
      mockCoursesService.createCourse.mockRejectedValue(new Error('Validation failed'));

      await expect(controller.createCourse(mockRequest, invalidDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('find    findAll', () => {
    const mockRequest = { user: { userID: 1 } };
    const mockCourse = {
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
      createdDate: '2025-04-30',
    };

    it('should return all courses when no filters are provided', async () => {
      const result = { responseBody: [mockCourse] };
      mockCoursesService.findAllCourses.mockResolvedValue(result);

      expect(await controller.findAll(mockRequest)).toEqual(result);
      expect(mockCoursesService.findAllCourses).toHaveBeenCalledWith(mockRequest.user.userID);
      expect(mockCoursesService.filterCourses).not.toHaveBeenCalled();
    });

    it('should return filtered courses when topRated is true', async () => {
      const result = { statusMessage: 'Success', responseBody: [mockCourse] };
      mockCoursesService.filterCourses.mockResolvedValue(result);

      expect(await controller.findAll(mockRequest, 'true', undefined)).toEqual(result);
      expect(mockCoursesService.filterCourses).toHaveBeenCalledWith(
        mockRequest.user.userID,
        true,
        false,
      );
    });

    it('should return filtered courses when activeCourses is true', async () => {
      const result = { statusMessage: 'Success', responseBody: [mockCourse] };
      mockCoursesService.filterCourses.mockResolvedValue(result);

      expect(await controller.findAll(mockRequest, undefined, 'true')).toEqual(result);
      expect(mockCoursesService.filterCourses).toHaveBeenCalledWith(
        mockRequest.user.userID,
        false,
        true,
      );
    });

    it('should return filtered courses when both topRated and activeCourses are true', async () => {
      const result = { statusMessage: 'Success', responseBody: [mockCourse] };
      mockCoursesService.filterCourses.mockResolvedValue(result);

      expect(await controller.findAll(mockRequest, 'true', 'true')).toEqual(result);
      expect(mockCoursesService.filterCourses).toHaveBeenCalledWith(
        mockRequest.user.userID,
        true,
        true,
      );
    });

    it('should handle invalid query parameters gracefully', async () => {
      const result = { responseBody: [mockCourse] };
      mockCoursesService.findAllCourses.mockResolvedValue(result);

      expect(await controller.findAll(mockRequest, 'invalid', 'invalid')).toEqual(result);
      expect(mockCoursesService.findAllCourses).toHaveBeenCalledWith(mockRequest.user.userID);
    });

    it('should throw InternalServerErrorException on service failure', async () => {
      mockCoursesService.findAllCourses.mockRejectedValue(new Error('Service error'));

      await expect(controller.findAll(mockRequest)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('getCourseDetails', () => {
    const mockRequest = { user: { userID: 1 } };
    const courseID = '1';
    const mockCourseDetails = {
      courseID: 1,
      courseName: 'Test Course',
      courseDescription: 'Test Description',
      courseDuration: { duration: 30, metrics: 'days' },
      isActive: true,
      isEnrolled: false,
      comments: '',
      courseOverview: [{ heading: 'Intro', content: ['Content'] }],
      topics: [{ topicID: 1, topicName: 'Topic 1', isActive: true, subtopics: [] }],
      createdBy: 1,
      createdDate: new Date(),
      startDate: null,
      subtopicsTotal: 10,
      subtopicsCovered: 5,
      courseProgress: 50,
    };

    it('should return course details successfully', async () => {
      const result = { statusMessage: 'Success', responseBody: mockCourseDetails };
      mockCoursesService.getFullCourseDetails.mockResolvedValue(result);

      expect(await controller.getCourseDetails(mockRequest, courseID)).toEqual(result);
      expect(mockCoursesService.getFullCourseDetails).toHaveBeenCalledWith(
        mockRequest.user.userID,
        Number(courseID),
      );
    });

    it('should throw BadRequestException when courseID is missing', async () => {
      await expect(controller.getCourseDetails(mockRequest, undefined)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException when courseID is invalid', async () => {
      await expect(controller.getCourseDetails(mockRequest, 'invalid')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw InternalServerErrorException on service failure', async () => {
      mockCoursesService.getFullCourseDetails.mockRejectedValue(new Error('Service error'));

      await expect(controller.getCourseDetails(mockRequest, courseID)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('getSubtopicDetails', () => {
    const mockRequest = { user: { userID: 1 } };
    const courseID = '1';
    const topicID = '1';
    const mockSubtopicDetails = {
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
    };

    it('should return subtopic details successfully', async () => {
      const result = { statusMessage: 'Success', responseBody: mockSubtopicDetails };
      mockCoursesService.getSubtopicDetails.mockResolvedValue(result);

      expect(await controller.getSubtopicDetails(mockRequest, courseID, topicID)).toEqual(result);
      expect(mockCoursesService.getSubtopicDetails).toHaveBeenCalledWith(
        mockRequest.user.userID,
        Number(courseID),
        Number(topicID),
      );
    });

    it('should throw BadRequestException when courseID is missing', async () => {
      await expect(controller.getSubtopicDetails(mockRequest, undefined, topicID)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException when topicID is missing', async () => {
      await expect(controller.getSubtopicDetails(mockRequest, courseID, undefined)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException when courseID or topicID is invalid', async () => {
      await expect(
        controller.getSubtopicDetails(mockRequest, 'invalid', topicID),
      ).rejects.toThrow(BadRequestException);
      await expect(
        controller.getSubtopicDetails(mockRequest, courseID, 'invalid'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw InternalServerErrorException on service failure', async () => {
      mockCoursesService.getSubtopicDetails.mockRejectedValue(new Error('Service error'));

      await expect(controller.getSubtopicDetails(mockRequest, courseID, topicID)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('getFormattedTopics', () => {
    it('should return formatted topics successfully', async () => {
      const result = {
        statusCode: 200,
        statusMessage: 'Success',
        responseBody: [
          {
            courseID: 1,
            courseName: 'Test Course',
            topics: [{ topicID: 1, topicName: 'Topic 1' }],
          },
        ],
      };
      mockCoursesService.getFormattedTopics.mockResolvedValue(result);

      expect(await controller.getFormattedTopics({})).toEqual(result);
      expect(mockCoursesService.getFormattedTopics).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on service failure', async () => {
      mockCoursesService.getFormattedTopics.mockRejectedValue(new Error('Service error'));

      await expect(controller.getFormattedTopics({})).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('remove', () => {
    const courseID = 1;

    it('should deactivate a course successfully', async () => {
      const result = { message: 'Your course is successfully Deactivated' };
      mockCoursesService.remove.mockResolvedValue(result);

      expect(await controller.remove({}, courseID)).toEqual(result);
      expect(mockCoursesService.remove).toHaveBeenCalledWith(courseID);
    });

    it('should activate a course successfully', async () => {
      const result = { message: 'Your course is successfully Activated' };
      mockCoursesService.remove.mockResolvedValue(result);

      expect(await controller.remove({}, courseID)).toEqual(result);
      expect(mockCoursesService.remove).toHaveBeenCalledWith(courseID);
    });

    it('should throw InternalServerErrorException on service failure', async () => {
      mockCoursesService.remove.mockRejectedValue(new Error('Service error'));

      await expect(controller.remove({}, courseID)).rejects.toThrow(InternalServerErrorException);
    });
  });
});