import { Test, TestingModule } from '@nestjs/testing';
import { ForumRepliesController } from './forum-replies.controller';
import { ForumRepliesService } from './forum-replies.service';
import { ValidationService } from 'src/validations/validation.service';
import { CreateForumReplyDto } from './dto/create-forum-replies.dto';
import { UpdateForumReplyDto } from './dto/update-forum-replies.dto';
import { BadRequestException } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';

describe('ForumRepliesController', () => {
  let controller: ForumRepliesController;
  let service: ForumRepliesService;
  let validationService: ValidationService;

  const mockForumRepliesService = {
    createForumReply: jest.fn(),
    updateForumReply: jest.fn(),
    getReplyById: jest.fn(),
    deleteForumReply: jest.fn(),
    getRepliesByForumId: jest.fn(),
    getRepliesByUserId: jest.fn(),
    getAllForumReplies: jest.fn(),
  };

  const mockValidationService = {
    validateForumText: jest.fn(),
  };

  const mockAuthGuard = {
    canActivate: jest.fn(() => true),
  };

  const mockPermissionsGuard = {
    canActivate: jest.fn(() => true),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ForumRepliesController],
      providers: [
        {
          provide: ForumRepliesService,
          useValue: mockForumRepliesService,
        },
        {
          provide: ValidationService,
          useValue: mockValidationService,
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue(mockAuthGuard)
      .overrideGuard(PermissionsGuard)
      .useValue(mockPermissionsGuard)
      .compile();

    controller = module.get<ForumRepliesController>(ForumRepliesController);
    service = module.get<ForumRepliesService>(ForumRepliesService);
    validationService = module.get<ValidationService>(ValidationService);

    // Reset mocks between tests
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    const mockRequest = {
      user: { userID: 1 },
    };

    const validCreateDto: CreateForumReplyDto = {
      forumId: 1,
      userId: 1,
      replyText: 'This is a valid reply text with at least 25 characters',
      createdBy: 1,
      updatedBy: 1,
      comments: 'test comment',
    };

    it('should create a forum reply successfully', async () => {
      mockValidationService.validateForumText.mockReturnValue({ valid: true });
      mockForumRepliesService.createForumReply.mockResolvedValue({
        message: 'replied to query successfully',
        forumReplyId: 1,
      });

      const result = await controller.create(validCreateDto, mockRequest);

      expect(result).toEqual({
        message: 'replied to query successfully',
        forumReplyId: 1,
      });
      expect(mockValidationService.validateForumText).toHaveBeenCalledWith(validCreateDto.replyText);
      expect(mockForumRepliesService.createForumReply).toHaveBeenCalledWith({
        ...validCreateDto,
        userId: mockRequest.user.userID,
        createdBy: mockRequest.user.userID,
        updatedBy: mockRequest.user.userID,
      });
      expect(mockAuthGuard.canActivate).toHaveBeenCalled();
      expect(mockPermissionsGuard.canActivate).toHaveBeenCalled();
    });

    it('should throw BadRequestException if forumId is missing', async () => {
      const invalidDto = { ...validCreateDto, forumId: null };

      await expect(controller.create(invalidDto, mockRequest)).rejects.toThrow(BadRequestException);
      await expect(controller.create(invalidDto, mockRequest)).rejects.toThrow('forumId is required');
      expect(mockValidationService.validateForumText).not.toHaveBeenCalled();
      expect(mockForumRepliesService.createForumReply).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if replyText is missing', async () => {
      const invalidDto = { ...validCreateDto, replyText: null };

      await expect(controller.create(invalidDto, mockRequest)).rejects.toThrow(BadRequestException);
      await expect(controller.create(invalidDto, mockRequest)).rejects.toThrow('replyText is required');
      expect(mockValidationService.validateForumText).not.toHaveBeenCalled();
      expect(mockForumRepliesService.createForumReply).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if replyText validation fails with message', async () => {
      mockValidationService.validateForumText.mockReturnValue({
        valid: false,
        message: 'Reply text is too short',
      });

      await expect(controller.create(validCreateDto, mockRequest)).rejects.toThrow(BadRequestException);
      await expect(controller.create(validCreateDto, mockRequest)).rejects.toThrow('Reply text is too short');
      expect(mockValidationService.validateForumText).toHaveBeenCalledWith(validCreateDto.replyText);
      expect(mockForumRepliesService.createForumReply).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if replyText validation fails without message', async () => {
      mockValidationService.validateForumText.mockReturnValue({ valid: false });

      await expect(controller.create(validCreateDto, mockRequest)).rejects.toThrow(BadRequestException);
      await expect(controller.create(validCreateDto, mockRequest)).rejects.toThrow('Invalid replyText');
      expect(mockValidationService.validateForumText).toHaveBeenCalledWith(validCreateDto.replyText);
      expect(mockForumRepliesService.createForumReply).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const mockRequest = {
      user: { userID: 1 },
    };

    const validUpdateDto: UpdateForumReplyDto = {
      forumReplyId: 1,
      forumId: 1,
      replyText: 'This is an updated reply text with at least 25 characters',
      updatedBy: 1,
      comments: 'updated comment',
    };

    it('should update a forum reply successfully', async () => {
      mockValidationService.validateForumText.mockReturnValue({ valid: true });
      mockForumRepliesService.updateForumReply.mockResolvedValue({
        message: 'Reply updated successfully',
        updatedReply: {
          replyDetails: { replyID: 1, replyText: validUpdateDto.replyText },
          userDetails: { userID: 1, userName: 'Test User' },
          updatedDate: new Date(),
        },
      });

      const result = await controller.update(validUpdateDto, mockRequest);

      expect(result).toEqual({
        message: 'Reply updated successfully',
        updatedReply: {
          replyDetails: { replyID: 1, replyText: validUpdateDto.replyText },
          userDetails: { userID: 1, userName: 'Test User' },
          updatedDate: expect.any(Date),
        },
      });
      expect(mockValidationService.validateForumText).toHaveBeenCalledWith(validUpdateDto.replyText);
      expect(mockForumRepliesService.updateForumReply).toHaveBeenCalledWith({
        ...validUpdateDto,
        forumReplyId: Number(validUpdateDto.forumReplyId),
        updatedBy: mockRequest.user.userID,
      });
      expect(mockAuthGuard.canActivate).toHaveBeenCalled();
      expect(mockPermissionsGuard.canActivate).toHaveBeenCalled();
    });

    it('should return error if forumReplyId is missing', async () => {
      const invalidDto = { ...validUpdateDto, forumReplyId: null };

      const result = await controller.update(invalidDto, mockRequest);

      expect(result).toEqual({ success: false, message: 'Reply ID is required' });
      expect(mockValidationService.validateForumText).not.toHaveBeenCalled();
      expect(mockForumRepliesService.updateForumReply).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if replyText is missing', async () => {
      const invalidDto = { ...validUpdateDto, replyText: null };

      await expect(controller.update(invalidDto, mockRequest)).rejects.toThrow(BadRequestException);
      await expect(controller.update(invalidDto, mockRequest)).rejects.toThrow('replyText is required');
      expect(mockValidationService.validateForumText).not.toHaveBeenCalled();
      expect(mockForumRepliesService.updateForumReply).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if replyText validation fails with message', async () => {
      mockValidationService.validateForumText.mockReturnValue({
        valid: false,
        message: 'Reply text is too short',
      });

      await expect(controller.update(validUpdateDto, mockRequest)).rejects.toThrow(BadRequestException);
      await expect(controller.update(validUpdateDto, mockRequest)).rejects.toThrow('Reply text is too short');
      expect(mockValidationService.validateForumText).toHaveBeenCalledWith(validUpdateDto.replyText);
      expect(mockForumRepliesService.updateForumReply).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if replyText validation fails without message', async () => {
      mockValidationService.validateForumText.mockReturnValue({ valid: false });

      await expect(controller.update(validUpdateDto, mockRequest)).rejects.toThrow(BadRequestException);
      await expect(controller.update(validUpdateDto, mockRequest)).rejects.toThrow('Invalid replyText');
      expect(mockValidationService.validateForumText).toHaveBeenCalledWith(validUpdateDto.replyText);
      expect(mockForumRepliesService.updateForumReply).not.toHaveBeenCalled();
    });

    it('should convert string forumReplyId to number', async () => {
      mockValidationService.validateForumText.mockReturnValue({ valid: true });
      mockForumRepliesService.updateForumReply.mockResolvedValue({
        message: 'Reply updated successfully',
        updatedReply: {
          replyDetails: { replyID: 1 },
        },
      });

      const stringIdDto = {
        ...validUpdateDto,
        forumReplyId: '1' as any, // Simulate string input
      };

      const result = await controller.update(stringIdDto, mockRequest);

      expect(result).toEqual({
        message: 'Reply updated successfully',
        updatedReply: { replyDetails: { replyID: 1 } },
      });
      expect(mockForumRepliesService.updateForumReply).toHaveBeenCalledWith(
        expect.objectContaining({
          forumReplyId: 1, // Ensure it's converted to a number
          updatedBy: mockRequest.user.userID,
        })
      );
    });
  });

  describe('remove', () => {
    const mockRequest = {
      user: { userID: 1, role: 'User' },
    };

    const adminRequest = {
      user: { userID: 2, role: 'Admin' },
    };

    const deleteDto = { forumReplyId: 1 };

    it('should delete a forum reply successfully when user is the owner', async () => {
      mockForumRepliesService.getReplyById.mockResolvedValue({
        id: 1,
        userId: 1, // Same as requesting user
        forumId: 1,
      });
      mockForumRepliesService.deleteForumReply.mockResolvedValue({
        message: 'Reply deleted successfully',
        deletedReplyId: 1,
      });

      const result = await controller.remove(deleteDto, mockRequest);

      expect(result).toEqual({
        message: 'Reply deleted successfully',
        deletedReplyId: 1,
      });
      expect(mockForumRepliesService.getReplyById).toHaveBeenCalledWith(deleteDto.forumReplyId);
      expect(mockForumRepliesService.deleteForumReply).toHaveBeenCalledWith(deleteDto.forumReplyId);
      expect(mockAuthGuard.canActivate).toHaveBeenCalled();
      expect(mockPermissionsGuard.canActivate).toHaveBeenCalled();
    });

    it('should delete a forum reply successfully when user is an admin', async () => {
      mockForumRepliesService.getReplyById.mockResolvedValue({
        id: 1,
        userId: 3, // Different from admin's userID
        forumId: 1,
      });
      mockForumRepliesService.deleteForumReply.mockResolvedValue({
        message: 'Reply deleted successfully',
        deletedReplyId: 1,
      });

      const result = await controller.remove(deleteDto, adminRequest);

      expect(result).toEqual({
        message: 'Reply deleted successfully',
        deletedReplyId: 1,
      });
      expect(mockForumRepliesService.getReplyById).toHaveBeenCalledWith(deleteDto.forumReplyId);
      expect(mockForumRepliesService.deleteForumReply).toHaveBeenCalledWith(deleteDto.forumReplyId);
      expect(mockAuthGuard.canActivate).toHaveBeenCalled();
      expect(mockPermissionsGuard.canActivate).toHaveBeenCalled();
    });

    it('should return error if forumReplyId is missing', async () => {
      const invalidDto = { forumReplyId: null };

      const result = await controller.remove(invalidDto, mockRequest);

      expect(result).toEqual({ success: false, message: 'Reply ID is required' });
      expect(mockForumRepliesService.getReplyById).not.toHaveBeenCalled();
      expect(mockForumRepliesService.deleteForumReply).not.toHaveBeenCalled();
    });

    it('should return error if reply is not found', async () => {
      mockForumRepliesService.getReplyById.mockResolvedValue(null);

      const result = await controller.remove(deleteDto, mockRequest);

      expect(result).toEqual({ success: false, message: 'Reply not found' });
      expect(mockForumRepliesService.getReplyById).toHaveBeenCalledWith(deleteDto.forumReplyId);
      expect(mockForumRepliesService.deleteForumReply).not.toHaveBeenCalled();
    });

    it('should return error if user is not authorized to delete the reply', async () => {
      mockForumRepliesService.getReplyById.mockResolvedValue({
        id: 1,
        userId: 2, // Different from requesting user's ID
        forumId: 1,
      });

      const result = await controller.remove(deleteDto, mockRequest);

      expect(result).toEqual({ success: false, message: 'You are not authorized to delete this reply' });
      expect(mockForumRepliesService.getReplyById).toHaveBeenCalledWith(deleteDto.forumReplyId);
      expect(mockForumRepliesService.deleteForumReply).not.toHaveBeenCalled();
    });
  });
});