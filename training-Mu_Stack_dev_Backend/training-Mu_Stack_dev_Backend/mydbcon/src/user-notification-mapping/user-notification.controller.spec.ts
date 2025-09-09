import { Test, TestingModule } from '@nestjs/testing';
import { UserNotificationController } from './user-notification.controller';
import { UserNotificationService } from './user-notification.service';
import { AuthGuard } from '../auth/auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { HttpException, HttpStatus, BadRequestException, NotFoundException } from '@nestjs/common';

describe('UserNotificationController', () => {
  let controller: UserNotificationController;
  let service: UserNotificationService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserNotificationController],
      providers: [
        {
          provide: UserNotificationService,
          useValue: {
            findByUserId: jest.fn(),
            markAsSeen: jest.fn(),
          },
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: jest.fn(() => true) }) // Mock AuthGuard to allow all requests
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: jest.fn(() => true) }) // Mock PermissionsGuard to allow all requests
      .compile();

    controller = module.get<UserNotificationController>(UserNotificationController);
    service = module.get<UserNotificationService>(UserNotificationService);
  });

  describe('findByUserId', () => {
    it('should return notifications successfully', async () => {
      const userID = 1;
      const mockResponse = {
        statusMessage: 'Success',
        responseBody: [
          {
            notificationId: 1,
            notificationText: 'Course enrolled',
            redirectedTo: '/course/1',
            createdDate: new Date(),
            isSeenDate: null,
          },
        ],
      };
      const request = { user: { userID } };

      jest.spyOn(service, 'findByUserId').mockResolvedValue(mockResponse);

      const result = await controller.findByUserId(request);

      expect(service.findByUserId).toHaveBeenCalledWith(userID);
      expect(result).toEqual(mockResponse);
    });

    it('should throw HttpException when service throws HttpException', async () => {
      const userID = 1;
      const request = { user: { userID } };
      const badRequestException = new BadRequestException('Valid User ID is required');

      jest.spyOn(service, 'findByUserId').mockRejectedValue(badRequestException);

      await expect(controller.findByUserId(request)).rejects.toThrow(badRequestException);
      expect(service.findByUserId).toHaveBeenCalledWith(userID);
    });

    it('should throw InternalServerError when service throws generic error', async () => {
      const userID = 1;
      const request = { user: { userID } };
      const genericError = new Error('Database error');

      jest.spyOn(service, 'findByUserId').mockRejectedValue(genericError);

      await expect(controller.findByUserId(request)).rejects.toThrow(
        new HttpException('Internal server error', HttpStatus.INTERNAL_SERVER_ERROR),
      );
      expect(service.findByUserId).toHaveBeenCalledWith(userID);
    });
  });

  describe('markAsSeen', () => {
    it('should mark notification as seen successfully', async () => {
      const notificationId = 1;
      const mockResponse = {
        statusMessage: 'Success',
        responseBody: { message: 'Notification marked as seen' },
      };
      const request = { user: { userID: 1 } };
      const body =  notificationId ;

      jest.spyOn(service, 'markAsSeen').mockResolvedValue(mockResponse);

      const result = await controller.markAsSeen(body);

      expect(service.markAsSeen).toHaveBeenCalledWith(notificationId);
      expect(result).toEqual(mockResponse);
    });

    it('should throw HttpException when service throws HttpException', async () => {
      const notificationId = 1;
      const request = { user: { userID: 1 } };
      const body =  notificationId ;
      const notFoundException = new NotFoundException('User Notification not found');

      jest.spyOn(service, 'markAsSeen').mockRejectedValue(notFoundException);

      await expect(controller.markAsSeen(body)).rejects.toThrow(notFoundException);
      expect(service.markAsSeen).toHaveBeenCalledWith(notificationId);
    });

    it('should throw InternalServerError when service throws generic error', async () => {
      const notificationId = 1;
      const request = { user: { userID: 1 } };
      const body = notificationId ;
      const genericError = new Error('Database error');

      jest.spyOn(service, 'markAsSeen').mockRejectedValue(genericError);

      await expect(controller.markAsSeen(body)).rejects.toThrow(
        new HttpException('Internal server error', HttpStatus.INTERNAL_SERVER_ERROR),
      );
      expect(service.markAsSeen).toHaveBeenCalledWith(notificationId);
    });

    it('should call markAsSeen with the notificationId from the body', async () => {
      const notificationId = 5;
      const request = { user: { userID: 1 } };
      const body =  notificationId ;
      const mockResult = { statusMessage: 'Success', responseBody: { message: 'Updated' } };
      jest.spyOn(service, 'markAsSeen').mockResolvedValue(mockResult);

      await controller.markAsSeen(body);

      expect(service.markAsSeen).toHaveBeenCalledWith(notificationId);
    });
  });
});