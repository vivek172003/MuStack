import { Test, TestingModule } from '@nestjs/testing';
import { UserSubtopicMappingService } from './user-subtopic-mapping.service';
import { Repository } from 'typeorm';
import { UserSubtopicMapping } from './entity/user-subtopic-mapping.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, InternalServerErrorException } from '@nestjs/common';

describe('UserSubtopicMappingService', () => {
  let service: UserSubtopicMappingService;
  let userSubtopicMappingRepository: Repository<UserSubtopicMapping>;

  const mockUserSubtopicMappingRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockExistingMapping = {
    pk_user_subtopic_map_id: 1,
    fk_user_id: 1,
    fk_subtopic_id: 1,
    is_completed: false,
    created_by: 1,
    created_date: new Date(),
    updated_by: null,
    updated_date: null,
    comments: null,
  };

  const mockNewMapping = {
    pk_user_subtopic_map_id: 2,
    fk_user_id: 1,
    fk_subtopic_id: 1,
    is_completed: true,
    created_by: 1,
    created_date: new Date(),
    updated_by: null,
    updated_date: null,
    comments: null,
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserSubtopicMappingService,
        {
          provide: getRepositoryToken(UserSubtopicMapping),
          useValue: mockUserSubtopicMappingRepository,
        },
      ],
    }).compile();

    service = module.get<UserSubtopicMappingService>(UserSubtopicMappingService);
    userSubtopicMappingRepository = module.get<Repository<UserSubtopicMapping>>(
      getRepositoryToken(UserSubtopicMapping),
    );
  });

  describe('markAsCompleted', () => {
    it('should update existing mapping to completed', async () => {
      mockUserSubtopicMappingRepository.findOne.mockResolvedValue(mockExistingMapping);
      mockUserSubtopicMappingRepository.save.mockResolvedValue({
        ...mockExistingMapping,
        is_completed: true,
      });

      const result = await service.markAsCompleted(1, { subtopicID: 1 });

      expect(mockUserSubtopicMappingRepository.findOne).toHaveBeenCalledWith({
        where: {
          fk_user_id: 1,
          fk_subtopic_id: 1,
        },
      });
      expect(mockUserSubtopicMappingRepository.save).toHaveBeenCalledWith({
        ...mockExistingMapping,
        is_completed: true,
      });
      expect(result).toEqual({
        message: 'Subtopic completed successfully',
      });
    });

    it('should create new mapping if none exists', async () => {
      mockUserSubtopicMappingRepository.findOne.mockResolvedValue(null);
      mockUserSubtopicMappingRepository.create.mockReturnValue(mockNewMapping);
      mockUserSubtopicMappingRepository.save.mockResolvedValue(mockNewMapping);

      const result = await service.markAsCompleted(1, { subtopicID: 1 });

      expect(mockUserSubtopicMappingRepository.findOne).toHaveBeenCalledWith({
        where: {
          fk_user_id: 1,
          fk_subtopic_id: 1,
        },
      });
      expect(mockUserSubtopicMappingRepository.create).toHaveBeenCalledWith({
        fk_user_id: 1,
        fk_subtopic_id: 1,
        is_completed: true,
        created_by: 1,
      });
      expect(mockUserSubtopicMappingRepository.save).toHaveBeenCalledWith(mockNewMapping);
      expect(result).toEqual({
        message: 'Subtopic completed successfully',
      });
    });

    it('should throw BadRequestException for missing userID', async () => {
      await expect(service.markAsCompleted(0, { subtopicID: 1 })).rejects.toThrow(
        new BadRequestException('userID and subtopicID are required'),
      );
      expect(mockUserSubtopicMappingRepository.findOne).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for missing subtopicID', async () => {
      await expect(service.markAsCompleted(1, { subtopicID: 0 })).rejects.toThrow(
        new BadRequestException('userID and subtopicID are required'),
      );
      expect(mockUserSubtopicMappingRepository.findOne).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for null DTO', async () => {
      await expect(service.markAsCompleted(1, null as any)).rejects.toThrow(
        new BadRequestException('userID and subtopicID are required'),
      );
      expect(mockUserSubtopicMappingRepository.findOne).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException for repository find error', async () => {
      mockUserSubtopicMappingRepository.findOne.mockRejectedValue(new Error('Database error'));

      await expect(service.markAsCompleted(1, { subtopicID: 1 })).rejects.toThrow(
        new InternalServerErrorException('Database error'),
      );
      expect(mockUserSubtopicMappingRepository.findOne).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException for repository save error on existing mapping', async () => {
      mockUserSubtopicMappingRepository.findOne.mockResolvedValue(mockExistingMapping);
      mockUserSubtopicMappingRepository.save.mockRejectedValue(new Error('Save error'));

      await expect(service.markAsCompleted(1, { subtopicID: 1 })).rejects.toThrow(
        new InternalServerErrorException('Save error'),
      );
      expect(mockUserSubtopicMappingRepository.save).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException for repository save error on new mapping', async () => {
      mockUserSubtopicMappingRepository.findOne.mockResolvedValue(null);
      mockUserSubtopicMappingRepository.create.mockReturnValue(mockNewMapping);
      mockUserSubtopicMappingRepository.save.mockRejectedValue(new Error('Save error'));

      await expect(service.markAsCompleted(1, { subtopicID: 1 })).rejects.toThrow(
        new InternalServerErrorException('Save error'),
      );
      expect(mockUserSubtopicMappingRepository.create).toHaveBeenCalled();
      expect(mockUserSubtopicMappingRepository.save).toHaveBeenCalled();
    });

    it('should handle concurrent marking attempts', async () => {
      mockUserSubtopicMappingRepository.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(mockExistingMapping);
      mockUserSubtopicMappingRepository.create.mockReturnValue(mockNewMapping);
      mockUserSubtopicMappingRepository.save
        .mockResolvedValueOnce(mockNewMapping)
        .mockResolvedValueOnce({ ...mockExistingMapping, is_completed: true });

      const promise1 = service.markAsCompleted(1, { subtopicID: 1 });
      const promise2 = service.markAsCompleted(1, { subtopicID: 1 });

      const [result1, result2] = await Promise.all([promise1, promise2]);

      expect(mockUserSubtopicMappingRepository.create).toHaveBeenCalledTimes(1);
      expect(mockUserSubtopicMappingRepository.save).toHaveBeenCalledTimes(2);
      expect(result1).toEqual({ message: 'Subtopic completed successfully' });
      expect(result2).toEqual({ message: 'Subtopic completed successfully' });
    });

    it('should handle full DTO with optional fields', async () => {
      mockUserSubtopicMappingRepository.findOne.mockResolvedValue(null);
      mockUserSubtopicMappingRepository.create.mockReturnValue(mockNewMapping);
      mockUserSubtopicMappingRepository.save.mockResolvedValue(mockNewMapping);

      const fullDto = {
        subtopicID: 1,
        isCompleted: true,
        createdBy: 1,
        updatedBy: null,
        comments: 'Test comment',
      };

      const result = await service.markAsCompleted(1, fullDto);

      expect(mockUserSubtopicMappingRepository.create).toHaveBeenCalledWith({
        fk_user_id: 1,
        fk_subtopic_id: 1,
        is_completed: true,
        created_by: 1,
      });
      expect(result).toEqual({
        message: 'Subtopic completed successfully',
      });
    });
  });
});