import { Test, TestingModule } from '@nestjs/testing';
import { Repository } from 'typeorm';
import { ForumRepliesService } from './forum-replies.service';
import { ForumReply } from './entity/forum-replies.entity';
import { Forum } from '../forum/entity/forum.entity';
import { UserDetails } from '../user-details/entity/employee.entity';
import { Notification } from '../notification/entity/notification.entity';
import { UserNotificationMapping } from '../user-notification-mapping/entity/user-notification.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CreateForumReplyDto } from './dto/create-forum-replies.dto';
import { UpdateForumReplyDto } from './dto/update-forum-replies.dto';

describe('ForumRepliesService', () => {
  let service: ForumRepliesService;
  let forumRepliesRepository: Repository<ForumReply>;
  let forumRepository: Repository<Forum>;
  let userRepository: Repository<UserDetails>;
  let notificationRepository: Repository<Notification>;
  let userNotificationRepository: Repository<UserNotificationMapping>;

  const mockForumRepliesRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    count: jest.fn(),
    remove: jest.fn(),
  };

  const mockForumRepository = {
    findOne: jest.fn(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockNotificationRepository = {
    findOne: jest.fn(),
  };

  const mockUserNotificationRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ForumRepliesService,
        {
          provide: getRepositoryToken(ForumReply),
          useValue: mockForumRepliesRepository,
        },
        {
          provide: getRepositoryToken(Forum),
          useValue: mockForumRepository,
        },
        {
          provide: getRepositoryToken(UserDetails),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(Notification),
          useValue: mockNotificationRepository,
        },
        {
          provide: getRepositoryToken(UserNotificationMapping),
          useValue: mockUserNotificationRepository,
        },
      ],
    }).compile();

    service = module.get<ForumRepliesService>(ForumRepliesService);
    forumRepliesRepository = module.get<Repository<ForumReply>>(getRepositoryToken(ForumReply));
    forumRepository = module.get<Repository<Forum>>(getRepositoryToken(Forum));
    userRepository = module.get<Repository<UserDetails>>(getRepositoryToken(UserDetails));
    notificationRepository = module.get<Repository<Notification>>(getRepositoryToken(Notification));
    userNotificationRepository = module.get<Repository<UserNotificationMapping>>(
      getRepositoryToken(UserNotificationMapping),
    );

    // Reset mocks between tests
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getReplyById', () => {
    it('should return a formatted reply when found', async () => {
      const mockReply = {
        pk_forum_reply_id: 1,
        user: { pk_user_id: 1 },
        forum: { pk_forum_id: 1 },
        reply_text: 'Test reply',
        created_date: new Date(),
        updated_date: new Date(),
      };
      mockForumRepliesRepository.findOne.mockResolvedValue(mockReply);

      const result = await service.getReplyById(1);

      expect(result).toEqual({
        id: 1,
        userId: 1,
        forumId: 1,
        replyText: 'Test reply',
        createdDate: mockReply.created_date,
        updatedDate: mockReply.updated_date,
      });
      expect(mockForumRepliesRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_reply_id: 1 },
        relations: ['user'],
      });
    });

    it('should return null if reply is not found', async () => {
      mockForumRepliesRepository.findOne.mockResolvedValue(null);

      const result = await service.getReplyById(1);

      expect(result).toBeNull();
      expect(mockForumRepliesRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_reply_id: 1 },
        relations: ['user'],
      });
    });

    it('should handle errors and return null', async () => {
      mockForumRepliesRepository.findOne.mockRejectedValue(new Error('Database error'));

      const result = await service.getReplyById(1);

      expect(result).toBeNull();
      expect(mockForumRepliesRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_reply_id: 1 },
        relations: ['user'],
      });
    });
  });

  describe('createForumReply', () => {
    const createDto: CreateForumReplyDto = {
      forumId: 1,
      userId: 1,
      replyText: 'Test reply',
      createdBy: 1,
      updatedBy: 1,
      comments: 'Test comment',
    };

    const mockForum = {
      pk_forum_id: 1,
      forum_title: 'Test Forum',
      userDetails: { pk_user_id: 2, employee_name: 'Forum Owner' },
    };

    const mockUser = {
      pk_user_id: 1,
      employee_name: 'Replier',
    };

    const mockNotification = {
      pk_notification_type_id: 15,
      notification_text: 'Reply by $(replierName) to $(userName) on $(forumTitle)',
    };

    it('should create a reply successfully with notification', async () => {
      mockForumRepository.findOne.mockResolvedValue(mockForum);
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockForumRepliesRepository.create.mockReturnValue({ ...createDto, forum: mockForum, user: mockUser });
      mockForumRepliesRepository.save.mockResolvedValue({ pk_forum_reply_id: 1 });
      mockNotificationRepository.findOne.mockResolvedValue(mockNotification);
      mockUserNotificationRepository.create.mockReturnValue({
        fk_user_id: mockForum.userDetails.pk_user_id,
        fk_notification_type_id: mockNotification.pk_notification_type_id,
        notification_variables: {
          userName: mockForum.userDetails.employee_name,
          replierName: mockUser.employee_name,
          forumTitle: mockForum.forum_title,
        },
        notification_text: `Reply by ${mockUser.employee_name} to ${mockForum.userDetails.employee_name} on ${mockForum.forum_title}`,
        redirected_to: `/forum/${mockForum.pk_forum_id}`,
      });
      mockUserNotificationRepository.save.mockResolvedValue({});

      const result = await service.createForumReply(createDto);

      expect(result).toEqual({
        message: 'replied to query successfully',
        forumReplyId: 1,
      });
      expect(mockForumRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_id: createDto.forumId },
        relations: ['userDetails'],
      });
      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { pk_user_id: createDto.userId },
      });
      expect(mockForumRepliesRepository.create).toHaveBeenCalledWith({
        reply_text: createDto.replyText,
        created_by: createDto.createdBy,
        forum: mockForum,
        user: mockUser,
        updated_by: createDto.updatedBy,
        comments: createDto.comments,
      });
      expect(mockForumRepliesRepository.save).toHaveBeenCalled();
      expect(mockNotificationRepository.findOne).toHaveBeenCalledWith({ where: { pk_notification_type_id: 15 } });
      expect(mockUserNotificationRepository.create).toHaveBeenCalled();
      expect(mockUserNotificationRepository.save).toHaveBeenCalled();
    });

    it('should create a reply successfully without notification', async () => {
      mockForumRepository.findOne.mockResolvedValue(mockForum);
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockForumRepliesRepository.create.mockReturnValue({ ...createDto, forum: mockForum, user: mockUser });
      mockForumRepliesRepository.save.mockResolvedValue({ pk_forum_reply_id: 1 });
      mockNotificationRepository.findOne.mockResolvedValue(null);

      const result = await service.createForumReply(createDto);

      expect(result).toEqual({
        message: 'replied to query successfully',
      });
      expect(mockNotificationRepository.findOne).toHaveBeenCalledWith({ where: { pk_notification_type_id: 15 } });
      expect(mockUserNotificationRepository.create).not.toHaveBeenCalled();
      expect(mockUserNotificationRepository.save).not.toHaveBeenCalled();
    });

    it('should return error if forum is not found', async () => {
      mockForumRepository.findOne.mockResolvedValue(null);

      const result = await service.createForumReply(createDto);

      expect(result).toEqual({
        message: `Forum with ID ${createDto.forumId} not found`,
      });
      expect(mockForumRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_id: createDto.forumId },
        relations: ['userDetails'],
      });
      expect(mockUserRepository.findOne).not.toHaveBeenCalled();
      expect(mockForumRepliesRepository.create).not.toHaveBeenCalled();
    });

    it('should return error if user is not found', async () => {
      mockForumRepository.findOne.mockResolvedValue(mockForum);
      mockUserRepository.findOne.mockResolvedValue(null);

      const result = await service.createForumReply(createDto);

      expect(result).toEqual({
        message: `User with ID ${createDto.userId} not found`,
      });
      expect(mockForumRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_id: createDto.forumId },
        relations: ['userDetails'],
      });
      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { pk_user_id: createDto.userId },
      });
      expect(mockForumRepliesRepository.create).not.toHaveBeenCalled();
    });

    it('should handle errors and return failure message', async () => {
      mockForumRepository.findOne.mockRejectedValue(new Error('Database error'));

      const result = await service.createForumReply(createDto);

      expect(result).toEqual({
        message: 'Failed to create forum reply',
      });
      expect(mockForumRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_id: createDto.forumId },
        relations: ['userDetails'],
      });
    });
  });

  describe('getRepliesByForumId', () => {
    it('should return formatted replies for a forum with isLikedByUser true', async () => {
      const mockReplies = [
        {
          pk_forum_reply_id: 1,
          reply_text: 'Test reply',
          user: { pk_user_id: 1, employee_name: 'User' },
          upVote: [{ fk_user_id: 1 }],
          updated_date: new Date(),
        },
      ];
      mockForumRepliesRepository.find.mockResolvedValue(mockReplies);

      const result = await service.getRepliesByForumId(1, 1);

      expect(result).toEqual([
        {
          replyDetails: {
            replyID: 1,
            replyText: 'Test reply',
            isLikedByUser: true,
          },
          userDetails: {
            userID: 1,
            userName: 'User',
          },
          updatedDate: mockReplies[0].updated_date,
        },
      ]);
      expect(mockForumRepliesRepository.find).toHaveBeenCalledWith({
        where: { forum: { pk_forum_id: 1 } },
        relations: ['user', 'upVote'],
      });
    });

    it('should return formatted replies with isLikedByUser false', async () => {
      const mockReplies = [
        {
          pk_forum_reply_id: 1,
          reply_text: 'Test reply',
          user: { pk_user_id: 1, employee_name: 'User' },
          upVote: [{ fk_user_id: 2 }], // Different user
          updated_date: new Date(),
        },
      ];
      mockForumRepliesRepository.find.mockResolvedValue(mockReplies);

      const result = await service.getRepliesByForumId(1, 1);

      expect(result).toEqual([
        {
          replyDetails: {
            replyID: 1,
            replyText: 'Test reply',
            isLikedByUser: false,
          },
          userDetails: {
            userID: 1,
            userName: 'User',
          },
          updatedDate: mockReplies[0].updated_date,
        },
      ]);
      expect(mockForumRepliesRepository.find).toHaveBeenCalledWith({
        where: { forum: { pk_forum_id: 1 } },
        relations: ['user', 'upVote'],
      });
    });

    it('should return empty array if no replies found', async () => {
      mockForumRepliesRepository.find.mockResolvedValue([]);

      const result = await service.getRepliesByForumId(1, 1);

      expect(result).toEqual([]);
      expect(mockForumRepliesRepository.find).toHaveBeenCalledWith({
        where: { forum: { pk_forum_id: 1 } },
        relations: ['user', 'upVote'],
      });
    });

    it('should handle errors and return failure message', async () => {
      mockForumRepliesRepository.find.mockRejectedValue(new Error('Database error'));

      const result = await service.getRepliesByForumId(1, 1);

      expect(result).toEqual({
        message: 'Failed to retrieve forum replies',
      });
      expect(mockForumRepliesRepository.find).toHaveBeenCalledWith({
        where: { forum: { pk_forum_id: 1 } },
        relations: ['user', 'upVote'],
      });
    });
  });

  describe('getRepliesByUserId', () => {
    it('should return paginated replies for a user', async () => {
      const mockReplies = [
        {
          pk_forum_reply_id: 1,
          reply_text: 'Test reply',
          created_date: new Date(),
          upvote_count: 5,
          user: { pk_user_id: 1, employee_name: 'User' },
          upVote: [{ fk_user_id: 1 }],
          forum: {
            pk_forum_id: 1,
            fk_course_id: 1,
            created_date: new Date(),
            forum_title: 'Test Forum',
            forum_text: 'Test text',
            course: { course_title: 'Test Course' },
            userDetails: { pk_user_id: 2, employee_name: 'Forum Owner' },
          },
        },
      ];
      mockForumRepliesRepository.count.mockResolvedValue(1);
      mockForumRepliesRepository.find.mockResolvedValue(mockReplies);

      const result = await service.getRepliesByUserId(1, 1, 10);

      expect(result).toEqual({
        forums: [
          {
            forumID: 1,
            courseID: 1,
            createdDate: mockReplies[0].forum.created_date,
            courseName: 'Test Course',
            forumTitle: 'Test Forum',
            forumText: 'Test text',
            userID: 2,
            userName: 'Forum Owner',
            replies: [
              {
                replyID: 1,
                replyText: 'Test reply',
                userID: 1,
                userName: 'User',
                replyDate: mockReplies[0].created_date,
                isLikedByUser: true,
                counter: 5,
              },
            ],
          },
        ],
        meta: {
          totalItems: 1,
          totalPages: 1,
          currentPage: 1,
          itemsPerPage: 10,
        },
      });
      expect(mockForumRepliesRepository.count).toHaveBeenCalledWith({
        where: { user: { pk_user_id: 1 } },
      });
      expect(mockForumRepliesRepository.find).toHaveBeenCalledWith({
        where: { user: { pk_user_id: 1 } },
        relations: ['forum', 'forum.userDetails', 'forum.course', 'user', 'upVote'],
        order: { created_date: 'DESC' },
        skip: 0,
        take: 10,
      });
    });

    it('should adjust to last page if page is out of range', async () => {
      mockForumRepliesRepository.count.mockResolvedValue(25);
      const mockReplies = [
        {
          pk_forum_reply_id: 1,
          reply_text: 'Test reply',
          created_date: new Date(),
          upvote_count: 5,
          user: { pk_user_id: 1, employee_name: 'User' },
          upVote: [],
          forum: {
            pk_forum_id: 1,
            fk_course_id: 1,
            created_date: new Date(),
            forum_title: 'Test Forum',
            forum_text: 'Test text',
            course: { course_title: 'Test Course' },
            userDetails: { pk_user_id: 2, employee_name: 'Forum Owner' },
          },
        },
      ];
      mockForumRepliesRepository.find.mockResolvedValueOnce([]).mockResolvedValueOnce(mockReplies);

      const result = await service.getRepliesByUserId(1, 3, 10);

      expect(result).toEqual({
        forums: [
          {
            forumID: 1,
            courseID: 1,
            createdDate: mockReplies[0].forum.created_date,
            courseName: 'Test Course',
            forumTitle: 'Test Forum',
            forumText: 'Test text',
            userID: 2,
            userName: 'Forum Owner',
            replies: [
              {
                replyID: 1,
                replyText: 'Test reply',
                userID: 1,
                userName: 'User',
                replyDate: mockReplies[0].created_date,
                isLikedByUser: false,
                counter: 5,
              },
            ],
          },
        ],
        meta: {
          totalItems: 25,
          totalPages: 3,
          currentPage: 3,
          itemsPerPage: 10,
        },
      });
      expect(mockForumRepliesRepository.find).toHaveBeenCalledWith({
        where: { user: { pk_user_id: 1 } },
        relations: ['forum', 'forum.userDetails', 'forum.course', 'user', 'upVote'],
        order: { created_date: 'DESC' },
        skip: 20, // Adjusted to last page (page 3)
        take: 10,
      });
    });

    it('should handle invalid pagination parameters', async () => {
      mockForumRepliesRepository.count.mockResolvedValue(0);
      mockForumRepliesRepository.find.mockResolvedValue([]);

      const result = await service.getRepliesByUserId(1, 0, -5);

      expect(result).toEqual({
        forums: [],
        meta: {
          totalItems: 0,
          totalPages: 0,
          currentPage: 1,
          itemsPerPage: 10,
        },
      });
      expect(mockForumRepliesRepository.find).toHaveBeenCalledWith({
        where: { user: { pk_user_id: 1 } },
        relations: ['forum', 'forum.userDetails', 'forum.course', 'user', 'upVote'],
        order: { created_date: 'DESC' },
        skip: 0,
        take: 10,
      });
    });

    it('should handle errors and return failure message', async () => {
      mockForumRepliesRepository.count.mockRejectedValue(new Error('Database error'));

      const result = await service.getRepliesByUserId(1, 1, 10);

      expect(result).toEqual({
        message: 'Failed to retrieve user replies',
        error: 'Database error',
      });
      expect(mockForumRepliesRepository.count).toHaveBeenCalledWith({
        where: { user: { pk_user_id: 1 } },
      });
    });
  });

  describe('updateForumReply', () => {
    const updateDto: UpdateForumReplyDto = {
      forumReplyId: 1,
      forumId: 2,
      replyText: 'Updated reply',
      updatedBy: 1,
      comments: 'Updated comment',
    };

    const mockReply = {
      pk_forum_reply_id: 1,
      reply_text: 'Old reply',
      user: { pk_user_id: 1, employee_name: 'User' },
      updated_date: new Date(),
    };

    const mockForum = {
      pk_forum_id: 2,
    };

    it('should update a reply successfully with all fields', async () => {
      mockForumRepliesRepository.findOne.mockResolvedValue(mockReply);
      mockForumRepository.findOne.mockResolvedValue(mockForum);
      mockForumRepliesRepository.save.mockResolvedValue({
        ...mockReply,
        reply_text: updateDto.replyText,
        comments: updateDto.comments,
        updated_by: updateDto.updatedBy,
      });

      const result = await service.updateForumReply(updateDto);

      expect(result).toEqual({
        message: 'Reply updated successfully',
        updatedReply: {
          replyDetails: {
            replyID: 1,
            replyText: updateDto.replyText,
          },
          userDetails: {
            userID: 1,
            userName: 'User',
          },
          updatedDate: mockReply.updated_date,
        },
      });
      expect(mockForumRepliesRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_reply_id: updateDto.forumReplyId },
        relations: ['user'],
      });
      expect(mockForumRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_id: updateDto.forumId },
      });
      expect(mockForumRepliesRepository.save).toHaveBeenCalledWith({
        ...mockReply,
        forum: mockForum,
        reply_text: updateDto.replyText,
        updated_by: updateDto.updatedBy,
        comments: updateDto.comments,
      });
    });

    it('should update a reply with comments null', async () => {
      const nullCommentsDto: UpdateForumReplyDto = {
        forumReplyId: 1,
        replyText: 'Updated reply',
        updatedBy: 1,
        comments: null,
      };
      mockForumRepliesRepository.findOne.mockResolvedValue(mockReply);
      mockForumRepliesRepository.save.mockResolvedValue({
        ...mockReply,
        reply_text: nullCommentsDto.replyText,
        comments: nullCommentsDto.comments,
        updated_by: nullCommentsDto.updatedBy,
      });

      const result = await service.updateForumReply(nullCommentsDto);

      expect(result).toEqual({
        message: 'Reply updated successfully',
        updatedReply: {
          replyDetails: {
            replyID: 1,
            replyText: nullCommentsDto.replyText,
          },
          userDetails: {
            userID: 1,
            userName: 'User',
          },
          updatedDate: mockReply.updated_date,
        },
      });
      expect(mockForumRepository.findOne).not.toHaveBeenCalled();
      expect(mockForumRepliesRepository.save).toHaveBeenCalledWith({
        ...mockReply,
        reply_text: nullCommentsDto.replyText,
        updated_by: nullCommentsDto.updatedBy,
        comments: nullCommentsDto.comments,
      });
    });

    it('should update a reply with comments undefined', async () => {
      const undefinedCommentsDto: UpdateForumReplyDto = {
        forumReplyId: 1,
        replyText: 'Updated reply',
        updatedBy: 1,
        comments: undefined,
      };
      mockForumRepliesRepository.findOne.mockResolvedValue(mockReply);
      mockForumRepliesRepository.save.mockResolvedValue({
        ...mockReply,
        reply_text: undefinedCommentsDto.replyText,
        updated_by: undefinedCommentsDto.updatedBy,
      });

      const result = await service.updateForumReply(undefinedCommentsDto);

      expect(result).toEqual({
        message: 'Reply updated successfully',
        updatedReply: {
          replyDetails: {
            replyID: 1,
            replyText: undefinedCommentsDto.replyText,
          },
          userDetails: {
            userID: 1,
            userName: 'User',
          },
          updatedDate: mockReply.updated_date,
        },
      });
      expect(mockForumRepository.findOne).not.toHaveBeenCalled();
      expect(mockForumRepliesRepository.save).toHaveBeenCalledWith({
        ...mockReply,
        reply_text: undefinedCommentsDto.replyText,
        updated_by: undefinedCommentsDto.updatedBy,
        comments: undefined,
      });
    });

    it('should update only updatedBy field', async () => {
      const partialDto: UpdateForumReplyDto = {
        forumReplyId: 1,
        updatedBy: 1,
      };
      mockForumRepliesRepository.findOne.mockResolvedValue(mockReply);
      mockForumRepliesRepository.save.mockResolvedValue({
        ...mockReply,
        updated_by: partialDto.updatedBy,
      });

      const result = await service.updateForumReply(partialDto);

      expect(result).toEqual({
        message: 'Reply updated successfully',
        updatedReply: {
          replyDetails: {
            replyID: 1,
            replyText: mockReply.reply_text,
          },
          userDetails: {
            userID: 1,
            userName: 'User',
          },
          updatedDate: mockReply.updated_date,
        },
      });
      expect(mockForumRepository.findOne).not.toHaveBeenCalled();
      expect(mockForumRepliesRepository.save).toHaveBeenCalledWith({
        ...mockReply,
        updated_by: partialDto.updatedBy,
      });
    });

    it('should return error if reply is not found', async () => {
      mockForumRepliesRepository.findOne.mockResolvedValue(null);

      const result = await service.updateForumReply(updateDto);

      expect(result).toEqual({
        message: `Forum Reply ID ${updateDto.forumReplyId} not found`,
      });
      expect(mockForumRepliesRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_reply_id: updateDto.forumReplyId },
        relations: ['user'],
      });
      expect(mockForumRepository.findOne).not.toHaveBeenCalled();
    });

    it('should return error if forum is not found', async () => {
      mockForumRepliesRepository.findOne.mockResolvedValue(mockReply);
      mockForumRepository.findOne.mockResolvedValue(null);

      const result = await service.updateForumReply(updateDto);

      expect(result).toEqual({
        message: `Forum ID ${updateDto.forumId} not found`,
      });
      expect(mockForumRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_id: updateDto.forumId },
      });
    });

    it('should handle errors and return failure message', async () => {
      mockForumRepliesRepository.findOne.mockRejectedValue(new Error('Database error'));

      const result = await service.updateForumReply(updateDto);

      expect(result).toEqual({
        message: 'Failed to update forum reply',
      });
      expect(mockForumRepliesRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_reply_id: updateDto.forumReplyId },
        relations: ['user'],
      });
    });
  });

  describe('deleteForumReply', () => {
    it('should delete a reply successfully', async () => {
      const mockReply = { pk_forum_reply_id: 1 };
      mockForumRepliesRepository.findOne.mockResolvedValue(mockReply);
      mockForumRepliesRepository.remove.mockResolvedValue({});

      const result = await service.deleteForumReply(1);

      expect(result).toEqual({
        message: 'Reply deleted successfully',
        deletedReplyId: 1,
      });
      expect(mockForumRepliesRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_reply_id: 1 },
      });
      expect(mockForumRepliesRepository.remove).toHaveBeenCalledWith(mockReply);
    });

    it('should return error if reply is not found', async () => {
      mockForumRepliesRepository.findOne.mockResolvedValue(null);

      const result = await service.deleteForumReply(1);

      expect(result).toEqual({
        message: 'Forum Reply ID 1 not found',
      });
      expect(mockForumRepliesRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_reply_id: 1 },
      });
      expect(mockForumRepliesRepository.remove).not.toHaveBeenCalled();
    });

    it('should handle errors and return failure message', async () => {
      mockForumRepliesRepository.findOne.mockRejectedValue(new Error('Database error'));

      const result = await service.deleteForumReply(1);

      expect(result).toEqual({
        message: 'Failed to delete forum reply',
      });
      expect(mockForumRepliesRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_reply_id: 1 },
      });
    });
  });

  describe('getAllForumReplies', () => {
    it('should return all formatted replies with isLikedByUser true', async () => {
      const mockReplies = [
        {
          pk_forum_reply_id: 1,
          reply_text: 'Test reply',
          upvote_count: 5,
          user: { pk_user_id: 1, employee_name: 'User' },
          upVote: [{ fk_user_id: 1 }],
          updated_date: new Date(),
          forum: {
            pk_forum_id: 1,
            forum_title: 'Test Forum',
            created_date: new Date(),
          },
        },
      ];
      mockForumRepliesRepository.find.mockResolvedValue(mockReplies);

      const result = await service.getAllForumReplies(1);

      expect(result).toEqual([
        {
          replyDetails: {
            replyID: 1,
            replyText: 'Test reply',
            isLikedByUser: true,
            likeCount: 5,
          },
          userDetails: {
            userID: 1,
            userName: 'User',
          },
          updatedDate: mockReplies[0].updated_date,
          forumID: 1,
          forumTitle: 'Test Forum',
          createdDate: mockReplies[0].forum.created_date,
        },
      ]);
      expect(mockForumRepliesRepository.find).toHaveBeenCalledWith({
        relations: ['forum', 'user', 'upVote'],
      });
    });

    it('should return all formatted replies with isLikedByUser false', async () => {
      const mockReplies = [
        {
          pk_forum_reply_id: 1,
          reply_text: 'Test reply',
          upvote_count: 5,
          user: { pk_user_id: 1, employee_name: 'User' },
          upVote: [{ fk_user_id: 2 }], // Different user
          updated_date: new Date(),
          forum: {
            pk_forum_id: 1,
            forum_title: 'Test Forum',
            created_date: new Date(),
          },
        },
      ];
      mockForumRepliesRepository.find.mockResolvedValue(mockReplies);

      const result = await service.getAllForumReplies(1);

      expect(result).toEqual([
        {
          replyDetails: {
            replyID: 1,
            replyText: 'Test reply',
            isLikedByUser: false,
            likeCount: 5,
          },
          userDetails: {
            userID: 1,
            userName: 'User',
          },
          updatedDate: mockReplies[0].updated_date,
          forumID: 1,
          forumTitle: 'Test Forum',
          createdDate: mockReplies[0].forum.created_date,
        },
      ]);
      expect(mockForumRepliesRepository.find).toHaveBeenCalledWith({
        relations: ['forum', 'user', 'upVote'],
      });
    });

    it('should return empty array if no replies found', async () => {
      mockForumRepliesRepository.find.mockResolvedValue([]);

      const result = await service.getAllForumReplies(1);

      expect(result).toEqual([]);
      expect(mockForumRepliesRepository.find).toHaveBeenCalledWith({
        relations: ['forum', 'user', 'upVote'],
      });
    });

    it('should handle errors and return failure message', async () => {
      mockForumRepliesRepository.find.mockRejectedValue(new Error('Database error'));

      const result = await service.getAllForumReplies(1);

      expect(result).toEqual({
        message: 'Failed to retrieve forum replies',
      });
      expect(mockForumRepliesRepository.find).toHaveBeenCalledWith({
        relations: ['forum', 'user', 'upVote'],
      });
    });
  });
});