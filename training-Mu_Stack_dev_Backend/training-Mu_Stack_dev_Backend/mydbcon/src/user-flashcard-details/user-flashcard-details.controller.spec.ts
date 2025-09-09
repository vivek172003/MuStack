import { Test, TestingModule } from '@nestjs/testing';
import { UserFlashcardDetailsController } from './user-flashcard-details.controller';
import { UserFlashcardDetailsService } from './user-flashcard-details.service';
import { BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { UpdateUserFlashcardDetailsDto } from './dto/update-user-flashcard-details.dto';
import { JwtService } from '@nestjs/jwt';
import { AuthGuard } from '../auth/auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';

describe('UserFlashcardDetailsController', () => {
  let controller: UserFlashcardDetailsController;
  let service: UserFlashcardDetailsService;

  // Mock service
  const mockService = {
    getFlashcardsByTopicAndUser: jest.fn(),
    updateFlashcardStatus: jest.fn(),
  };

  // Mock JwtService
  const mockJwtService = {
    sign: jest.fn(),
    verify: jest.fn(),
  };

  // Mock PermissionsGuard
  const mockPermissionsGuard = {
    canActivate: jest.fn(() => true),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserFlashcardDetailsController],
      providers: [
        {
          provide: UserFlashcardDetailsService,
          useValue: mockService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: PermissionsGuard,
          useValue: mockPermissionsGuard,
        },
      ],
    })
      // Override AuthGuard to bypass JWT validation
      .overrideGuard(AuthGuard)
      .useValue({
        canActivate: jest.fn(() => true),
      })
      .compile();

    controller = module.get<UserFlashcardDetailsController>(UserFlashcardDetailsController);
    service = module.get<UserFlashcardDetailsService>(UserFlashcardDetailsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getFlashcardsByTopicAndUser', () => {
    it('should return flashcards successfully', async () => {
      const userID = 1;
      const courseID = 101;
      const topicID = 201;
      const mockResponse = {
        statusMessage: 'Success',
        responseBody: [
          {
            questionID: 1,
            questionText: 'What is 2+2?',
            answerID: 1,
            answerText: '4',
            flashcardStatus: false,
          },
        ],
      };

      mockService.getFlashcardsByTopicAndUser.mockResolvedValue(mockResponse);

      const request = { user: { userID: userID.toString() } };
      const result = await controller.getFlashcardsByTopicAndUser(request, courseID, topicID);

      expect(service.getFlashcardsByTopicAndUser).toHaveBeenCalledWith(topicID, userID, courseID);
      expect(result).toEqual(mockResponse);
    });

    it('should throw BadRequestException for invalid userID', async () => {
      const courseID = 101;
      const topicID = 201;
      const request = { user: { userID: 'invalid' } };

      await expect(controller.getFlashcardsByTopicAndUser(request, courseID, topicID)).rejects.toThrow(
        new BadRequestException({ statusMessage: 'Bad Request' }),
      );
      expect(service.getFlashcardsByTopicAndUser).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for invalid courseID', async () => {
      const userID = 1;
      const topicID = 201;
      const request = { user: { userID: userID.toString() } };

      await expect(controller.getFlashcardsByTopicAndUser(request, NaN, topicID)).rejects.toThrow(
        new BadRequestException({ statusMessage: 'Bad Request' }),
      );
      expect(service.getFlashcardsByTopicAndUser).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for invalid topicID', async () => {
      const userID = 1;
      const courseID = 101;
      const request = { user: { userID: userID.toString() } };

      await expect(controller.getFlashcardsByTopicAndUser(request, courseID, NaN)).rejects.toThrow(
        new BadRequestException({ statusMessage: 'Bad Request' }),
      );
      expect(service.getFlashcardsByTopicAndUser).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException when service throws an error', async () => {
      const userID = 1;
      const courseID = 101;
      const topicID = 201;
      const request = { user: { userID: userID.toString() } };

      mockService.getFlashcardsByTopicAndUser.mockRejectedValue(new Error('Service error'));

      await expect(controller.getFlashcardsByTopicAndUser(request, courseID, topicID)).rejects.toThrow(
        new InternalServerErrorException({ statusMessage: 'Service error' }),
      );
      expect(service.getFlashcardsByTopicAndUser).toHaveBeenCalledWith(topicID, userID, courseID);
    });
  });

  describe('updateFlashcardStatus', () => {
    it('should update flashcard status successfully', async () => {
      const userID = 1;
      const updateDto: UpdateUserFlashcardDetailsDto = {
        questionID: 1,
        flashcardStatus: true,
      };
      const mockResponse = {
        statusMessage: 'Flashcard status updated successfully.',
      };

      mockService.updateFlashcardStatus.mockResolvedValue(mockResponse);

      const request = { user: { userID: userID.toString() } };
      const result = await controller.updateFlashcardStatus(request, updateDto);

      expect(service.updateFlashcardStatus).toHaveBeenCalledWith(userID, updateDto.questionID, updateDto.flashcardStatus);
      expect(result).toEqual(mockResponse);
    });

    it('should throw BadRequestException when userID is missing', async () => {
      const updateDto: UpdateUserFlashcardDetailsDto = {
        questionID: 1,
        flashcardStatus: true,
      };
      const request = { user: {} };

      await expect(controller.updateFlashcardStatus(request, updateDto)).rejects.toThrow(
        new BadRequestException({ statusMessage: 'Bad Request' }),
      );
      expect(service.updateFlashcardStatus).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when questionID is missing', async () => {
      const userID = 1;
      const updateDto: UpdateUserFlashcardDetailsDto = {
        questionID: null,
        flashcardStatus: true,
      };
      const request = { user: { userID: userID.toString() } };

      await expect(controller.updateFlashcardStatus(request, updateDto)).rejects.toThrow(
        new BadRequestException({ statusMessage: 'Bad Request' }),
      );
      expect(service.updateFlashcardStatus).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException when service throws an error', async () => {
      const userID = 1;
      const updateDto: UpdateUserFlashcardDetailsDto = {
        questionID: 1,
        flashcardStatus: true,
      };
      const request = { user: { userID: userID.toString() } };

      mockService.updateFlashcardStatus.mockRejectedValue(new Error('Service error'));

      await expect(controller.updateFlashcardStatus(request, updateDto)).rejects.toThrow(
        new InternalServerErrorException({ statusMessage: 'Service error' }),
      );
      expect(service.updateFlashcardStatus).toHaveBeenCalledWith(userID, updateDto.questionID, updateDto.flashcardStatus);
    });
  });
});