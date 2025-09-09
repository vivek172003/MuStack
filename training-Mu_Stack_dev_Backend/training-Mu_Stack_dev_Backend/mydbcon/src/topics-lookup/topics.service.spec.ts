import { Test, TestingModule } from '@nestjs/testing';
import { TopicsService } from './topics.service';
import { Repository } from 'typeorm';
import { TopicLookup } from './entity/topics.entity';
import { UserDetails } from '../user-details/entity/employee.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CreateTopicDto } from './dto/create-topics.dto';
import { UpdateTopicDto } from './dto/update-topics.dto';
import { NotFoundException, InternalServerErrorException } from '@nestjs/common';

describe('TopicsService', () => {
  let service: TopicsService;
  let topicRepository: Repository<TopicLookup>;
  let employeeRepository: Repository<UserDetails>;

  const mockTopicRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
  };

  const mockEmployeeRepository = {
    findOne: jest.fn(),
  };

  const mockUser = {
    pk_user_id: 1,
    first_name: 'John',
    last_name: 'Doe',
  };

  const mockTopic = {
    pk_topic_id: 1,
    topic_name: 'Test Topic',
    is_active: true,
    created_by: 1,
    created_date: new Date(),
    comments: 'Test comment',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TopicsService,
        {
          provide: getRepositoryToken(TopicLookup),
          useValue: mockTopicRepository,
        },
        {
          provide: getRepositoryToken(UserDetails),
          useValue: mockEmployeeRepository,
        },
      ],
    }).compile();

    service = module.get<TopicsService>(TopicsService);
    topicRepository = module.get<Repository<TopicLookup>>(getRepositoryToken(TopicLookup));
    employeeRepository = module.get<Repository<UserDetails>>(getRepositoryToken(UserDetails));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createTopicDto: CreateTopicDto = {
      topicName: 'Test Topic',
      createdBy: 1,
      updatedBy: null,
      comments: 'Test comment',
      isActive: true,
    };

    it('should create a new topic successfully', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(mockUser);
      mockTopicRepository.create.mockReturnValue(mockTopic);
      mockTopicRepository.save.mockResolvedValue(mockTopic);

      const result = await service.create(createTopicDto);

      expect(employeeRepository.findOne).toHaveBeenCalledWith({ where: { pk_user_id: createTopicDto.createdBy } });
      expect(topicRepository.create).toHaveBeenCalledWith({
        topic_name: createTopicDto.topicName,
        created_by: createTopicDto.createdBy,
      });
      expect(topicRepository.save).toHaveBeenCalledWith({ ...mockTopic, is_active: true });
      expect(result).toEqual({
        message: `Topic with ID ${mockTopic.pk_topic_id} is Created Successfully!!`,
        topicInfo: {
          topicID: mockTopic.pk_topic_id,
          topicName: mockTopic.topic_name,
        },
      });
    });

    it('should throw NotFoundException if user not found', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(null);

      await expect(service.create(createTopicDto)).rejects.toThrow(NotFoundException);
      await expect(service.create(createTopicDto)).rejects.toThrow('User not found');
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockEmployeeRepository.findOne.mockResolvedValue(mockUser);
      mockTopicRepository.create.mockReturnValue(mockTopic);
      mockTopicRepository.save.mockRejectedValue(new Error('DB error'));

      await expect(service.create(createTopicDto)).rejects.toThrow(InternalServerErrorException);
      await expect(service.create(createTopicDto)).rejects.toThrow('Failed to create topic');
    });

    it('should create topic without isActive if not provided', async () => {
      const dtoWithoutActive = { ...createTopicDto, isActive: undefined };
      mockEmployeeRepository.findOne.mockResolvedValue(mockUser);
      mockTopicRepository.create.mockReturnValue(mockTopic);
      mockTopicRepository.save.mockResolvedValue(mockTopic);

      await service.create(dtoWithoutActive);

      expect(topicRepository.save).toHaveBeenCalledWith(mockTopic);
    });
  });

  describe('findAll', () => {
    it('should return an array of topics', async () => {
      const topics = [mockTopic, { ...mockTopic, pk_topic_id: 2, topic_name: 'Topic 2' }];
      mockTopicRepository.find.mockResolvedValue(topics);

      const result = await service.findAll();

      expect(topicRepository.find).toHaveBeenCalled();
      expect(result).toEqual([
        { topicID: 1, topicName: 'Test Topic' },
        { topicID: 2, topicName: 'Topic 2' },
      ]);
    });

    it('should return empty array when no topics exist', async () => {
      mockTopicRepository.find.mockResolvedValue([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockTopicRepository.find.mockRejectedValue(new Error('DB error'));

      await expect(service.findAll()).rejects.toThrow(InternalServerErrorException);
      await expect(service.findAll()).rejects.toThrow('Failed to retrieve topics');
    });
  });

  describe('update', () => {
    const updateTopicDto: UpdateTopicDto = {
      topicName: 'Updated Topic',
      isActive: false,
      comments: 'Updated comment',
    };

    it('should update a topic successfully', async () => {
      mockTopicRepository.findOne.mockResolvedValue(mockTopic);
      mockTopicRepository.save.mockResolvedValue({ ...mockTopic, ...updateTopicDto });

      const result = await service.update(1, updateTopicDto);

      expect(topicRepository.findOne).toHaveBeenCalledWith({ where: { pk_topic_id: 1 } });
      expect(topicRepository.save).toHaveBeenCalledWith({
        ...mockTopic,
        topic_name: updateTopicDto.topicName,
        is_active: updateTopicDto.isActive,
        comments: updateTopicDto.comments,
      });
      expect(result).toEqual({
        message: `Topic with ID ${mockTopic.pk_topic_id} is updated successfully`,
      });
    });

    it('should throw NotFoundException if topic not found', async () => {
      mockTopicRepository.findOne.mockResolvedValue(null);

      await expect(service.update(1, updateTopicDto)).rejects.toThrow(NotFoundException);
      await expect(service.update(1, updateTopicDto)).rejects.toThrow('Topic not found');
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockTopicRepository.findOne.mockResolvedValue(mockTopic);
      mockTopicRepository.save.mockRejectedValue(new Error('DB error'));

      await expect(service.update(1, updateTopicDto)).rejects.toThrow(InternalServerErrorException);
      await expect(service.update(1, updateTopicDto)).rejects.toThrow('Failed to update topic');
    });

    it('should only update provided fields', async () => {
      const partialUpdateDto = { topicName: 'Updated Topic' };
      mockTopicRepository.findOne.mockResolvedValue(mockTopic);
      mockTopicRepository.save.mockResolvedValue({ ...mockTopic, topic_name: 'Updated Topic' });

      await service.update(1, partialUpdateDto);

      expect(topicRepository.save).toHaveBeenCalledWith({
        ...mockTopic,
        topic_name: 'Updated Topic',
      });
    });

    it('should handle isActive boolean false correctly', async () => {
      const updateWithFalse = { isActive: false };
      mockTopicRepository.findOne.mockResolvedValue(mockTopic);
      mockTopicRepository.save.mockResolvedValue({ ...mockTopic, is_active: false });

      await service.update(1, updateWithFalse);

      expect(topicRepository.save).toHaveBeenCalledWith({
        ...mockTopic,
        is_active: false,
      });
    });
  });
});