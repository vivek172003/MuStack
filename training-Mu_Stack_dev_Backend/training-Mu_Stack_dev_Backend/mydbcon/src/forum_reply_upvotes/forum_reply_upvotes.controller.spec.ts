import { Test, TestingModule } from '@nestjs/testing';
import { ForumReplyUpvotesController } from './forum_reply_upvotes.controller';
import { ForumReplyUpvotesService } from './forum_reply_upvotes.service';
import { CreateForumReplyUpvoteDto } from './dto/create-forum_reply_upvotes.dto';
import { UpdateForumReplyUpvoteDto } from './dto/update-forum_reply_upvotes.dto';
import { JwtService } from '@nestjs/jwt';
import { HttpStatus, NotFoundException } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';

describe('ForumReplyUpvotesController', () => {
  let controller: ForumReplyUpvotesController;
  let service: ForumReplyUpvotesService;

  const mockForumReplyUpvotesService = {
    create: jest.fn(),
    remove: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn(),
    verify: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ForumReplyUpvotesController],
      providers: [
        {
          provide: ForumReplyUpvotesService,
          useValue: mockForumReplyUpvotesService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
      ],
    }).compile();

    controller = module.get<ForumReplyUpvotesController>(ForumReplyUpvotesController);
    service = module.get<ForumReplyUpvotesService>(ForumReplyUpvotesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    const validCreateDto: CreateForumReplyUpvoteDto = { forumReplyID: 1 };
    const mockRequest = { user: { userID: 1 } };

    it('should successfully create an upvote with valid DTO', async () => {
      const expectedResult = { message: 'Successfully liked' };
      mockForumReplyUpvotesService.create.mockResolvedValue(expectedResult);

      const result = await controller.create(validCreateDto, mockRequest);

      expect(service.create).toHaveBeenCalledWith(validCreateDto, 1);
      expect(result).toEqual(expectedResult);
    });

    it('should handle NotFoundException from service', async () => {
      const error = new NotFoundException('Reply not found');
      mockForumReplyUpvotesService.create.mockRejectedValue(error);

      const result = await controller.create(validCreateDto, mockRequest);

      expect(service.create).toHaveBeenCalledWith(validCreateDto, 1);
      expect(result).toEqual({
        success: false,
        message: 'Failed to like reply: Reply not found',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      });
    });

    it('should handle generic service error', async () => {
      const error = new Error('Unexpected error');
      mockForumReplyUpvotesService.create.mockRejectedValue(error);

      const result = await controller.create(validCreateDto, mockRequest);

      expect(service.create).toHaveBeenCalledWith(validCreateDto, 1);
      expect(result).toEqual({
        success: false,
        message: 'Failed to like reply: Unexpected error',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      });
    });

    it('should handle invalid DTO with missing forumReplyID', async () => {
      const invalidDto = { forumReplyID: undefined } as any;
      const validationPipe = new ValidationPipe({ transform: true, forbidNonWhitelisted: true });

      await expect(
        validationPipe.transform(invalidDto, { type: 'body', metatype: CreateForumReplyUpvoteDto })
      ).rejects.toThrow();
    });

    it('should handle invalid DTO with non-integer forumReplyID', async () => {
      const invalidDto = { forumReplyID: 'not-a-number' } as any;
      const validationPipe = new ValidationPipe({ transform: true, forbidNonWhitelisted: true });

      await expect(
        validationPipe.transform(invalidDto, { type: 'body', metatype: CreateForumReplyUpvoteDto })
      ).rejects.toThrow();
    });

    it('should handle missing userID in request', async () => {
      const invalidRequest = { user: {} };

      await expect(controller.create(validCreateDto, invalidRequest)).rejects.toThrow();
    });

    it('should handle null service response', async () => {
      mockForumReplyUpvotesService.create.mockResolvedValue(null);

      const result = await controller.create(validCreateDto, mockRequest);

      expect(service.create).toHaveBeenCalledWith(validCreateDto, 1);
      expect(result).toEqual(null);
    });

    it('should handle already upvoted response', async () => {
      const expectedResult = { message: 'You already liked this reply' };
      mockForumReplyUpvotesService.create.mockResolvedValue(expectedResult);

      const result = await controller.create(validCreateDto, mockRequest);

      expect(service.create).toHaveBeenCalledWith(validCreateDto, 1);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('remove', () => {
    const validUpdateDto: UpdateForumReplyUpvoteDto = { forumReplyID: 1 };
    const mockRequest = { user: { userID: 1 } };

    it('should successfully remove an upvote with valid DTO', async () => {
      const expectedResult = { message: 'Successfully unliked' };
      mockForumReplyUpvotesService.remove.mockResolvedValue(expectedResult);

      const result = await controller.remove(validUpdateDto, mockRequest);

      expect(service.remove).toHaveBeenCalledWith(validUpdateDto, 1);
      expect(result).toEqual(expectedResult);
    });

    it('should handle NotFoundException from service', async () => {
      const error = new NotFoundException('No like found for this user and reply');
      mockForumReplyUpvotesService.remove.mockRejectedValue(error);

      const result = await controller.remove(validUpdateDto, mockRequest);

      expect(service.remove).toHaveBeenCalledWith(validUpdateDto, 1);
      expect(result).toEqual({
        success: false,
        message: 'Failed to unlike reply: No like found for this user and reply',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      });
    });

    it('should handle generic service error', async () => {
      const error = new Error('Unexpected error');
      mockForumReplyUpvotesService.remove.mockRejectedValue(error);

      const result = await controller.remove(validUpdateDto, mockRequest);

      expect(service.remove).toHaveBeenCalledWith(validUpdateDto, 1);
      expect(result).toEqual({
        success: false,
        message: 'Failed to unlike reply: Unexpected error',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      });
    });

    it('should handle invalid DTO with missing forumReplyID', async () => {
      const invalidDto = { forumReplyID: undefined } as any;
      const validationPipe = new ValidationPipe({ transform: true, forbidNonWhitelisted: true });

      await expect(
        validationPipe.transform(invalidDto, { type: 'body', metatype: UpdateForumReplyUpvoteDto })
      ).rejects.toThrow();
    });

    it('should handle invalid DTO with non-integer forumReplyID', async () => {
      const invalidDto = { forumReplyID: 'not-a-number' } as any;
      const validationPipe = new ValidationPipe({ transform: true, forbidNonWhitelisted: true });

      await expect(
        validationPipe.transform(invalidDto, { type: 'body', metatype: UpdateForumReplyUpvoteDto })
      ).rejects.toThrow();
    });

    it('should handle missing userID in request', async () => {
      const invalidRequest = { user: {} };

      await expect(controller.remove(validUpdateDto, invalidRequest)).rejects.toThrow();
    });

    it('should handle null service response', async () => {
      mockForumReplyUpvotesService.remove.mockResolvedValue(null);

      const result = await controller.remove(validUpdateDto, mockRequest);

      expect(service.remove).toHaveBeenCalledWith(validUpdateDto, 1);
      expect(result).toEqual(null);
    });

    it('should handle unexpected service response format', async () => {
      const unexpectedResult = { unexpected: 'data' };
      mockForumReplyUpvotesService.remove.mockResolvedValue(unexpectedResult);

      const result = await controller.remove(validUpdateDto, mockRequest);

      expect(service.remove).toHaveBeenCalledWith(validUpdateDto, 1);
      expect(result).toEqual(unexpectedResult);
    });
  });
});