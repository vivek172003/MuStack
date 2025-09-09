import { Test, TestingModule } from '@nestjs/testing';
import { TopicsController } from './topics.controller';
import { TopicsService } from './topics.service';
import { AuthGuard } from '../auth/auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { InternalServerErrorException } from '@nestjs/common';

describe('TopicsController', () => {
  let controller: TopicsController;
  let service: TopicsService;

  const mockTopicsService = {
    findAll: jest.fn(),
  };

  const mockRequest = {
    user: {
      userId: 1,
      permissions: [69],
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TopicsController],
      providers: [
        {
          provide: TopicsService,
          useValue: mockTopicsService,
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<TopicsController>(TopicsController);
    service = module.get<TopicsService>(TopicsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return an array of topics', async () => {
      const result = [
        { topicID: 1, topicName: 'Topic 1' },
        { topicID: 2, topicName: 'Topic 2' },
      ];

      jest.spyOn(service, 'findAll').mockResolvedValue(result);

      expect(await controller.findAll(mockRequest)).toBe(result);
      expect(service.findAll).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException when service throws an error', async () => {
      const errorMessage = 'Failed to retrieve topics';
      jest
        .spyOn(service, 'findAll')
        .mockRejectedValue(new Error(errorMessage));

      await expect(controller.findAll(mockRequest)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(controller.findAll(mockRequest)).rejects.toThrow(
        errorMessage,
      );
      expect(service.findAll).toHaveBeenCalled();
    });

    it('should call findAll service method with correct parameters', async () => {
      const findAllSpy = jest
        .spyOn(service, 'findAll')
        .mockResolvedValue([]);

      await controller.findAll(mockRequest);

      expect(findAllSpy).toHaveBeenCalledTimes(1);
      expect(findAllSpy).toHaveBeenCalledWith();
    });

    it('should handle empty topics array', async () => {
      const result = [];
      jest.spyOn(service, 'findAll').mockResolvedValue(result);

      expect(await controller.findAll(mockRequest)).toEqual([]);
      expect(service.findAll).toHaveBeenCalled();
    });

    it('should maintain data integrity of returned topics', async () => {
      const result = [
        { topicID: 1, topicName: 'Topic 1' },
        { topicID: 2, topicName: 'Topic 2' },
      ];

      jest.spyOn(service, 'findAll').mockResolvedValue(result);

      const response = await controller.findAll(mockRequest);
      expect(response).toEqual(result);
      expect(response).toHaveLength(2);
      expect(response[0]).toHaveProperty('topicID', 1);
      expect(response[0]).toHaveProperty('topicName', 'Topic 1');
      expect(response[1]).toHaveProperty('topicID', 2);
      expect(response[1]).toHaveProperty('topicName', 'Topic 2');
    });
  });
});