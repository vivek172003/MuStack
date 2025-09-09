import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationService } from './notification.service';
import { Notification } from './entity/notification.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { NotFoundException, InternalServerErrorException } from '@nestjs/common';

describe('NotificationService', () => {
  let service: NotificationService;
  let notificationRepository: Repository<Notification>;
  let employeeRepository: Repository<UserDetails>;

  const mockNotificationRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    delete: jest.fn(),
  };

  const mockEmployeeRepository = {
    findOne: jest.fn(),
  };

  const mockUser: UserDetails = {
    pk_user_id: 1,
    employee_id: 'EMP001',
    employee_name: 'John Doe',
    first_name: 'John',
    last_name: 'Doe',
    email: 'john.doe@example.com',
    phone_number: '1234567890',
    password: 'hashedpassword',
    created_by: 1,
    updated_by: null,
    created_date: new Date('2023-01-01'),
    updated_date: new Date('2023-01-02'),
    is_active: true,
    userRoles: [],
    userCourses: [],
    userNotifications: [],
    department: null,
    position: null,
    hire_date: null,
  } as unknown as UserDetails;

  const mockNotification: Notification = {
    pk_notification_type_id: 1,
    notification_type: 'INFO',
    notification_text: 'Test notification',
    comments: 'Test comment',
    created_by: 1,
    updated_by: null,
    created_date: new Date('2023-01-01'),
    updated_date: new Date('2023-01-02'),
    userNotifications: [],
    createdBy: mockUser,
    updatedBy: null,
  };

  const mockCreateNotificationDto: CreateNotificationDto = {
    notificationType: 'INFO',
    notificationText: 'Test notification',
    comments: 'Test comment',
    createdBy: 1,
  };

  const mockUpdateNotificationDto: UpdateNotificationDto = {
    notificationType: 'WARNING',
    notificationText: 'Updated notification',
    comments: 'Updated comment',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationService,
        {
          provide: getRepositoryToken(Notification),
          useValue: mockNotificationRepository,
        },
        {
          provide: getRepositoryToken(UserDetails),
          useValue: mockEmployeeRepository,
        },
      ],
    }).compile();

    service = module.get<NotificationService>(NotificationService);
    notificationRepository = module.get<Repository<Notification>>(getRepositoryToken(Notification));
    employeeRepository = module.get<Repository<UserDetails>>(getRepositoryToken(UserDetails));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a notification successfully', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(mockUser);
      mockNotificationRepository.create.mockReturnValue(mockNotification);
      mockNotificationRepository.save.mockResolvedValue(mockNotification);

      const result = await service.create(mockCreateNotificationDto);

      expect(employeeRepository.findOne).toHaveBeenCalledWith({
        where: { pk_user_id: mockCreateNotificationDto.createdBy },
      });
      expect(notificationRepository.create).toHaveBeenCalledWith({
        notification_type: mockCreateNotificationDto.notificationType,
        notification_text: mockCreateNotificationDto.notificationText,
        comments: mockCreateNotificationDto.comments,
      });
      expect(notificationRepository.save).toHaveBeenCalledWith(mockNotification);
      expect(result).toEqual({
        NotificationTypeId: mockNotification.pk_notification_type_id,
        notificationType: mockNotification.notification_type,
        notificationText: mockNotification.notification_text,
        createdDate: mockNotification.created_date,
        updatedDate: mockNotification.updated_date,
        comments: mockNotification.comments,
      });
    });

    it('should throw NotFoundException if user is not found', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(null);

      await expect(service.create(mockCreateNotificationDto)).rejects.toThrowError(
        new NotFoundException('User not found'),
      );

      expect(employeeRepository.findOne).toHaveBeenCalledWith({
        where: { pk_user_id: mockCreateNotificationDto.createdBy },
      });
      expect(notificationRepository.create).not.toHaveBeenCalled();
      expect(notificationRepository.save).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(mockUser);
      mockNotificationRepository.create.mockReturnValue(mockNotification);
      mockNotificationRepository.save.mockRejectedValue(new Error('Database error'));

      await expect(service.create(mockCreateNotificationDto)).rejects.toThrowError(
        new InternalServerErrorException('Failed to create notification'),
      );

      expect(employeeRepository.findOne).toHaveBeenCalled();
      expect(notificationRepository.create).toHaveBeenCalled();
      expect(notificationRepository.save).toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return an array of notifications', async () => {
      const notifications = [mockNotification];
      mockNotificationRepository.find.mockResolvedValue(notifications);

      const result = await service.findAll();

      expect(notificationRepository.find).toHaveBeenCalled();
      expect(result).toEqual(
        notifications.map(notification => ({
          NotificationTypeId: notification.pk_notification_type_id,
          notificationType: notification.notification_type,
          notificationText: notification.notification_text,
          createdDate: notification.created_date,
          updatedDate: notification.updated_date,
          comments: notification.comments,
        })),
      );
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockNotificationRepository.find.mockRejectedValue(new Error('Database error'));

      await expect(service.findAll()).rejects.toThrowError(
        new InternalServerErrorException('Failed to fetch notifications'),
      );

      expect(notificationRepository.find).toHaveBeenCalled();
    });

    it('should return an empty array if no notifications exist', async () => {
      mockNotificationRepository.find.mockResolvedValue([]);

      const result = await service.findAll();

      expect(notificationRepository.find).toHaveBeenCalled();
      expect(result).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('should return a single notification', async () => {
      mockNotificationRepository.findOne.mockResolvedValue(mockNotification);

      const result = await service.findOne(1);

      expect(notificationRepository.findOne).toHaveBeenCalledWith({
        where: { pk_notification_type_id: 1 },
      });
      expect(result).toEqual({
        NotificationTypeId: mockNotification.pk_notification_type_id,
        notificationType: mockNotification.notification_type,
        notificationText: mockNotification.notification_text,
        createdDate: mockNotification.created_date,
        updatedDate: mockNotification.updated_date,
        comments: mockNotification.comments,
      });
    });

    it('should throw NotFoundException if notification is not found', async () => {
      mockNotificationRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(1)).rejects.toThrowError(
        new NotFoundException('Notification with ID 1 not found'),
      );

      expect(notificationRepository.findOne).toHaveBeenCalledWith({
        where: { pk_notification_type_id: 1 },
      });
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockNotificationRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.findOne(1)).rejects.toThrowError(
        new InternalServerErrorException('Failed to fetch notification'),
      );

      expect(notificationRepository.findOne).toHaveBeenCalledWith({
        where: { pk_notification_type_id: 1 },
      });
    });
  });

  describe('update', () => {
    it('should update a notification successfully', async () => {
      const updatedNotification = {
        ...mockNotification,
        notification_type: mockUpdateNotificationDto.notificationType,
        notification_text: mockUpdateNotificationDto.notificationText,
        comments: mockUpdateNotificationDto.comments,
      };
      mockNotificationRepository.findOne.mockResolvedValue(mockNotification);
      mockNotificationRepository.save.mockResolvedValue(updatedNotification);

      const result = await service.update(1, mockUpdateNotificationDto);

      expect(notificationRepository.findOne).toHaveBeenCalledWith({
        where: { pk_notification_type_id: 1 },
      });
      expect(notificationRepository.save).toHaveBeenCalledWith(updatedNotification);
      expect(result).toEqual({
        NotificationTypeId: updatedNotification.pk_notification_type_id,
        notificationType: updatedNotification.notification_type,
        notificationText: updatedNotification.notification_text,
        createdDate: updatedNotification.created_date,
        updatedDate: updatedNotification.updated_date,
        comments: updatedNotification.comments,
      });
    });

    it('should update only provided fields', async () => {
      const partialUpdateDto: UpdateNotificationDto = {
        notificationText: 'Partially updated notification',
      };
      const updatedNotification = {
        ...mockNotification,
        notification_text: partialUpdateDto.notificationText,
      };
      mockNotificationRepository.findOne.mockResolvedValue(mockNotification);
      mockNotificationRepository.save.mockResolvedValue(updatedNotification);

      const result = await service.update(1, partialUpdateDto);

      expect(notificationRepository.findOne).toHaveBeenCalledWith({
        where: { pk_notification_type_id: 1 },
      });
      expect(notificationRepository.save).toHaveBeenCalledWith({
        ...mockNotification,
        notification_text: partialUpdateDto.notificationText,
      });
      expect(result).toEqual({
        NotificationTypeId: updatedNotification.pk_notification_type_id,
        notificationType: updatedNotification.notification_type,
        notificationText: updatedNotification.notification_text,
        createdDate: updatedNotification.created_date,
        updatedDate: updatedNotification.updated_date,
        comments: updatedNotification.comments,
      });
    });

    it('should throw NotFoundException if notification is not found', async () => {
      mockNotificationRepository.findOne.mockResolvedValue(null);

      await expect(service.update(1, mockUpdateNotificationDto)).rejects.toThrowError(
        new NotFoundException('Notification with ID 1 not found'),
      );

      expect(notificationRepository.findOne).toHaveBeenCalledWith({
        where: { pk_notification_type_id: 1 },
      });
      expect(notificationRepository.save).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockNotificationRepository.findOne.mockResolvedValue(mockNotification);
      mockNotificationRepository.save.mockRejectedValue(new Error('Database error'));

      await expect(service.update(1, mockUpdateNotificationDto)).rejects.toThrowError(
        new InternalServerErrorException('Failed to update notification'),
      );

      expect(notificationRepository.findOne).toHaveBeenCalled();
      expect(notificationRepository.save).toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete a notification successfully', async () => {
      mockNotificationRepository.delete.mockResolvedValue({ affected: 1 });

      const result = await service.remove(1);

      expect(notificationRepository.delete).toHaveBeenCalledWith(1);
      expect(result).toEqual({ message: 'Notification with ID 1 deleted successfully' });
    });

    it('should throw NotFoundException if notification is not found', async () => {
      mockNotificationRepository.delete.mockResolvedValue({ affected: 0 });

      await expect(service.remove(1)).rejects.toThrowError(
        new NotFoundException('Notification with ID 1 not found'),
      );

      expect(notificationRepository.delete).toHaveBeenCalledWith(1);
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockNotificationRepository.delete.mockRejectedValue(new Error('Database error'));

      await expect(service.remove(1)).rejects.toThrowError(
        new InternalServerErrorException('Failed to delete notification'),
      );

      expect(notificationRepository.delete).toHaveBeenCalledWith(1);
    });
  });

  describe('convertToCamelCase', () => {
    it('should convert snake_case notification to camelCase', () => {
      const result = (service as any).convertToCamelCase(mockNotification);

      expect(result).toEqual({
        NotificationTypeId: mockNotification.pk_notification_type_id,
        notificationType: mockNotification.notification_type,
        notificationText: mockNotification.notification_text,
        createdDate: mockNotification.created_date,
        updatedDate: mockNotification.updated_date,
        comments: mockNotification.comments,
      });
    });
  });
});