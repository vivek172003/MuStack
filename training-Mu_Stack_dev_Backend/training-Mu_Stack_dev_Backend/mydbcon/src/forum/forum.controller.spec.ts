import { Test, TestingModule } from '@nestjs/testing';
import { ForumController } from './forum.controller';
import { ForumService } from './forum.service';
import { ValidationService } from '../validations/validation.service';
import { CreateForumDto } from './dto/create-forum.dto';
import { UpdateForumDto } from './dto/update-forum.dto';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';

describe('ForumController', () => {
  let controller: ForumController;
  let forumService: jest.Mocked<ForumService>;

  const mockForumService = {
    createForum: jest.fn(),
    findAll: jest.fn(),
    findByUserId: jest.fn(),
    findRepliesByUserId: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    getAllCourseNames: jest.fn(),
    findByCourse: jest.fn(),
  };

  const mockValidationService = {
    validate: jest.fn(),
  };

  const mockRequest = {
    user: {
      userID: 1,
      role: 'User',
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ForumController],
      providers: [
        {
          provide: ForumService,
          useValue: mockForumService,
        },
        {
          provide: ValidationService,
          useValue: mockValidationService,
        },
      ],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<ForumController>(ForumController);
    forumService = module.get(ForumService) as jest.Mocked<ForumService>;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    const createForumDto: CreateForumDto = {
      userId: 1,
      forumTitle: 'Test Forum',
      forumText: 'This is a test forum description.',
      courseId: 1,
      courseName: 'Test Course',
      createdBy: 1,
      updatedBy: 1,
    };

    it('should create a forum successfully', async () => {
      const result = { success: true, message: 'Forum successfully created', forumId: 1 };
      mockForumService.createForum.mockResolvedValue(result);

      const response = await controller.create(createForumDto, mockRequest);

      expect(forumService.createForum).toHaveBeenCalledWith({
        ...createForumDto,
        userId: mockRequest.user.userID,
        createdBy: mockRequest.user.userID,
        updatedBy: mockRequest.user.userID,
      });
      expect(response).toEqual(result);
    });

    it('should throw NotFoundException if user not found', async () => {
      mockForumService.createForum.mockRejectedValue(new NotFoundException('User not found'));

      await expect(controller.create(createForumDto, mockRequest)).rejects.toThrow(NotFoundException);
      expect(forumService.createForum).toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    const mockForums = {
      userDetails: [{ forumId: 1, forumTitle: 'Test Forum' }],
      meta: { currentPage: 1, totalPages: 1, totalItems: 1, itemsPerPage: 10 },
    };

    it('should retrieve all forums with pagination', async () => {
      mockForumService.findAll.mockResolvedValue(mockForums);

      const result = await controller.findAll(mockRequest, 1, 10);

      expect(forumService.findAll).toHaveBeenCalledWith(mockRequest.user.userID, 1, 10);
      expect(result).toEqual(mockForums);
    });

    it('should retrieve forums filtered by courseId', async () => {
      mockForumService.findByCourse.mockResolvedValue(mockForums);

      const result = await controller.findAll(mockRequest, 1, 10, '1');

      expect(forumService.findByCourse).toHaveBeenCalledWith(mockRequest.user.userID, 1, 1, 10);
      expect(result).toEqual(mockForums);
    });

    it('should throw BadRequestException for invalid courseId', async () => {
      await expect(controller.findAll(mockRequest, 1, 10, 'invalid')).rejects.toThrow(
        BadRequestException,
      );
      expect(forumService.findByCourse).not.toHaveBeenCalled();
    });

    it('should handle empty result set', async () => {
      const emptyResult = {
        userDetails: [],
        meta: { currentPage: 1, totalPages: 0, totalItems: 0, itemsPerPage: 10 },
      };
      mockForumService.findAll.mockResolvedValue(emptyResult);

      const result = await controller.findAll(mockRequest, 1, 10);

      expect(forumService.findAll).toHaveBeenCalledWith(mockRequest.user.userID, 1, 10);
      expect(result).toEqual(emptyResult);
    });

    it('should handle different pagination parameters', async () => {
      mockForumService.findAll.mockResolvedValue(mockForums);

      const result = await controller.findAll(mockRequest, 2, 20);

      expect(forumService.findAll).toHaveBeenCalledWith(mockRequest.user.userID, 2, 20);
      expect(result).toEqual(mockForums);
    });
  });

  describe('findMyQueries', () => {
    const mockQueries = {
      userDetails: [{ forumId: 1, forumTitle: 'My Query' }],
      meta: { currentPage: 1, totalPages: 1, totalItems: 1, itemsPerPage: 10 },
    };

    it('should retrieve forums created by the user', async () => {
      mockForumService.findByUserId.mockResolvedValue(mockQueries);

      const result = await controller.findMyQueries(mockRequest, 1, 10);

      expect(forumService.findByUserId).toHaveBeenCalledWith(mockRequest.user.userID, 1, 10);
      expect(result).toEqual(mockQueries);
    });

    it('should handle no forums found for the user', async () => {
      const emptyResult = {
        userDetails: [],
        meta: { currentPage: 1, totalPages: 0, totalItems: 0, itemsPerPage: 10 },
      };
      mockForumService.findByUserId.mockResolvedValue(emptyResult);

      const result = await controller.findMyQueries(mockRequest, 1, 10);

      expect(forumService.findByUserId).toHaveBeenCalledWith(mockRequest.user.userID, 1, 10);
      expect(result).toEqual(emptyResult);
    });

    it('should handle different pagination parameters', async () => {
      mockForumService.findByUserId.mockResolvedValue(mockQueries);

      const result = await controller.findMyQueries(mockRequest, 2, 20);

      expect(forumService.findByUserId).toHaveBeenCalledWith(mockRequest.user.userID, 2, 20);
      expect(result).toEqual(mockQueries);
    });
  });

  describe('findMyReplies', () => {
    const mockReplies = {
      userDetails: [{ forumId: 1, forumTitle: 'Forum with Reply' }],
      meta: { currentPage: 1, totalPages: 1, totalItems: 1, itemsPerPage: 10 },
    };

    it('should retrieve forums where the user has replied', async () => {
      mockForumService.findRepliesByUserId.mockResolvedValue(mockReplies);

      const result = await controller.findMyReplies(mockRequest, 1, 10);

      expect(forumService.findRepliesByUserId).toHaveBeenCalledWith(mockRequest.user.userID, 1, 10);
      expect(result).toEqual(mockReplies);
    });

    it('should handle no replies found for the user', async () => {
      const emptyResult = {
        userDetails: [],
        meta: { currentPage: 1, totalPages: 0, totalItems: 0, itemsPerPage: 10 },
      };
      mockForumService.findRepliesByUserId.mockResolvedValue(emptyResult);

      const result = await controller.findMyReplies(mockRequest, 1, 10);

      expect(forumService.findRepliesByUserId).toHaveBeenCalledWith(mockRequest.user.userID, 1, 10);
      expect(result).toEqual(emptyResult);
    });

    it('should handle different pagination parameters', async () => {
      mockForumService.findRepliesByUserId.mockResolvedValue(mockReplies);

      const result = await controller.findMyReplies(mockRequest, 2, 20);

      expect(forumService.findRepliesByUserId).toHaveBeenCalledWith(mockRequest.user.userID, 2, 20);
      expect(result).toEqual(mockReplies);
    });
  });

  describe('update', () => {
    const updateForumDto: UpdateForumDto = {
      forumId: 1,
      forumTitle: 'Updated Forum',
      forumText: 'Updated description.',
      courseId: 1,
      updatedBy: 1,
      comments: 'Updated comment',
    };

    it('should update a forum successfully', async () => {
      const result = { success: true, message: 'Forum successfully updated' };
      mockForumService.update.mockResolvedValue(result);

      const response = await controller.update(updateForumDto, mockRequest);

      expect(forumService.update).toHaveBeenCalledWith(updateForumDto, mockRequest.user.userID);
      expect(response).toEqual(result);
    });

    it('should handle forum not found', async () => {
      mockForumService.update.mockResolvedValue({ success: false, message: 'Forum not found' });

      const response = await controller.update(updateForumDto, mockRequest);

      expect(forumService.update).toHaveBeenCalledWith(updateForumDto, mockRequest.user.userID);
      expect(response).toEqual({ success: false, message: 'Forum not found' });
    });

    it('should handle unauthorized user', async () => {
      mockForumService.update.mockResolvedValue({
        success: false,
        message: 'You are not authorized to update this forum',
      });

      const response = await controller.update(updateForumDto, mockRequest);

      expect(forumService.update).toHaveBeenCalledWith(updateForumDto, mockRequest.user.userID);
      expect(response).toEqual({
        success: false,
        message: 'You are not authorized to update this forum',
      });
    });
  });

  describe('remove', () => {
    it('should delete a forum successfully as owner', async () => {
      const result = { success: true, message: 'Forum successfully deleted' };
      mockForumService.remove.mockResolvedValue(result);

      const response = await controller.remove(1, mockRequest);

      expect(forumService.remove).toHaveBeenCalledWith(1, mockRequest.user.userID, mockRequest.user.role);
      expect(response).toEqual(result);
    });

    it('should delete a forum successfully as admin', async () => {
      const adminRequest = { user: { userID: 1, role: 'Admin' } };
      const result = { success: true, message: 'Forum successfully deleted' };
      mockForumService.remove.mockResolvedValue(result);

      const response = await controller.remove(1, adminRequest);

      expect(forumService.remove).toHaveBeenCalledWith(1, adminRequest.user.userID, adminRequest.user.role);
      expect(response).toEqual(result);
    });

    it('should handle forum not found', async () => {
      mockForumService.remove.mockResolvedValue({ success: false, message: 'Forum not found' });

      const response = await controller.remove(1, mockRequest);

      expect(forumService.remove).toHaveBeenCalledWith(1, mockRequest.user.userID, mockRequest.user.role);
      expect(response).toEqual({ success: false, message: 'Forum not found' });
    });

    it('should handle unauthorized user', async () => {
      mockForumService.remove.mockResolvedValue({
        success: false,
        message: 'You are not authorized to delete this forum',
      });

      const response = await controller.remove(1, mockRequest);

      expect(forumService.remove).toHaveBeenCalledWith(1, mockRequest.user.userID, mockRequest.user.role);
      expect(response).toEqual({
        success: false,
        message: 'You are not authorized to delete this forum',
      });
    });

    it('should throw BadRequestException for missing forumId', async () => {
      await expect(controller.remove(undefined, mockRequest)).rejects.toThrow(BadRequestException);
      expect(forumService.remove).not.toHaveBeenCalled();
    });
  });

  describe('getAllCourseNames', () => {
    it('should retrieve all course names', async () => {
      const result = {
        success: true,
        courses: [{ courseId: 1, courseName: 'Test Course' }],
      };
      mockForumService.getAllCourseNames.mockResolvedValue(result);

      const response = await controller.getAllCourseNames(mockRequest);

      expect(forumService.getAllCourseNames).toHaveBeenCalled();
      expect(response).toEqual(result);
    });

    it('should handle no courses found', async () => {
      const result = { success: true, courses: [] };
      mockForumService.getAllCourseNames.mockResolvedValue(result);

      const response = await controller.getAllCourseNames(mockRequest);

      expect(forumService.getAllCourseNames).toHaveBeenCalled();
      expect(response).toEqual(result);
    });

    it('should handle service error', async () => {
      const result = { success: false, message: 'Failed to retrieve course names' };
      mockForumService.getAllCourseNames.mockResolvedValue(result);

      const response = await controller.getAllCourseNames(mockRequest);

      expect(forumService.getAllCourseNames).toHaveBeenCalled();
      expect(response).toEqual(result);
    });
  });
});