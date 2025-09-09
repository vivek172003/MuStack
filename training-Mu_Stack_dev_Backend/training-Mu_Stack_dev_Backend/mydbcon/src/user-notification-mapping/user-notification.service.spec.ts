import { Test, TestingModule } from '@nestjs/testing';
import { UserNotificationService } from './user-notification.service';
import { Repository } from 'typeorm';
import { UserNotificationMapping } from './entity/user-notification.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { Notification } from 'src/notification/entity/notification.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, NotFoundException, InternalServerErrorException } from '@nestjs/common';

describe('UserNotificationService', () => {
  let service: UserNotificationService;
  let userNotificationRepository: Repository<UserNotificationMapping>;
  let userRepository: Repository<UserDetails>;
  let notificationRepository: Repository<Notification>;

  const mockUserNotificationRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockNotificationRepository = {
    findOne: jest.fn(),
  };

  const mockUser = {
    pk_user_id: 1,
    employee_name: 'John Doe',
  };

  const mockNotificationType = {
    pk_notification_type_id: 14,
    notification_text: 'Hello $(userName), enrolled in $(courseName)',
  };

  const mockUserNotification = {
    pk_user_notification_id: 1,
    fk_user_id: 1,
    fk_notification_type_id: 14,
    notification_text: 'Hello John Doe, enrolled in Course A',
    notification_variables: { userName: 'John Doe', courseName: 'Course A' },
    redirected_to: '/Course/coursepage?Course_id=1',
    created_date: new Date(),
    is_seen_date: null,
    userDetails: mockUser,
    notification: mockNotificationType,
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserNotificationService,
        {
          provide: getRepositoryToken(UserNotificationMapping),
          useValue: mockUserNotificationRepository,
        },
        {
          provide: getRepositoryToken(UserDetails),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(Notification),
          useValue: mockNotificationRepository,
        },
      ],
    }).compile();

    service = module.get<UserNotificationService>(UserNotificationService);
    userNotificationRepository = module.get<Repository<UserNotificationMapping>>(getRepositoryToken(UserNotificationMapping));
    userRepository = module.get<Repository<UserDetails>>(getRepositoryToken(UserDetails));
    notificationRepository = module.get<Repository<Notification>>(getRepositoryToken(Notification));
  });

  describe('findByUserId', () => {
    it('should return formatted notifications for valid userID', async () => {
      mockUserNotificationRepository.find.mockResolvedValue([mockUserNotification]);

      const result = await service.findByUserId(1);

      expect(mockUserNotificationRepository.find).toHaveBeenCalledWith({
        where: { userDetails: { pk_user_id: 1 } },
        relations: ['userDetails', 'notification'],
        order: { created_date: 'DESC' },
      });
      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: [
          {
            notificationId: 1,
            notificationText: 'Hello John Doe, enrolled in Course A',
            redirectedTo: '/Course/coursepage?Course_id=1',
            createdDate: mockUserNotification.created_date,
            isSeenDate: null,
          },
        ],
      });
    });

    it('should return NotFound for no notifications', async () => {
      mockUserNotificationRepository.find.mockResolvedValue([]);

      const result = await service.findByUserId(1);

      expect(result).toEqual({
        statusMessage: 'Not Found',
        responseBody: { message: 'No notifications found' },
      });
    });

    it('should return BadRequest for invalid userID', async () => {
      const result = await service.findByUserId(0);

      expect(result).toEqual({
        statusMessage: 'Bad Request',
        responseBody: { message: 'Valid User ID is required' },
      });
      expect(mockUserNotificationRepository.find).not.toHaveBeenCalled();
    });

    it('should handle malformed notification variables', async () => {
      const malformedNotification = {
        ...mockUserNotification,
        notification_variables: 'invalid_json',
      };
      mockUserNotificationRepository.find.mockResolvedValue([malformedNotification]);
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const result = await service.findByUserId(1);

      expect(consoleErrorSpy).toHaveBeenCalled();
      expect(result.statusMessage).toEqual('Success');
      expect(result.responseBody[0].notificationText).toEqual(mockNotificationType.notification_text);
      consoleErrorSpy.mockRestore();
    });

    it('should handle repository error', async () => {
      mockUserNotificationRepository.find.mockRejectedValue(new Error('Database error'));

      const result = await service.findByUserId(1);

      expect(result).toEqual({
        statusMessage: 'Internal Server Error',
        responseBody: { message: 'Failed to fetch notifications' },
      });
    });
  });

  describe('markAsSeen', () => {
    it('should mark notification as seen successfully', async () => {
      mockUserNotificationRepository.findOne.mockResolvedValue(mockUserNotification);
      mockUserNotificationRepository.save.mockResolvedValue({ ...mockUserNotification, is_seen_date: new Date() });

      const result = await service.markAsSeen(1);

      expect(mockUserNotificationRepository.findOne).toHaveBeenCalledWith({
        where: { pk_user_notification_id: 1 },
      });
      expect(mockUserNotificationRepository.save).toHaveBeenCalled();
      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: { message: 'Notification marked as seen' },
      });
    });

    it('should return NotFound for non-existent notification', async () => {
      mockUserNotificationRepository.findOne.mockResolvedValue(null);

      const result = await service.markAsSeen(1);

      expect(result).toEqual({
        statusMessage: 'Not Found',
        responseBody: { message: 'User Notification not found' },
      });
    });

    it('should return BadRequest for invalid notificationId', async () => {
      const result = await service.markAsSeen(0);

      expect(result).toEqual({
        statusMessage: 'Bad Request',
        responseBody: { message: 'Notification ID is required' },
      });
      expect(mockUserNotificationRepository.findOne).not.toHaveBeenCalled();
    });

    it('should handle repository save error', async () => {
      mockUserNotificationRepository.findOne.mockResolvedValue(mockUserNotification);
      mockUserNotificationRepository.save.mockRejectedValue(new Error('Save error'));

      const result = await service.markAsSeen(1);

      expect(result).toEqual({
        statusMessage: 'Internal Server Error',
        responseBody: { message: 'Failed to fetch notifications' },
      });
    });
  });

  describe('sendCourseEnrollmentNotification', () => {
    it('should create course enrollment notification successfully', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockNotificationRepository.findOne.mockResolvedValue(mockNotificationType);
      mockUserNotificationRepository.create.mockReturnValue(mockUserNotification);
      mockUserNotificationRepository.save.mockResolvedValue(mockUserNotification);

      const result = await service.sendCourseEnrollmentNotification(1, 'Course A', 1);

      expect(mockUserRepository.findOne).toHaveBeenCalledWith({ where: { pk_user_id: 1 } });
      expect(mockNotificationRepository.findOne).toHaveBeenCalledWith({
        where: { pk_notification_type_id: 14 },
      });
      expect(mockUserNotificationRepository.save).toHaveBeenCalled();
      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: { message: 'User Notification created successfully' },
      });
    });

    it('should return BadRequest for non-existent user', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      const result = await service.sendCourseEnrollmentNotification(1, 'Course A', 1);

      expect(result).toEqual({
        statusMessage: 'Bad Request',
        responseBody: { message: 'User not found' },
      });
    });

    it('should return InternalServerError for missing notification template', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockNotificationRepository.findOne.mockResolvedValue(null);
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      const result = await service.sendCourseEnrollmentNotification(1, 'Course A', 1);

      expect(consoleWarnSpy).toHaveBeenCalled();
      expect(result).toEqual({
        statusMessage: 'Internal Server Error',
        responseBody: { message: 'Course enrollment notification template not found' },
      });
      consoleWarnSpy.mockRestore();
    });

    it('should handle variable substitution error', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockNotificationRepository.findOne.mockResolvedValue({
        ...mockNotificationType,
        notification_text: 'Invalid $(syntax',
      });
      mockUserNotificationRepository.create.mockReturnValue(mockUserNotification);
      mockUserNotificationRepository.save.mockResolvedValue(mockUserNotification);
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const result = await service.sendCourseEnrollmentNotification(1, 'Course A', 1);

      expect(consoleErrorSpy).toHaveBeenCalled();
      expect(result.statusMessage).toEqual('Success');
      consoleErrorSpy.mockRestore();
    });
  });

  describe('createForumReplyNotification', () => {
    const mockForum = {
      userDetails: mockUser,
    };
    const mockReplier = {
      employee_name: 'Jane Doe',
    };

    it('should create forum reply notification successfully', async () => {
      mockNotificationRepository.findOne.mockResolvedValue(mockNotificationType);
      mockUserNotificationRepository.create.mockReturnValue(mockUserNotification);
      mockUserNotificationRepository.save.mockResolvedValue(mockUserNotification);

      const result = await service.createForumReplyNotification(mockForum, mockReplier);

      expect(mockNotificationRepository.findOne).toHaveBeenCalledWith({
        where: { pk_notification_type_id: 15 },
      });
      expect(mockUserNotificationRepository.save).toHaveBeenCalled();
      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: { message: 'Forum reply notification created successfully' },
      });
    });

    it('should return NotFound for missing notification type', async () => {
      mockNotificationRepository.findOne.mockResolvedValue(null);

      const result = await service.createForumReplyNotification(mockForum, mockReplier);

      expect(result).toEqual({
        statusMessage: 'Not Found',
        responseBody: { message: 'Notification type 15 not found' },
      });
    });

    it('should handle invalid forum or replier data', async () => {
      const invalidForum = { userDetails: null };

      const result = await service.createForumReplyNotification(invalidForum, mockReplier);

      expect(result.statusMessage).toEqual('Success'); // Service doesn't validate forum.userDetails
    });
  });

  describe('createQuizResultNotification', () => {
    it('should create quiz result notification for passing score', async () => {
      mockNotificationRepository.findOne.mockResolvedValue(mockNotificationType);
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockUserNotificationRepository.create.mockReturnValue(mockUserNotification);
      mockUserNotificationRepository.save.mockResolvedValue(mockUserNotification);

      const result = await service.createQuizResultNotification(1, 75, 100, 'Course A');

      expect(mockNotificationRepository.findOne).toHaveBeenCalledWith({
        where: { pk_notification_type_id: 17 },
      });
      expect(mockUserRepository.findOne).toHaveBeenCalledWith({ where: { pk_user_id: 1 } });
      expect(mockUserNotificationRepository.save).toHaveBeenCalled();
      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: { message: 'Quiz result notification created successfully' },
      });
    });

    it('should return null for failing score', async () => {
      mockNotificationRepository.findOne.mockResolvedValue(mockNotificationType);
      mockUserRepository.findOne.mockResolvedValue(mockUser);

      const result = await service.createQuizResultNotification(1, 40, 100, 'Course A');

      expect(result).toBeNull();
      expect(mockUserNotificationRepository.save).not.toHaveBeenCalled();
    });

    it('should return BadRequest for non-existent user', async () => {
      mockNotificationRepository.findOne.mockResolvedValue(mockNotificationType);
      mockUserRepository.findOne.mockResolvedValue(null);

      const result = await service.createQuizResultNotification(1, 75, 100, 'Course A');

      expect(result).toEqual({
        statusMessage: 'Bad Request',
        responseBody: { message: 'User not found' },
      });
    });

    it('should return InternalServerError for missing notification template', async () => {
      mockNotificationRepository.findOne.mockResolvedValue(null);
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      const result = await service.createQuizResultNotification(1, 75, 100, 'Course A');

      expect(consoleWarnSpy).toHaveBeenCalled();
      expect(result).toEqual({
        statusMessage: 'Internal Server Error',
        responseBody: { message: 'Quiz result notification template not found' },
      });
      consoleWarnSpy.mockRestore();
    });

    it('should handle variable substitution error', async () => {
      mockNotificationRepository.findOne.mockResolvedValue({
        ...mockNotificationType,
        notification_text: 'Invalid $(syntax',
      });
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockUserNotificationRepository.create.mockReturnValue(mockUserNotification);
      mockUserNotificationRepository.save.mockResolvedValue(mockUserNotification);
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const result = await service.createQuizResultNotification(1, 75, 100, 'Course A');

      expect(consoleErrorSpy).toHaveBeenCalled();
      expect(result.statusMessage).toEqual('Success');
      consoleErrorSpy.mockRestore();
    });

    it('should handle exactly 50% score', async () => {
      mockNotificationRepository.findOne.mockResolvedValue(mockNotificationType);
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockUserNotificationRepository.create.mockReturnValue(mockUserNotification);
      mockUserNotificationRepository.save.mockResolvedValue(mockUserNotification);

      const result = await service.createQuizResultNotification(1, 50, 100, 'Course A');

      expect(mockUserNotificationRepository.save).toHaveBeenCalled();
      expect(result.statusMessage).toEqual('Success');
    });
  });

  describe('sendCourseAssignedNotification', () => {
    const mockCourse = { course_title: 'Course A', pk_course_id: 1 };

    it('should create course assigned notification successfully', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockNotificationRepository.findOne.mockResolvedValue(mockNotificationType);
      mockUserNotificationRepository.create.mockReturnValue(mockUserNotification);
      mockUserNotificationRepository.save.mockResolvedValue(mockUserNotification);

      const result = await service.sendCourseAssignedNotification(1, mockCourse);

      expect(mockUserRepository.findOne).toHaveBeenCalledWith({ where: { pk_user_id: 1 } });
      expect(mockNotificationRepository.findOne).toHaveBeenCalledWith({
        where: { pk_notification_type_id: 16 },
      });
      expect(mockUserNotificationRepository.save).toHaveBeenCalled();
      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: { message: 'Course assigned notification sent successfully' },
      });
    });

    it('should return BadRequest for non-existent user', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      const result = await service.sendCourseAssignedNotification(1, mockCourse);

      expect(result).toEqual({
        statusMessage: 'Bad Request',
        responseBody: { message: 'User with not found' },
      });
    });

    it('should return InternalServerError for missing notification template', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockNotificationRepository.findOne.mockResolvedValue(null);
      const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();

      const result = await service.sendCourseAssignedNotification(1, mockCourse);

      expect(consoleWarnSpy).toHaveBeenCalled();
      expect(result).toEqual({
        statusMessage: 'Internal Server Error',
        responseBody: { message: 'Course assigned notification template not found' },
      });
      consoleWarnSpy.mockRestore();
    });

    it('should handle variable substitution error', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockNotificationRepository.findOne.mockResolvedValue({
        ...mockNotificationType,
        notification_text: 'Invalid $(syntax',
      });
      mockUserNotificationRepository.create.mockReturnValue(mockUserNotification);
      mockUserNotificationRepository.save.mockResolvedValue(mockUserNotification);
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      const result = await service.sendCourseAssignedNotification(1, mockCourse);

      expect(consoleErrorSpy).toHaveBeenCalled();
      expect(result.statusMessage).toEqual('Success');
      consoleErrorSpy.mockRestore();
    });

    it('should handle null course title', async () => {
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockNotificationRepository.findOne.mockResolvedValue(mockNotificationType);
      mockUserNotificationRepository.create.mockReturnValue(mockUserNotification);
      mockUserNotificationRepository.save.mockResolvedValue(mockUserNotification);

      const result = await service.sendCourseAssignedNotification(1, { course_title: null, pk_course_id: 1 });

      expect(result.statusMessage).toEqual('Success');
    });
  });
});