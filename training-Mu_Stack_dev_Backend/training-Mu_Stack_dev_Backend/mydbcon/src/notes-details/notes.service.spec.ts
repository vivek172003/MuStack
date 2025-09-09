import { Test, TestingModule } from '@nestjs/testing';
import { NotesService } from './notes.service';
import { Repository } from 'typeorm';
import { NotesDetails } from './entity/notes.entity';
import { TopicCourseMapping } from '../topic_course_mapping/entity/topic_course_mapping.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CreateNoteDto } from './dto/create-notes.dto';
import { UpdateNoteDto } from './dto/update-notes.dto';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('NotesService', () => {
  let service: NotesService;
  let notesRepository: Repository<NotesDetails>;
  let topicCourseMappingRepository: Repository<TopicCourseMapping>;

  const mockNotesRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockTopicCourseMappingRepository = {
    findOne: jest.fn(),
  };

  const mockNote = {
    pk_note_id: 1,
    fk_user_id: 1,
    fk_topic_course_mapping_id: 1,
    note_title: 'Test Note',
    note_text: 'This is a test note',
    created_date: new Date(),
    updated_date: null,
    topicCourseMapping: null, // Added for update tests
  };

  const mockTopicMapping = {
    pk_topic_course_mapping_id: 1,
    fk_course_id: 1,
    fk_topic_id: 1,
    courseLookup: { course_title: 'Test Course' },
    topicLookup: { topic_name: 'Test Topic' },
  };

  const mockServiceResponse = {
    message: 'Note created successfully',
    responseBody: {
      courseId: 1,
      courseName: 'Test Course',
      topics: [
        {
          topicId: 1,
          topicName: 'Test Topic',
          noteDetails: [
            {
              noteId: 1,
              noteTitle: 'Test Note',
              noteText: 'This is a test note',
            },
          ],
        },
      ],
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotesService,
        {
          provide: getRepositoryToken(NotesDetails),
          useValue: mockNotesRepository,
        },
        {
          provide: getRepositoryToken(TopicCourseMapping),
          useValue: mockTopicCourseMappingRepository,
        },
      ],
    }).compile();

    service = module.get<NotesService>(NotesService);
    notesRepository = module.get<Repository<NotesDetails>>(getRepositoryToken(NotesDetails));
    topicCourseMappingRepository = module.get<Repository<TopicCourseMapping>>(
      getRepositoryToken(TopicCourseMapping),
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createNoteDto: CreateNoteDto = {
      courseId: 1,
      topicId: 1,
      noteTitle: 'Test Note',
      noteText: 'This is a test note',
      comments: 'Optional comment',
    };

    it('should create a note successfully', async () => {
      mockTopicCourseMappingRepository.findOne.mockResolvedValue(mockTopicMapping);
      mockNotesRepository.create.mockReturnValue(mockNote);
      mockNotesRepository.save.mockResolvedValue(mockNote);
      const result = await service.create(1, createNoteDto);

      expect(topicCourseMappingRepository.findOne).toHaveBeenCalledWith({
        where: { fk_course_id: 1, fk_topic_id: 1 },
        relations: ['courseLookup', 'topicLookup'],
      });
      expect(notesRepository.create).toHaveBeenCalledWith({
        fk_topic_course_mapping_id: 1,
        fk_user_id: 1,
        note_title: 'Test Note',
        note_text: 'This is a test note',
      });
      expect(notesRepository.save).toHaveBeenCalledWith(mockNote);
      expect(result).toEqual(mockServiceResponse);
    });

    it('should handle large courseId and topicId', async () => {
      const largeNumberDto: CreateNoteDto = {
        ...createNoteDto,
        courseId: Number.MAX_SAFE_INTEGER,
        topicId: Number.MAX_SAFE_INTEGER,
      };
      const largeTopicMapping = {
        ...mockTopicMapping,
        fk_course_id: Number.MAX_SAFE_INTEGER,
        fk_topic_id: Number.MAX_SAFE_INTEGER,
      };
      mockTopicCourseMappingRepository.findOne.mockResolvedValue(largeTopicMapping);
      mockNotesRepository.create.mockReturnValue(mockNote);
      mockNotesRepository.save.mockResolvedValue(mockNote);
      const result = await service.create(1, largeNumberDto);

      expect(topicCourseMappingRepository.findOne).toHaveBeenCalledWith({
        where: { fk_course_id: Number.MAX_SAFE_INTEGER, fk_topic_id: Number.MAX_SAFE_INTEGER },
        relations: ['courseLookup', 'topicLookup'],
      });
      expect(notesRepository.create).toHaveBeenCalledWith({
        fk_topic_course_mapping_id: 1,
        fk_user_id: 1,
        note_title: 'Test Note',
        note_text: 'This is a test note',
      });
      expect(result).toEqual({
        ...mockServiceResponse,
        responseBody: {
          courseId: Number.MAX_SAFE_INTEGER,
          courseName: 'Test Course',
          topics: [
            {
              topicId: Number.MAX_SAFE_INTEGER,
              topicName: 'Test Topic',
              noteDetails: [
                {
                  noteId: 1,
                  noteTitle: 'Test Note',
                  noteText: 'This is a test note',
                },
              ],
            },
          ],
        },
      });
    });

    it('should handle empty comments field', async () => {
      const noCommentsDto: CreateNoteDto = {
        ...createNoteDto,
        comments: undefined,
      };
      mockTopicCourseMappingRepository.findOne.mockResolvedValue(mockTopicMapping);
      mockNotesRepository.create.mockReturnValue(mockNote);
      mockNotesRepository.save.mockResolvedValue(mockNote);
      const result = await service.create(1, noCommentsDto);

      expect(notesRepository.create).toHaveBeenCalledWith({
        fk_topic_course_mapping_id: 1,
        fk_user_id: 1,
        note_title: 'Test Note',
        note_text: 'This is a test note',
      });
      expect(notesRepository.save).toHaveBeenCalledWith(mockNote);
      expect(result).toEqual(mockServiceResponse);
    });

    it('should throw BadRequestException if courseId is missing', async () => {
      const invalidDto = { ...createNoteDto, courseId: undefined } as any;
      await expect(service.create(1, invalidDto)).rejects.toThrow(BadRequestException);
      expect(topicCourseMappingRepository.findOne).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if topicId is missing', async () => {
      const invalidDto = { ...createNoteDto, topicId: undefined } as any;
      await expect(service.create(1, invalidDto)).rejects.toThrow(BadRequestException);
      expect(topicCourseMappingRepository.findOne).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if courseId is not a number', async () => {
      const invalidDto = { ...createNoteDto, courseId: 'invalid' } as any;
      await expect(service.create(1, invalidDto)).rejects.toThrow(BadRequestException);
      expect(topicCourseMappingRepository.findOne).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if topicId is not a number', async () => {
      const invalidDto = { ...createNoteDto, topicId: 'invalid' } as any;
      await expect(service.create(1, invalidDto)).rejects.toThrow(BadRequestException);
      expect(topicCourseMappingRepository.findOne).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if topic mapping not found', async () => {
      mockTopicCourseMappingRepository.findOne.mockResolvedValue(null);
      await expect(service.create(1, createNoteDto)).rejects.toThrow(NotFoundException);
      expect(topicCourseMappingRepository.findOne).toHaveBeenCalledWith({
        where: { fk_course_id: 1, fk_topic_id: 1 },
        relations: ['courseLookup', 'topicLookup'],
      });
    });

    it('should throw BadRequestException on database error', async () => {
      mockTopicCourseMappingRepository.findOne.mockResolvedValue(mockTopicMapping);
      mockNotesRepository.create.mockReturnValue(mockNote);
      mockNotesRepository.save.mockRejectedValue(new Error('Database error'));
      await expect(service.create(1, createNoteDto)).rejects.toThrow(BadRequestException);
    });
  });

 

  describe('findOne', () => {
    it('should return a note by ID', async () => {
      mockNotesRepository.findOne.mockResolvedValue({
        ...mockNote,
        topicCourseMapping: mockTopicMapping,
      });
      const result = await service.findOne(1);

      expect(notesRepository.findOne).toHaveBeenCalledWith({
        where: { pk_note_id: 1 },
        relations: [
          'topicCourseMapping',
          'topicCourseMapping.courseLookup',
          'topicCourseMapping.topicLookup',
        ],
      });
      expect(result).toEqual({
        message: 'Success',
        responseBody: [
          {
            courseId: 1,
            courseName: 'Test Course',
            topicId: 1,
            topicName: 'Test Topic',
            noteDetails: {
              noteId: 1,
              noteTitle: 'Test Note',
              noteText: 'This is a test note',
            },
          },
        ],
      });
    });

    it('should throw NotFoundException if note not found', async () => {
      mockNotesRepository.findOne.mockResolvedValue(null);
      await expect(service.findOne(1)).rejects.toThrow(NotFoundException);
      expect(notesRepository.findOne).toHaveBeenCalledWith({
        where: { pk_note_id: 1 },
        relations: [
          'topicCourseMapping',
          'topicCourseMapping.courseLookup',
          'topicCourseMapping.topicLookup',
        ],
      });
    });

    it('should handle large noteId', async () => {
      const largeNote = {
        ...mockNote,
        pk_note_id: Number.MAX_SAFE_INTEGER,
        topicCourseMapping: mockTopicMapping,
      };
      mockNotesRepository.findOne.mockResolvedValue(largeNote);
      const result = await service.findOne(Number.MAX_SAFE_INTEGER);

      expect(notesRepository.findOne).toHaveBeenCalledWith({
        where: { pk_note_id: Number.MAX_SAFE_INTEGER },
        relations: [
          'topicCourseMapping',
          'topicCourseMapping.courseLookup',
          'topicCourseMapping.topicLookup',
        ],
      });
      expect(result).toEqual({
        message: 'Success',
        responseBody: [
          {
            courseId: 1,
            courseName: 'Test Course',
            topicId: 1,
            topicName: 'Test Topic',
            noteDetails: {
              noteId: Number.MAX_SAFE_INTEGER,
              noteTitle: 'Test Note',
              noteText: 'This is a test note',
            },
          },
        ],
      });
    });
  });

  describe('findByCourse', () => {
    const mockQueryBuilder = {
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
    };

    beforeEach(() => {
      mockNotesRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
    });

    it('should return notes by course', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([
        { ...mockNote, topicCourseMapping: mockTopicMapping },
      ]);
     const result = await service.findByCourse(1, 1);

      expect(notesRepository.createQueryBuilder).toHaveBeenCalledWith('note');
      expect(mockQueryBuilder.innerJoinAndSelect).toHaveBeenCalledWith(
        'note.topicCourseMapping',
        'mapping',
      );
      expect(mockQueryBuilder.innerJoinAndSelect).toHaveBeenCalledWith(
        'mapping.courseLookup',
        'course',
      );
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'mapping.topicLookup',
        'topic',
      );
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('note.fk_user_id = :userId', {
        userId: 1,
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('mapping.fk_course_id = :courseId', {
        courseId: 1,
      });
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('note.pk_note_id', 'DESC');
      expect(result).toEqual({
        message: 'Success',
        responseBody: [
          {
            courseId: 1,
            courseName: 'Test Course',
            topics: [
              {
                topicId: 1,
                topicName: 'Test Topic',
                noteDetails: [
                  {
                    noteId: 1,
                    noteTitle: 'Test Note',
                    noteText: 'This is a test note',
                  },
                ],
              },
            ],
          },
        ],
      });
    });

    it('should return empty array if no notes found', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);
      const result = await service.findByCourse(1, 1);

      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
      expect(result).toEqual({
        message: 'Success',
        responseBody: [
          {
            courseId: 1,
            courseName: 'Unknown Course',
            topics: [],
          },
        ],
      });
    });

    it('should handle large userId and courseId', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([
        { ...mockNote, topicCourseMapping: mockTopicMapping },
      ]);
      const result = await service.findByCourse(Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);

      expect(mockQueryBuilder.where).toHaveBeenCalledWith('note.fk_user_id = :userId', {
        userId: Number.MAX_SAFE_INTEGER,
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('mapping.fk_course_id = :courseId', {
        courseId: Number.MAX_SAFE_INTEGER,
      });
      expect(result).toEqual({
        message: 'Success',
        responseBody: [
          {
            courseId: Number.MAX_SAFE_INTEGER,
            courseName: 'Test Course',
            topics: [
              {
                topicId: 1,
                topicName: 'Test Topic',
                noteDetails: [
                  {
                    noteId: 1,
                    noteTitle: 'Test Note',
                    noteText: 'This is a test note',
                  },
                ],
              },
            ],
          },
        ],
      });
    });
  });

  describe('findByCourseAndTopic', () => {
    it('should return notes by course and topic', async () => {
      mockTopicCourseMappingRepository.findOne.mockResolvedValue(mockTopicMapping);
      mockNotesRepository.find.mockResolvedValue([
        { ...mockNote, topicCourseMapping: mockTopicMapping },
      ]);
      const result = await service.findByCourseAndTopic(1, 1, 1);

      expect(topicCourseMappingRepository.findOne).toHaveBeenCalledWith({
        where: { fk_course_id: 1, fk_topic_id: 1 },
        relations: ['courseLookup', 'topicLookup'],
      });
      expect(notesRepository.find).toHaveBeenCalledWith({
        where: {
          fk_user_id: 1,
          fk_topic_course_mapping_id: 1,
        },
        relations: [
          'topicCourseMapping',
          'topicCourseMapping.courseLookup',
          'topicCourseMapping.topicLookup',
        ],
        order: { pk_note_id: 'DESC' },
      });
      expect(result).toEqual({
        message: 'Success',
        responseBody: [
          {
            courseId: 1,
            courseName: 'Test Course',
            topicId: 1,
            topicName: 'Test Topic',
            noteDetails: {
              noteId: 1,
              noteTitle: 'Test Note',
              noteText: 'This is a test note',
            },
          },
        ],
      });
    });

    it('should return empty array if no notes found', async () => {
      mockTopicCourseMappingRepository.findOne.mockResolvedValue(mockTopicMapping);
      mockNotesRepository.find.mockResolvedValue([]);
      const result = await service.findByCourseAndTopic(1, 1, 1);

      expect(notesRepository.find).toHaveBeenCalledWith({
        where: {
          fk_user_id: 1,
          fk_topic_course_mapping_id: 1,
        },
        relations: [
          'topicCourseMapping',
          'topicCourseMapping.courseLookup',
          'topicCourseMapping.topicLookup',
        ],
        order: { pk_note_id: 'DESC' },
      });
      expect(result).toEqual({ message: 'Success', responseBody: [] });
    });

    it('should throw BadRequestException if mapping not found', async () => {
      mockTopicCourseMappingRepository.findOne.mockResolvedValue(null);
      await expect(service.findByCourseAndTopic(1, 1, 1)).rejects.toThrow(BadRequestException);
      expect(topicCourseMappingRepository.findOne).toHaveBeenCalledWith({
        where: { fk_course_id: 1, fk_topic_id: 1 },
        relations: ['courseLookup', 'topicLookup'],
      });
    });

    it('should handle large userId, courseId, and topicId', async () => {
      const largeTopicMapping = {
        ...mockTopicMapping,
        fk_course_id: Number.MAX_SAFE_INTEGER,
        fk_topic_id: Number.MAX_SAFE_INTEGER,
      };
      mockTopicCourseMappingRepository.findOne.mockResolvedValue(largeTopicMapping);
      mockNotesRepository.find.mockResolvedValue([
        { ...mockNote, topicCourseMapping: largeTopicMapping },
      ]);
      const result = await service.findByCourseAndTopic(
        Number.MAX_SAFE_INTEGER,
        Number.MAX_SAFE_INTEGER,
        Number.MAX_SAFE_INTEGER,
      );

      expect(topicCourseMappingRepository.findOne).toHaveBeenCalledWith({
        where: {
          fk_course_id: Number.MAX_SAFE_INTEGER,
          fk_topic_id: Number.MAX_SAFE_INTEGER,
        },
        relations: ['courseLookup', 'topicLookup'],
      });
      expect(notesRepository.find).toHaveBeenCalledWith({
        where: {
          fk_user_id: Number.MAX_SAFE_INTEGER,
          fk_topic_course_mapping_id: 1,
        },
        relations: [
          'topicCourseMapping',
          'topicCourseMapping.courseLookup',
          'topicCourseMapping.topicLookup',
        ],
        order: { pk_note_id: 'DESC' },
      });
      expect(result).toEqual({
        message: 'Success',
        responseBody: [
          {
            courseId: Number.MAX_SAFE_INTEGER,
            courseName: 'Test Course',
            topicId: Number.MAX_SAFE_INTEGER,
            topicName: 'Test Topic',
            noteDetails: {
              noteId: 1,
              noteTitle: 'Test Note',
              noteText: 'This is a test note',
            },
          },
        ],
      });
    });
  });

  describe('update', () => {
    const updateNoteDto: UpdateNoteDto = {
      noteId: 1,
      noteTitle: 'Updated Note',
      noteText: 'This is an updated note',
    };

    it('should update a note successfully', async () => {
      mockNotesRepository.findOne.mockResolvedValue({
        ...mockNote,
        topicCourseMapping: mockTopicMapping,
      });
      mockNotesRepository.update.mockResolvedValue({ affected: 1 });
      const result = await service.update(1, updateNoteDto);

      expect(notesRepository.findOne).toHaveBeenCalledWith({
        where: { pk_note_id: 1 },
        relations: ['topicCourseMapping'],
      });
      expect(notesRepository.update).toHaveBeenCalledWith(1, {
        updated_date: expect.any(Date),
        fk_user_id: 1,
        note_title: 'Updated Note',
        note_text: 'This is an updated note',
      });
      expect(result).toEqual({ message: 'Updated' });
    });

    it('should throw NotFoundException if note not found', async () => {
      mockNotesRepository.findOne.mockResolvedValue(null);
      await expect(service.update(1, updateNoteDto)).rejects.toThrow(NotFoundException);
      expect(notesRepository.findOne).toHaveBeenCalledWith({
        where: { pk_note_id: 1 },
        relations: ['topicCourseMapping'],
      });
    });

    it('should handle partial update (only noteTitle)', async () => {
      const partialDto: UpdateNoteDto = { noteId: 1, noteTitle: 'Updated Note' };
      mockNotesRepository.findOne.mockResolvedValue({
        ...mockNote,
        topicCourseMapping: mockTopicMapping,
      });
      mockNotesRepository.update.mockResolvedValue({ affected: 1 });
      const result = await service.update(1, partialDto);

      expect(notesRepository.update).toHaveBeenCalledWith(1, {
        updated_date: expect.any(Date),
        fk_user_id: 1,
        note_title: 'Updated Note',
      });
      expect(result).toEqual({ message: 'Updated' });
    });

    it('should handle partial update (only noteText)', async () => {
      const partialDto: UpdateNoteDto = { noteId: 1, noteText: 'Updated Text' };
      mockNotesRepository.findOne.mockResolvedValue({
        ...mockNote,
        topicCourseMapping: mockTopicMapping,
      });
      mockNotesRepository.update.mockResolvedValue({ affected: 1 });
      const result = await service.update(1, partialDto);

      expect(notesRepository.update).toHaveBeenCalledWith(1, {
        updated_date: expect.any(Date),
        fk_user_id: 1,
        note_text: 'Updated Text',
      });
      expect(result).toEqual({ message: 'Updated' });
    });

    it('should handle large noteId', async () => {
      const largeDto: UpdateNoteDto = { noteId: Number.MAX_SAFE_INTEGER, noteTitle: 'Updated Note' };
      mockNotesRepository.findOne.mockResolvedValue({
        ...mockNote,
        pk_note_id: Number.MAX_SAFE_INTEGER,
        topicCourseMapping: mockTopicMapping,
      });
      mockNotesRepository.update.mockResolvedValue({ affected: 1 });
      const result = await service.update(1, largeDto);

      expect(notesRepository.findOne).toHaveBeenCalledWith({
        where: { pk_note_id: Number.MAX_SAFE_INTEGER },
        relations: ['topicCourseMapping'],
      });
      expect(notesRepository.update).toHaveBeenCalledWith(Number.MAX_SAFE_INTEGER, {
        updated_date: expect.any(Date),
        fk_user_id: 1,
        note_title: 'Updated Note',
      });
      expect(result).toEqual({ message: 'Updated' });
    });

    it('should handle database error', async () => {
      mockNotesRepository.findOne.mockResolvedValue({
        ...mockNote,
        topicCourseMapping: mockTopicMapping,
      });
      mockNotesRepository.update.mockRejectedValue(new Error('Database error'));
      await expect(service.update(1, updateNoteDto)).rejects.toThrow('Database error');
    });
  });

  describe('remove', () => {
    it('should delete a note successfully', async () => {
      mockNotesRepository.delete.mockResolvedValue({ affected: 1 });
      const result = await service.remove(1);

      expect(notesRepository.delete).toHaveBeenCalledWith(1);
      expect(result).toEqual({ message: 'Deleted' });
    });

    it('should throw NotFoundException if note not found', async () => {
      mockNotesRepository.delete.mockResolvedValue({ affected: 0 });
      await expect(service.remove(1)).rejects.toThrow(NotFoundException);
      expect(notesRepository.delete).toHaveBeenCalledWith(1);
    });

    it('should handle large noteId', async () => {
      mockNotesRepository.delete.mockResolvedValue({ affected: 1 });
      const result = await service.remove(Number.MAX_SAFE_INTEGER);

      expect(notesRepository.delete).toHaveBeenCalledWith(Number.MAX_SAFE_INTEGER);
      expect(result).toEqual({ message: 'Deleted' });
    });

    it('should handle database error', async () => {
      mockNotesRepository.delete.mockRejectedValue(new Error('Database error'));
      await expect(service.remove(1)).rejects.toThrow('Database error');
    });
  });

  describe('validateCourseTopicMapping', () => {
    it('should return mapping if found', async () => {
      mockTopicCourseMappingRepository.findOne.mockResolvedValue(mockTopicMapping);
      const result = await (service as any).validateCourseTopicMapping(1, 1);

      expect(topicCourseMappingRepository.findOne).toHaveBeenCalledWith({
        where: { fk_course_id: 1, fk_topic_id: 1 },
        relations: ['courseLookup', 'topicLookup'],
      });
      expect(result).toEqual(mockTopicMapping);
    });

    it('should throw BadRequestException if mapping not found', async () => {
      mockTopicCourseMappingRepository.findOne.mockResolvedValue(null);
      await expect((service as any).validateCourseTopicMapping(1, 1)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should handle large courseId and topicId', async () => {
      const largeMapping = {
        ...mockTopicMapping,
        fk_course_id: Number.MAX_SAFE_INTEGER,
        fk_topic_id: Number.MAX_SAFE_INTEGER,
      };
      mockTopicCourseMappingRepository.findOne.mockResolvedValue(largeMapping);
      const result = await (service as any).validateCourseTopicMapping(
        Number.MAX_SAFE_INTEGER,
        Number.MAX_SAFE_INTEGER,
      );

      expect(topicCourseMappingRepository.findOne).toHaveBeenCalledWith({
        where: {
          fk_course_id: Number.MAX_SAFE_INTEGER,
          fk_topic_id: Number.MAX_SAFE_INTEGER,
        },
        relations: ['courseLookup', 'topicLookup'],
      });
      expect(result).toEqual(largeMapping);
    });
  });

  describe('formatNoteResponse', () => {
    it('should format note response correctly', () => {
      const note = {
        ...mockNote,
        topicCourseMapping: mockTopicMapping,
      };
      const result = (service as any).formatNoteResponse(note);

      expect(result).toEqual({
        courseId: 1,
        courseName: 'Test Course',
        topicId: 1,
        topicName: 'Test Topic',
        noteDetails: {
          noteId: 1,
          noteTitle: 'Test Note',
          noteText: 'This is a test note',
        },
      });
    });

    it('should handle missing courseLookup', () => {
      const note = {
        ...mockNote,
        topicCourseMapping: { ...mockTopicMapping, courseLookup: null },
      };
      const result = (service as any).formatNoteResponse(note);

      expect(result).toEqual({
        courseId: 1,
        courseName: 'Unknown Course',
        topicId: 1,
        topicName: 'Test Topic',
        noteDetails: {
          noteId: 1,
          noteTitle: 'Test Note',
          noteText: 'This is a test note',
        },
      });
    });

    it('should handle missing topicLookup', () => {
      const note = {
        ...mockNote,
        topicCourseMapping: { ...mockTopicMapping, topicLookup: null },
      };
      const result = (service as any).formatNoteResponse(note);

      expect(result).toEqual({
        courseId: 1,
        courseName: 'Test Course',
        topicId: 1,
        topicName: 'Unknown Topic',
        noteDetails: {
          noteId: 1,
          noteTitle: 'Test Note',
          noteText: 'This is a test note',
        },
      });
    });
  });
});