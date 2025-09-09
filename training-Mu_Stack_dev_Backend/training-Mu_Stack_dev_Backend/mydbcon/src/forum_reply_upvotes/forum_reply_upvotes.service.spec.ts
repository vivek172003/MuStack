import { Test, TestingModule } from '@nestjs/testing';
import { ForumReplyUpvotesService } from './forum_reply_upvotes.service';
import { Repository, DataSource } from 'typeorm';
import { ForumReply } from '../forum-replies/entity/forum-replies.entity';
import { ForumReplyUpvote } from './entity/forum_reply_upvotes.entity';
import { CreateForumReplyUpvoteDto } from './dto/create-forum_reply_upvotes.dto';
import { UpdateForumReplyUpvoteDto } from './dto/update-forum_reply_upvotes.dto';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, InternalServerErrorException, BadRequestException } from '@nestjs/common';

describe('ForumReplyUpvotesService', () => {
  let service: ForumReplyUpvotesService;
  let forumReplyRepository: Repository<ForumReply>;
  let forumReplyUpvoteRepository: Repository<ForumReplyUpvote>;
  let dataSource: DataSource;

  const mockForumReplyRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockForumReplyUpvoteRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };

  const mockDataSource = {
    createQueryRunner: jest.fn(),
  };

  const mockQueryRunner = {
    connect: jest.fn().mockResolvedValue(undefined),
    startTransaction: jest.fn().mockResolvedValue(undefined),
    commitTransaction: jest.fn().mockResolvedValue(undefined),
    rollbackTransaction: jest.fn().mockResolvedValue(undefined),
    release: jest.fn().mockResolvedValue(undefined),
    manager: {
      save: jest.fn(),
      remove: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockDataSource.createQueryRunner.mockReturnValue(mockQueryRunner);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ForumReplyUpvotesService,
        {
          provide: getRepositoryToken(ForumReply),
          useValue: mockForumReplyRepository,
        },
        {
          provide: getRepositoryToken(ForumReplyUpvote),
          useValue: mockForumReplyUpvoteRepository,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
      ],
    }).compile();

    service = module.get<ForumReplyUpvotesService>(ForumReplyUpvotesService);
    forumReplyRepository = module.get<Repository<ForumReply>>(getRepositoryToken(ForumReply));
    forumReplyUpvoteRepository = module.get<Repository<ForumReplyUpvote>>(getRepositoryToken(ForumReplyUpvote));
    dataSource = module.get<DataSource>(DataSource);
  });

  describe('create', () => {
    const createDto: CreateForumReplyUpvoteDto = { forumReplyID: 1 };
    const userID = 1;
    const mockReply = { pk_forum_reply_id: 1, upvote_count: 0 };
    const mockUpvote = { fk_user_id: userID, fk_forum_reply_id: 1, created_date: new Date() };

    it('should successfully create an upvote', async () => {
      mockForumReplyUpvoteRepository.find.mockResolvedValue([]);
      mockForumReplyRepository.findOne.mockResolvedValue(mockReply);
      mockForumReplyRepository.save.mockResolvedValue({ ...mockReply, upvote_count: 1 });
      mockForumReplyUpvoteRepository.create.mockReturnValue(mockUpvote);
      mockForumReplyUpvoteRepository.save.mockResolvedValue(mockUpvote);

      const result = await service.create(createDto, userID);

      expect(mockForumReplyUpvoteRepository.find).toHaveBeenCalledWith({
        where: { fk_user_id: userID, fk_forum_reply_id: createDto.forumReplyID },
      });
      expect(mockForumReplyRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_reply_id: createDto.forumReplyID },
      });
      expect(mockForumReplyRepository.save).toHaveBeenCalledWith({ ...mockReply, upvote_count: 1 });
      expect(mockForumReplyUpvoteRepository.create).toHaveBeenCalledWith({
        fk_user_id: userID,
        fk_forum_reply_id: createDto.forumReplyID,
        created_date: expect.any(Date),
      });
      expect(mockForumReplyUpvoteRepository.save).toHaveBeenCalledWith(mockUpvote);
      expect(result).toEqual({ message: 'Successfully liked' });
    });

    it('should return message if user already upvoted', async () => {
      mockForumReplyUpvoteRepository.find.mockResolvedValue([mockUpvote]);

      const result = await service.create(createDto, userID);

      expect(mockForumReplyUpvoteRepository.find).toHaveBeenCalledWith({
        where: { fk_user_id: userID, fk_forum_reply_id: createDto.forumReplyID },
      });
      expect(mockForumReplyRepository.findOne).not.toHaveBeenCalled();
      expect(result).toEqual({ message: 'You already liked this reply' });
    });

    it('should throw NotFoundException if reply not found', async () => {
      mockForumReplyUpvoteRepository.find.mockResolvedValue([]);
      mockForumReplyRepository.findOne.mockResolvedValue(null);

      await expect(service.create(createDto, userID)).rejects.toThrow(NotFoundException);
      expect(mockForumReplyRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_reply_id: createDto.forumReplyID },
      });
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      mockForumReplyUpvoteRepository.find.mockRejectedValue(new Error('Unexpected error'));

      await expect(service.create(createDto, userID)).rejects.toThrow(InternalServerErrorException);
    });

    it('should throw BadRequestException for invalid forumReplyID', async () => {
      const invalidDto: CreateForumReplyUpvoteDto = { forumReplyID: 0 };

      await expect(service.create(invalidDto, userID)).rejects.toThrow(BadRequestException);
      expect(mockForumReplyUpvoteRepository.find).not.toHaveBeenCalled();
    });

    it('should handle repository save failure', async () => {
      mockForumReplyUpvoteRepository.find.mockResolvedValue([]);
      mockForumReplyRepository.findOne.mockResolvedValue(mockReply);
      mockForumReplyRepository.save.mockRejectedValue(new Error('Save failed'));

      await expect(service.create(createDto, userID)).rejects.toThrow(InternalServerErrorException);
    });

    it('should throw BadRequestException for null DTO', async () => {
      const invalidDto = null as any;

      await expect(service.create(invalidDto, userID)).rejects.toThrow(BadRequestException);
    });

    it('should handle concurrent upvote attempts', async () => {
      mockForumReplyUpvoteRepository.find
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([mockUpvote]);
      mockForumReplyRepository.findOne.mockResolvedValue(mockReply);
      mockForumReplyRepository.save.mockResolvedValue({ ...mockReply, upvote_count: 1 });
      mockForumReplyUpvoteRepository.create.mockReturnValue(mockUpvote);
      mockForumReplyUpvoteRepository.save.mockResolvedValue(mockUpvote);

      const promise1 = service.create(createDto, userID);
      const promise2 = service.create(createDto, userID);

      const [result1, result2] = await Promise.all([promise1, promise2]);

      expect(result1).toEqual({ message: 'Successfully liked' });
      expect(result2).toEqual({ message: 'You already liked this reply' });
    });
  });

  describe('remove', () => {
    const updateDto: UpdateForumReplyUpvoteDto = { forumReplyID: 1 };
    const userID = 1;
    const mockUpvote = { fk_user_id: userID, fk_forum_reply_id: 1 };
    const mockReply = { pk_forum_reply_id: 1, upvote_count: 1 };

    it('should successfully remove an upvote', async () => {
      mockForumReplyUpvoteRepository.findOne.mockResolvedValue(mockUpvote);
      mockForumReplyRepository.findOne.mockResolvedValue(mockReply);
      mockQueryRunner.manager.save.mockResolvedValue({ ...mockReply, upvote_count: 0 });
      mockQueryRunner.manager.remove.mockResolvedValue(mockUpvote);

      const result = await service.remove(updateDto, userID);

      expect(mockForumReplyUpvoteRepository.findOne).toHaveBeenCalledWith({
        where: { fk_forum_reply_id: updateDto.forumReplyID, fk_user_id: userID },
      });
      expect(mockForumReplyRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_reply_id: updateDto.forumReplyID },
      });
      expect(mockQueryRunner.connect).toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.manager.save).toHaveBeenCalledWith(ForumReply, { ...mockReply, upvote_count: 0 });
      expect(mockQueryRunner.manager.remove).toHaveBeenCalledWith(ForumReplyUpvote, mockUpvote);
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
      expect(result).toEqual({ message: 'Successfully unliked' });
    });

    it('should throw NotFoundException if upvote not found', async () => {
      mockForumReplyUpvoteRepository.findOne.mockResolvedValue(null);

      await expect(service.remove(updateDto, userID)).rejects.toThrow(NotFoundException);
      expect(mockForumReplyUpvoteRepository.findOne).toHaveBeenCalledWith({
        where: { fk_forum_reply_id: updateDto.forumReplyID, fk_user_id: userID },
      });
      expect(mockQueryRunner.connect).not.toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).not.toHaveBeenCalled();
      expect(mockQueryRunner.rollbackTransaction).not.toHaveBeenCalled();
      expect(mockQueryRunner.release).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if reply not found', async () => {
      mockForumReplyUpvoteRepository.findOne.mockResolvedValue(mockUpvote);
      mockForumReplyRepository.findOne.mockResolvedValue(null);

      await expect(service.remove(updateDto, userID)).rejects.toThrow(NotFoundException);
      expect(mockForumReplyUpvoteRepository.findOne).toHaveBeenCalledWith({
        where: { fk_forum_reply_id: updateDto.forumReplyID, fk_user_id: userID },
      });
      expect(mockForumReplyRepository.findOne).toHaveBeenCalledWith({
        where: { pk_forum_reply_id: updateDto.forumReplyID },
      });
      expect(mockQueryRunner.connect).toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });

    it('should rollback transaction and throw InternalServerErrorException on unexpected error in transaction', async () => {
      mockForumReplyUpvoteRepository.findOne.mockResolvedValue(mockUpvote);
      mockForumReplyRepository.findOne.mockResolvedValue(mockReply);
      mockQueryRunner.manager.save.mockRejectedValue(new Error('Unexpected error'));

      await expect(service.remove(updateDto, userID)).rejects.toThrow(InternalServerErrorException);
      expect(mockQueryRunner.connect).toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException and log error on outer catch block', async () => {
      mockForumReplyUpvoteRepository.findOne.mockRejectedValue(new Error('Database error'));
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

      await expect(service.remove(updateDto, userID)).rejects.toThrow(InternalServerErrorException);
      expect(consoleErrorSpy).toHaveBeenCalledWith('Error in remove method:', expect.any(Error));
      expect(mockQueryRunner.connect).not.toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).not.toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });

    it('should throw BadRequestException for invalid forumReplyID', async () => {
      const invalidDto: UpdateForumReplyUpvoteDto = { forumReplyID: -1 };

      await expect(service.remove(invalidDto, userID)).rejects.toThrow(BadRequestException);
      expect(mockQueryRunner.connect).not.toHaveBeenCalled();
      expect(mockForumReplyUpvoteRepository.findOne).not.toHaveBeenCalled();
    });

    it('should not decrement upvote count below zero', async () => {
      const replyWithZeroUpvotes = { pk_forum_reply_id: 1, upvote_count: 0 };
      mockForumReplyUpvoteRepository.findOne.mockResolvedValue(mockUpvote);
      mockForumReplyRepository.findOne.mockResolvedValue(replyWithZeroUpvotes);
      mockQueryRunner.manager.save.mockResolvedValue(replyWithZeroUpvotes);
      mockQueryRunner.manager.remove.mockResolvedValue(mockUpvote);

      const result = await service.remove(updateDto, userID);

      expect(mockQueryRunner.manager.save).toHaveBeenCalledWith(ForumReply, replyWithZeroUpvotes);
      expect(result).toEqual({ message: 'Successfully unliked' });
    });

    it('should handle transaction connection failure', async () => {
      mockForumReplyUpvoteRepository.findOne.mockResolvedValue(mockUpvote);
      mockQueryRunner.connect.mockRejectedValue(new Error('Connection failed'));

      await expect(service.remove(updateDto, userID)).rejects.toThrow(InternalServerErrorException);
      expect(mockQueryRunner.connect).toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).not.toHaveBeenCalled();
    });

    it('should handle malformed repository response', async () => {
      mockForumReplyUpvoteRepository.findOne.mockResolvedValue(undefined);

      await expect(service.remove(updateDto, userID)).rejects.toThrow(NotFoundException);
      expect(mockQueryRunner.connect).not.toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).not.toHaveBeenCalled();
      expect(mockQueryRunner.rollbackTransaction).not.toHaveBeenCalled();
      expect(mockQueryRunner.release).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for null DTO', async () => {
      const invalidDto = null as any;

      await expect(service.remove(invalidDto, userID)).rejects.toThrow(BadRequestException);
      expect(mockQueryRunner.connect).not.toHaveBeenCalled();
    });

    it('should handle repository query timeout', async () => {
      mockForumReplyUpvoteRepository.findOne.mockRejectedValue(new Error('Query timeout'));

      await expect(service.remove(updateDto, userID)).rejects.toThrow(InternalServerErrorException);
      expect(mockQueryRunner.connect).not.toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).not.toHaveBeenCalled();
    });

    it('should handle maximum upvote count', async () => {
      const replyWithHighUpvotes = { pk_forum_reply_id: 1, upvote_count: Number.MAX_SAFE_INTEGER };
      mockForumReplyUpvoteRepository.findOne.mockResolvedValue(mockUpvote);
      mockForumReplyRepository.findOne.mockResolvedValue(replyWithHighUpvotes);
      mockQueryRunner.manager.save.mockResolvedValue({ ...replyWithHighUpvotes, upvote_count: Number.MAX_SAFE_INTEGER - 1 });
      mockQueryRunner.manager.remove.mockResolvedValue(mockUpvote);

      const result = await service.remove(updateDto, userID);

      expect(mockQueryRunner.manager.save).toHaveBeenCalledWith(ForumReply, {
        ...replyWithHighUpvotes,
        upvote_count: Number.MAX_SAFE_INTEGER - 1,
      });
      expect(result).toEqual({ message: 'Successfully unliked' });
    });
  });
});