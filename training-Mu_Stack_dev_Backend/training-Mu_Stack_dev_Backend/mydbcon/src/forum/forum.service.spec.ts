import { Test, TestingModule } from '@nestjs/testing';
import { ForumService } from './forum.service';
import { Repository } from 'typeorm';
import { Forum } from './entity/forum.entity';
import { ForumReply } from '../forum-replies/entity/forum-replies.entity';
import { UserDetails } from '../user-details/entity/employee.entity';
import { ForumUtils } from './forum.utils';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CreateForumDto } from './dto/create-forum.dto';
import { UpdateForumDto } from './dto/update-forum.dto';
import { NotFoundException } from '@nestjs/common';

describe('ForumService', () => {
  let service: ForumService;
  let forumRepository: Repository<Forum>;
  let forumReplyRepository: Repository<ForumReply>;
  let employeeRepository: Repository<UserDetails>;
  let forumUtils: ForumUtils;

  const mockForumRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    remove: jest.fn(),
  };

  const mockForumReplyRepository = {
    find: jest.fn(),
  };

  const mockEmployeeRepository = {
    findOne: jest.fn(),
  };

  const mockForumUtils = {
    formatForumsByUser: jest.fn(),
    formatForumsByCourse: jest.fn(),
    formatForumsByUserWithCustomReplies: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ForumService,
        {
          provide: getRepositoryToken(Forum),
          useValue: mockForumRepository,
        },
        {
          provide: getRepositoryToken(ForumReply),
          useValue: mockForumReplyRepository,
        },
        {
          provide: getRepositoryToken(UserDetails),
          useValue: mockEmployeeRepository,
        },
        {
          provide: ForumUtils,
          useValue: mockForumUtils,
        },
      ],
    }).compile();

    service = module.get<ForumService>(ForumService);
    forumRepository = module.get<Repository<Forum>>(getRepositoryToken(Forum));
    forumReplyRepository = module.get<Repository<ForumReply>>(getRepositoryToken(ForumReply));
    employeeRepository = module.get<Repository<UserDetails>>(getRepositoryToken(UserDetails));
    forumUtils = module.get<ForumUtils>(ForumUtils);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createForum', () => {
    const createForumDto: CreateForumDto = {
      userId: 1,
      forumTitle: 'Test Forum',
      forumText: 'This is a test forum description with enough characters.',
      courseId: 1,
      courseName: 'Test Course',
      createdBy: 1,
      updatedBy: 1,
    };

    it('should create a forum successfully', async () => {
      const user = { pk_user_id: 1, username: 'testuser' };
      const newForum = {
        pk_forum_id: 1,
        fk_user_id: 1,
        forum_title: 'Test Forum',
        forum_text: 'This is a test forum description with enough characters.',
        fk_course_id: 1,
        created_by: 1,
        updated_by: 1,
      };

      mockEmployeeRepository.findOne.mockResolvedValue(user);
      mockForumRepository.create.mockReturnValue(newForum);
      mockForumRepository.save.mockResolvedValue(newForum);

      const result = await service.createForum(createForumDto);

      expect(mockEmployeeRepository.findOne).toHaveBeenCalledWith({ where: { pk_user_id: 1 } });
      expect(mockForumRepository.create).toHaveBeenCalledWith({
        fk_user_id: 1,
        forum_title: 'Test Forum',
        forum_text: 'This is a test forum description with enough characters.',
        fk_course_id: 1,
        created_by: 1,
        updated_by: 1,
      });
      expect(mockForumRepository.save).toHaveBeenCalledWith(newForum);
      expect(result).toEqual({ success: true, message: 'Forum successfully created', forumId: 1 });
    });

    it('should throw NotFoundException if user is not found', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(null);

      const result = await service.createForum(createForumDto);

      expect(mockEmployeeRepository.findOne).toHaveBeenCalledWith({ where: { pk_user_id: 1 } });
      expect(result).toEqual({ success: false, message: 'Failed to create forum' });
    });

    it('should handle errors during creation', async () => {
      mockEmployeeRepository.findOne.mockRejectedValue(new Error('Database error'));

      const result = await service.createForum(createForumDto);

      expect(result).toEqual({ success: false, message: 'Failed to create forum' });
    });
  });

  describe('findAll', () => {
    it('should retrieve all forums with pagination', async () => {
      const forums = [
        {
          pk_forum_id: 1,
          forum_title: 'Test Forum',
          userDetails: { username: 'testuser' },
          course: { course_title: 'Test Course' },
          forumReply: [],
        },
      ];
      const formattedResponse = [{ id: 1, title: 'Test Forum' }];

      mockForumRepository.count.mockResolvedValue(20);
      mockForumRepository.find.mockResolvedValue(forums);
      mockForumUtils.formatForumsByUser.mockReturnValue(formattedResponse);

      const result = await service.findAll(1, 2, 5);

      expect(mockForumRepository.count).toHaveBeenCalled();
      expect(mockForumRepository.find).toHaveBeenCalledWith({
        relations: ['userDetails', 'course', 'forumReply', 'forumReply.user', 'forumReply.upVote'],
        order: { updated_date: 'DESC' },
        skip: 5,
        take: 5,
      });
      expect(mockForumUtils.formatForumsByUser).toHaveBeenCalledWith(forums, 1);
      expect(result).toEqual({
        userDetails: formattedResponse,
        meta: {
          currentPage: 2,
          totalPages: 4,
          totalItems: 20,
          itemsPerPage: 5,
        },
      });
    });

    it('should handle errors', async () => {
      mockForumRepository.count.mockRejectedValue(new Error('Database error'));

      const result = await service.findAll(1, 1, 10);

      expect(result).toEqual({ success: false, message: 'Failed to retrieve forums' });
    });
  });

  describe('findByUserId', () => {
    it('should retrieve forums by user ID with pagination', async () => {
      const forums = [
        {
          pk_forum_id: 1,
          forum_title: 'Test Forum',
          userDetails: { username: 'testuser' },
          course: { course_title: 'Test Course' },
          forumReply: [],
        },
      ];
      const formattedResponse = [{ id: 1, title: 'Test Forum' }];

      mockForumRepository.count.mockResolvedValue(10);
      mockForumRepository.find.mockResolvedValue(forums);
      mockForumUtils.formatForumsByUser.mockReturnValue(formattedResponse);

      const result = await service.findByUserId(1, 1, 5);

      expect(mockForumRepository.count).toHaveBeenCalledWith({ where: { fk_user_id: 1 } });
      expect(mockForumRepository.find).toHaveBeenCalledWith({
        where: { fk_user_id: 1 },
        relations: ['userDetails', 'course', 'forumReply', 'forumReply.user', 'forumReply.upVote'],
        order: { updated_date: 'DESC' },
        skip: 0,
        take: 5,
      });
      expect(mockForumUtils.formatForumsByUser).toHaveBeenCalledWith(forums, 1);
      expect(result).toEqual({
        userDetails: formattedResponse,
        meta: {
          currentPage: 1,
          totalPages: 2,
          totalItems: 10,
          itemsPerPage: 5,
        },
      });
    });

    it('should return empty result if no forums found', async () => {
      mockForumRepository.count.mockResolvedValue(0);
      mockForumRepository.find.mockResolvedValue([]);

      const result = await service.findByUserId(1, 1, 10);

      expect(result).toEqual({
        userDetails: [],
        meta: {
          currentPage: 1,
          totalPages: 0,
          totalItems: 0,
          itemsPerPage: 10,
        },
      });
    });

    it('should handle errors', async () => {
      mockForumRepository.count.mockRejectedValue(new Error('Database error'));

      const result = await service.findByUserId(1, 1, 10);

      expect(result).toEqual({ success: false, message: 'Failed to retrieve forums' });
    });
  });

  describe('findRepliesByUserId', () => {
    it('should retrieve forums with user replies, ordered by reply date', async () => {
      const replies = [
        { pk_reply_id: 1, fk_forum_id: 1, fk_user_id: 1, forum: { pk_forum_id: 1 } },
        { pk_reply_id: 2, fk_forum_id: 1, fk_user_id: 1, forum: { pk_forum_id: 1 } },
        { pk_reply_id: 3, fk_forum_id: 2, fk_user_id: 1, forum: { pk_forum_id: 2 } },
      ];
      const forums = [
        { pk_forum_id: 1, forum_title: 'Forum 1', userDetails: {}, course: {} },
        { pk_forum_id: 2, forum_title: 'Forum 2', userDetails: {}, course: {} },
      ];
      const formattedResponse = [{ id: 1, title: 'Forum 1' }, { id: 2, title: 'Forum 2' }];

      mockForumReplyRepository.find.mockResolvedValue(replies);
      mockForumRepository.find.mockResolvedValue(forums);
      mockForumUtils.formatForumsByUserWithCustomReplies.mockReturnValue(formattedResponse);

      const result = await service.findRepliesByUserId(1, 1, 2);

      expect(mockForumReplyRepository.find).toHaveBeenCalledWith({
        where: { fk_user_id: 1 },
        relations: ['forum', 'forum.userDetails', 'forum.course', 'user', 'upVote'],
        order: { created_date: 'DESC' },
      });
      expect(mockForumRepository.find).toHaveBeenCalledWith({
        where: { pk_forum_id: expect.arrayContaining([1, 2]) },
        relations: ['userDetails', 'course'],
      });
      expect(mockForumUtils.formatForumsByUserWithCustomReplies).toHaveBeenCalledWith(forums, 1, replies);
      expect(result).toEqual({
        userDetails: formattedResponse,
        meta: {
          currentPage: 1,
          totalPages: 1,
          totalItems: 2,
          itemsPerPage: 2,
        },
      });
    });

    it('should return empty result if no replies found', async () => {
      mockForumReplyRepository.find.mockResolvedValue([]);

      const result = await service.findRepliesByUserId(1, 1, 10);

      expect(result).toEqual({
        UserDetails: [],
        meta: {
          currentPage: 1,
          totalPages: 0,
          totalItems: 0,
          itemsPerPage: 10,
        },
      });
    });

    it('should handle pagination correctly', async () => {
      const replies = [
        { pk_reply_id: 1, fk_forum_id: 1, fk_user_id: 1, forum: { pk_forum_id: 1 } },
        { pk_reply_id: 2, fk_forum_id: 2, fk_user_id: 1, forum: { pk_forum_id: 2 } },
        { pk_reply_id: 3, fk_forum_id: 3, fk_user_id: 1, forum: { pk_forum_id: 3 } },
      ];
      const forums = [
        { pk_forum_id: 2, forum_title: 'Forum 2', userDetails: {}, course: {} },
        { pk_forum_id: 3, forum_title: 'Forum 3', userDetails: {}, course: {} },
      ];
      const formattedResponse = [{ id: 2, title: 'Forum 2' }, { id: 3, title: 'Forum 3' }];

      mockForumReplyRepository.find.mockResolvedValue(replies);
      mockForumRepository.find.mockResolvedValue(forums);
      mockForumUtils.formatForumsByUserWithCustomReplies.mockReturnValue(formattedResponse);

      const result = await service.findRepliesByUserId(1, 2, 2);

      expect(mockForumRepository.find).toHaveBeenCalledWith({
        where: { pk_forum_id: expect.arrayContaining([2, 3]) },
        relations: ['userDetails', 'course'],
      });
      expect(result).toEqual({
        userDetails: formattedResponse,
        meta: {
          currentPage: 2,
          totalPages: 2,
          totalItems: 3,
          itemsPerPage: 2,
        },
      });
    });

    it('should handle errors', async () => {
      mockForumReplyRepository.find.mockRejectedValue(new Error('Database error'));

      const result = await service.findRepliesByUserId(1, 1, 10);

      expect(result).toEqual({ success: false, message: 'Failed to retrieve forum replies' });
    });
  });

  describe('update', () => {
    const updateForumDto: UpdateForumDto = {
      forumId: 1,
      forumTitle: 'Updated Title',
      forumText: 'Updated description with enough characters.',
      courseId: 2,
      updatedBy: 1,
      comments: 'Some comments',
    };

    it('should update a forum successfully', async () => {
      const forum = {
        pk_forum_id: 1,
        fk_user_id: 1,
        forum_title: 'Old Title',
        forum_text: 'Old description',
        fk_course_id: 1,
        updated_by: 1,
      };

      mockForumRepository.findOne.mockResolvedValue(forum);
      mockForumRepository.save.mockResolvedValue({ ...forum, ...updateForumDto });

      const result = await service.update(updateForumDto, 1);

      expect(mockForumRepository.findOne).toHaveBeenCalledWith({ where: { pk_forum_id: 1 } });
      expect(mockForumRepository.save).toHaveBeenCalledWith({
        pk_forum_id: 1,
        fk_user_id: 1,
        forum_title: 'Updated Title',
        forum_text: 'Updated description with enough characters.',
        fk_course_id: 2,
        updated_by: 1,
        comments: 'Some comments',
      });
      expect(result).toEqual({ success: true, message: 'Forum successfully updated' });
    });

    it('should return error if forum not found', async () => {
      mockForumRepository.findOne.mockResolvedValue(null);

      const result = await service.update(updateForumDto, 1);

      expect(result).toEqual({ success: false, message: 'Forum not found' });
    });

    it('should return error if user is not authorized', async () => {
      const forum = { pk_forum_id: 1, fk_user_id: 2 };

      mockForumRepository.findOne.mockResolvedValue(forum);

      const result = await service.update(updateForumDto, 1);

      expect(result).toEqual({ success: false, message: 'You are not authorized to update this forum' });
    });

    it('should handle errors', async () => {
      mockForumRepository.findOne.mockRejectedValue(new Error('Database error'));

      const result = await service.update(updateForumDto, 1);

      expect(result).toEqual({ success: false, message: 'Failed to update forum' });
    });
  });

  describe('remove', () => {
    it('should delete a forum successfully as owner', async () => {
      const forum = { pk_forum_id: 1, fk_user_id: 1 };

      mockForumRepository.findOne.mockResolvedValue(forum);
      mockForumRepository.remove.mockResolvedValue(undefined);

      const result = await service.remove(1, 1, 'User');

      expect(mockForumRepository.findOne).toHaveBeenCalledWith({ where: { pk_forum_id: 1 } });
      expect(mockForumRepository.remove).toHaveBeenCalledWith(forum);
      expect(result).toEqual({ success: true, message: 'Forum successfully deleted' });
    });

    it('should delete a forum successfully as admin', async () => {
      const forum = { pk_forum_id: 1, fk_user_id: 2 };

      mockForumRepository.findOne.mockResolvedValue(forum);
      mockForumRepository.remove.mockResolvedValue(undefined);

      const result = await service.remove(1, 1, 'Admin');

      expect(mockForumRepository.remove).toHaveBeenCalledWith(forum);
      expect(result).toEqual({ success: true, message: 'Forum successfully deleted' });
    });

    it('should return error if forum not found', async () => {
      mockForumRepository.findOne.mockResolvedValue(null);

      const result = await service.remove(1, 1, 'User');

      expect(result).toEqual({ success: false, message: 'Forum not found' });
    });

    it('should return error if user is not authorized', async () => {
      const forum = { pk_forum_id: 1, fk_user_id: 2 };

      mockForumRepository.findOne.mockResolvedValue(forum);

      const result = await service.remove(1, 1, 'User');

      expect(result).toEqual({ success: false, message: 'You are not authorized to delete this forum' });
    });

    it('should handle errors', async () => {
      mockForumRepository.findOne.mockRejectedValue(new Error('Database error'));

      const result = await service.remove(1, 1, 'User');

      expect(result).toEqual({ success: false, message: 'Failed to delete forum' });
    });
  });

  describe('getAllCourseNames', () => {
    it('should retrieve unique course names', async () => {
      const forums = [
        { fk_course_id: 1, course: { pk_course_id: 1, course_title: 'Course A' } },
        { fk_course_id: 2, course: { pk_course_id: 2, course_title: 'Course B' } },
        { fk_course_id: 1, course: { pk_course_id: 1, course_title: 'Course A' } },
      ];

      mockForumRepository.find.mockResolvedValue(forums);

      const result = await service.getAllCourseNames();

      expect(mockForumRepository.find).toHaveBeenCalledWith({
        relations: ['course'],
        select: ['fk_course_id'],
      });
      expect(result).toEqual({
        success: true,
        courses: [
          { courseId: 1, courseName: 'Course A' },
          { courseId: 2, courseName: 'Course B' },
        ],
      });
    });

    it('should handle empty results', async () => {
      mockForumRepository.find.mockResolvedValue([]);

      const result = await service.getAllCourseNames();

      expect(result).toEqual({ success: true, courses: [] });
    });

    it('should handle errors', async () => {
      mockForumRepository.find.mockRejectedValue(new Error('Database error'));

      const result = await service.getAllCourseNames();

      expect(result).toEqual({ success: false, message: 'Failed to retrieve course names' });
    });
  });

  describe('findByCourse', () => {
    it('should retrieve forums by course ID with pagination', async () => {
      const forums = [
        {
          pk_forum_id: 1,
          forum_title: 'Test Forum',
          userDetails: { username: 'testuser' },
          course: { course_title: 'Test Course' },
          forumReply: [],
        },
      ];
      const formattedResponse = [{ id: 1, title: 'Test Forum' }];

      mockForumRepository.count.mockResolvedValue(10);
      mockForumRepository.find.mockResolvedValue(forums);
      mockForumUtils.formatForumsByCourse.mockReturnValue(formattedResponse);

      const result = await service.findByCourse(1, 1, 1, 5);

      expect(mockForumRepository.count).toHaveBeenCalledWith({ where: { fk_course_id: 1 } });
      expect(mockForumRepository.find).toHaveBeenCalledWith({
        where: { fk_course_id: 1 },
        relations: ['userDetails', 'course', 'forumReply', 'forumReply.user', 'forumReply.upVote'],
        order: { updated_date: 'DESC' },
        skip: 0,
        take: 5,
      });
      expect(mockForumUtils.formatForumsByCourse).toHaveBeenCalledWith(forums, 1);
      expect(result).toEqual({
        courseDetails: formattedResponse,
        meta: {
          currentPage: 1,
          totalPages: 2,
          totalItems: 10,
          itemsPerPage: 5,
        },
      });
    });

    it('should return empty result if no forums found', async () => {
      mockForumRepository.count.mockResolvedValue(0);
      mockForumRepository.find.mockResolvedValue([]);

      const result = await service.findByCourse(1, 1, 1, 10);

      expect(result).toEqual({
        courseDetails: [],
        meta: {
          currentPage: 1,
          totalPages: 0,
          totalItems: 0,
          itemsPerPage: 10,
        },
        message: 'No forums found for the selected course',
      });
    });

    it('should handle errors', async () => {
      mockForumRepository.count.mockRejectedValue(new Error('Database error'));

      const result = await service.findByCourse(1, 1, 1, 10);

      expect(result).toEqual({ success: false, message: 'Failed to retrieve forums by course' });
    });
  });
});