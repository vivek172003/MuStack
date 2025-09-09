import { Test, TestingModule } from '@nestjs/testing';
import { NotesController } from './notes.controller';
import { NotesService } from './notes.service';
import { ValidationService } from '../validations/validation.service';
import { CreateNoteDto } from './dto/create-notes.dto';
import { UpdateNoteDto } from './dto/update-notes.dto';
import { BadRequestException, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { PermissionsGuard } from '../auth/permissions.guard';

describe('NotesController', () => {
  let controller: NotesController;
  let notesService: NotesService;
  let validationService: ValidationService;

  const mockNotesService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    findByCourse: jest.fn(),
    findByCourseAndTopic: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  const mockValidationService = {
    validateForumText: jest.fn(),
    validateForumText1: jest.fn(),
  };

  const mockRequest = {
    user: { userID: '1' },
  };

  const mockAuthGuard = {
    canActivate: jest.fn(() => true),
  };

  const mockPermissionsGuard = {
    canActivate: jest.fn(() => true),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotesController],
      providers: [
        {
          provide: NotesService,
          useValue: mockNotesService,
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

    controller = module.get<NotesController>(NotesController);
    notesService = module.get<NotesService>(NotesService);
    validationService = module.get<ValidationService>(ValidationService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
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
      mockValidationService.validateForumText1.mockReturnValue({ valid: true });
      mockValidationService.validateForumText.mockReturnValue({ valid: true });
      const serviceResponse = {
        message: 'Note created successfully',
        responseBody: {
          courseId: 1,
          courseName: 'Test Course',
          topics: [
            {
              topicId: 1,
              topicName: 'Test Topic',
              noteDetails: [
                { noteId: 1, noteTitle: 'Test Note', noteText: 'This is a test note' },
              ],
            },
          ],
        },
      };
      mockNotesService.create.mockResolvedValue(serviceResponse);
    
      const result = await controller.create(mockRequest, createNoteDto);
    
      expect(validationService.validateForumText1).toHaveBeenCalledWith('Test Note');
      expect(validationService.validateForumText).toHaveBeenCalledWith('This is a test note');
      expect(notesService.create).toHaveBeenCalledWith('1', createNoteDto);
      expect(result).toEqual(serviceResponse);
    });
 
    it('should throw BadRequestException if courseId is missing', async () => {
      const invalidDto = { ...createNoteDto, courseId: undefined } as any;

      await expect(controller.create(mockRequest, invalidDto)).rejects.toThrow(BadRequestException);
      await expect(controller.create(mockRequest, invalidDto)).rejects.toThrow('courseId and topicId are required');
    });

    it('should throw BadRequestException if topicId is missing', async () => {
      const invalidDto = { ...createNoteDto, topicId: undefined } as any;

      await expect(controller.create(mockRequest, invalidDto)).rejects.toThrow(BadRequestException);
      await expect(controller.create(mockRequest, invalidDto)).rejects.toThrow('courseId and topicId are required');
    });

    it('should throw BadRequestException if noteTitle is invalid', async () => {
      mockValidationService.validateForumText1.mockReturnValue({ valid: false, message: 'Invalid title format' });

      await expect(controller.create(mockRequest, createNoteDto)).rejects.toThrow(BadRequestException);
      await expect(controller.create(mockRequest, createNoteDto)).rejects.toThrow('Invalid title format');
    });

    it('should throw BadRequestException if noteText is invalid', async () => {
      mockValidationService.validateForumText1.mockReturnValue({ valid: true });
      mockValidationService.validateForumText.mockReturnValue({ valid: false, message: 'Invalid text format' });

      await expect(controller.create(mockRequest, createNoteDto)).rejects.toThrow(BadRequestException);
      await expect(controller.create(mockRequest, createNoteDto)).rejects.toThrow('Invalid text format');
    });

    it('should throw InternalServerErrorException if service throws an error', async () => {
      mockValidationService.validateForumText1.mockReturnValue({ valid: true });
      mockValidationService.validateForumText.mockReturnValue({ valid: true });
      mockNotesService.create.mockRejectedValue(new Error('Service error'));

      await expect(controller.create(mockRequest, createNoteDto)).rejects.toThrow(InternalServerErrorException);
      await expect(controller.create(mockRequest, createNoteDto)).rejects.toThrow('Failed to create note');
    });

    it('should handle large courseId and topicId', async () => {
      const largeNumberDto = {
        ...createNoteDto,
        courseId: Number.MAX_SAFE_INTEGER,
        topicId: Number.MAX_SAFE_INTEGER,
      };
      mockValidationService.validateForumText1.mockReturnValue({ valid: true });
      mockValidationService.validateForumText.mockReturnValue({ valid: true });
      const serviceResponse = {
        message: 'Note created successfully',
        responseBody: {
          courseId: Number.MAX_SAFE_INTEGER,
          courseName: 'Test Course',
          topics: [
            {
              topicId: Number.MAX_SAFE_INTEGER,
              topicName: 'Test Topic',
              noteDetails: [
                { noteId: 1, noteTitle: 'Test Note', noteText: 'This is a test note' },
              ],
            },
          ],
        },
      };
      mockNotesService.create.mockResolvedValue(serviceResponse);
    
      const result = await controller.create(mockRequest, largeNumberDto);
    
      expect(notesService.create).toHaveBeenCalledWith('1', largeNumberDto);
      expect(result).toEqual(serviceResponse);
    });

    it('should handle empty comments field', async () => {
      const noCommentsDto = { ...createNoteDto, comments: undefined };
      mockValidationService.validateForumText1.mockReturnValue({ valid: true });
      mockValidationService.validateForumText.mockReturnValue({ valid: true });
      const serviceResponse = {
        message: 'Note created successfully',
        responseBody: {
          courseId: 1,
          courseName: 'Test Course',
          topics: [
            {
              topicId: 1,
              topicName: 'Test Topic',
              noteDetails: [
                { noteId: 1, noteTitle: 'Test Note', noteText: 'This is a test note' },
              ],
            },
          ],
        },
      };
      mockNotesService.create.mockResolvedValue(serviceResponse);
    
      const result = await controller.create(mockRequest, noCommentsDto);
    
      expect(notesService.create).toHaveBeenCalledWith('1', noCommentsDto);
      expect(result).toEqual(serviceResponse);
    });
  });

  describe('getNotes', () => {


    it('should get note by noteId', async () => {
      const serviceResponse = {
        message: 'Success',
        responseBody: [
          {
            courseId: 1,
            courseName: 'Test Course',
            topicId: 1,
            topicName: 'Test Topic',
            noteDetails: { noteId: 1, noteTitle: 'Test Note', noteText: 'This is a test note' },
          },
        ],
      };
      mockNotesService.findOne.mockResolvedValue(serviceResponse);

      const result = await controller.getNotes(mockRequest, undefined, undefined, '1');

      expect(notesService.findOne).toHaveBeenCalledWith(1);
      expect(result).toEqual(serviceResponse);
    });

    it('should get notes by courseId and topicId', async () => {
      const serviceResponse = {
        message: 'Success',
        responseBody: [
          {
            courseId: 1,
            courseName: 'Test Course',
            topicId: 1,
            topicName: 'Test Topic',
            noteDetails: { noteId: 1, noteTitle: 'Test Note', noteText: 'This is a test note' },
          },
        ],
      };
      mockNotesService.findByCourseAndTopic.mockResolvedValue(serviceResponse);

      const result = await controller.getNotes(mockRequest, '1', '1');

      expect(notesService.findByCourseAndTopic).toHaveBeenCalledWith(1, 1, 1);
      expect(result).toEqual(serviceResponse);
    });

    it('should get notes by courseId', async () => {
      const serviceResponse = {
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
                  { noteId: 1, noteTitle: 'Test Note', noteText: 'This is a test note' },
                ],
              },
            ],
          },
        ],
      };
      mockNotesService.findByCourse.mockResolvedValue(serviceResponse);

      const result = await controller.getNotes(mockRequest, '1');

      expect(notesService.findByCourse).toHaveBeenCalledWith(1, 1);
      expect(result).toEqual(serviceResponse);
    });

    it('should throw BadRequestException for invalid userId', async () => {
      const invalidRequest = { user: { userID: 'invalid' } };

      await expect(controller.getNotes(invalidRequest)).rejects.toThrow(BadRequestException);
      await expect(controller.getNotes(invalidRequest)).rejects.toThrow('Invalid userId parameter');
    });

    it('should throw BadRequestException for invalid noteId', async () => {
      await expect(controller.getNotes(mockRequest, undefined, undefined, 'invalid')).rejects.toThrow(BadRequestException);
      await expect(controller.getNotes(mockRequest, undefined, undefined, 'invalid')).rejects.toThrow('Invalid noteId parameter');
    });

    it('should throw BadRequestException for invalid courseId', async () => {
      await expect(controller.getNotes(mockRequest, 'invalid')).rejects.toThrow(BadRequestException);
      await expect(controller.getNotes(mockRequest, 'invalid')).rejects.toThrow('Invalid courseId parameter');
    });

    it('should throw BadRequestException for invalid courseId and topicId', async () => {
      await expect(controller.getNotes(mockRequest, 'invalid', '1')).rejects.toThrow(BadRequestException);
      await expect(controller.getNotes(mockRequest, 'invalid', '1')).rejects.toThrow('Invalid courseId or topicId parameters');
    });


    it('should handle service NotFoundException', async () => {
      mockNotesService.findOne.mockRejectedValue(new NotFoundException('Note with ID 1 not found'));

      await expect(controller.getNotes(mockRequest, undefined, undefined, '1')).rejects.toThrow(NotFoundException);
      await expect(controller.getNotes(mockRequest, undefined, undefined, '1')).rejects.toThrow('Note with ID 1 not found');
    });
  });

  describe('updateNote', () => {
    const updateNoteDto: UpdateNoteDto = {
      noteId: 1,
      noteTitle: 'Updated Note',
      noteText: 'This is an updated note',
    };

    it('should update a note successfully', async () => {
      mockValidationService.validateForumText1.mockReturnValue({ valid: true });
      mockValidationService.validateForumText.mockReturnValue({ valid: true });
      const serviceResponse = { message: 'Updated' };
      mockNotesService.update.mockResolvedValue(serviceResponse);

      const result = await controller.updateNote(mockRequest, updateNoteDto);

      expect(validationService.validateForumText1).toHaveBeenCalledWith('Updated Note');
      expect(validationService.validateForumText).toHaveBeenCalledWith('This is an updated note');
      expect(notesService.update).toHaveBeenCalledWith('1', updateNoteDto);
      expect(result).toEqual(serviceResponse);
    });

    it('should return message if no fields are updated', async () => {
      const emptyUpdateDto: UpdateNoteDto = { noteId: 1 };

      const result = await controller.updateNote(mockRequest, emptyUpdateDto);

      expect(result).toEqual({ message: 'Nothing was updated in noteTitle or noteText' });
      expect(notesService.update).not.toHaveBeenCalled();
    });

    it('should update only noteTitle successfully', async () => {
      const partialUpdateDto: UpdateNoteDto = { noteId: 1, noteTitle: 'Updated Note' };
      mockValidationService.validateForumText1.mockReturnValue({ valid: true });
      const serviceResponse = { message: 'Updated' };
      mockNotesService.update.mockResolvedValue(serviceResponse);

      const result = await controller.updateNote(mockRequest, partialUpdateDto);

      expect(validationService.validateForumText1).toHaveBeenCalledWith('Updated Note');
      expect(validationService.validateForumText).not.toHaveBeenCalled();
      expect(notesService.update).toHaveBeenCalledWith('1', partialUpdateDto);
      expect(result).toEqual(serviceResponse);
    });

    it('should update only noteText successfully', async () => {
      const partialUpdateDto: UpdateNoteDto = { noteId: 1, noteText: 'Updated Text' };
      mockValidationService.validateForumText.mockReturnValue({ valid: true });
      const serviceResponse = { message: 'Updated' };
      mockNotesService.update.mockResolvedValue(serviceResponse);

      const result = await controller.updateNote(mockRequest, partialUpdateDto);

      expect(validationService.validateForumText).toHaveBeenCalledWith('Updated Text');
      expect(validationService.validateForumText1).not.toHaveBeenCalled();
      expect(notesService.update).toHaveBeenCalledWith('1', partialUpdateDto);
      expect(result).toEqual(serviceResponse);
    });

    it('should throw BadRequestException if noteTitle is invalid', async () => {
      mockValidationService.validateForumText1.mockReturnValue({ valid: false, message: 'Invalid title format' });
      mockValidationService.validateForumText.mockReturnValue({ valid: true });

      await expect(controller.updateNote(mockRequest, updateNoteDto)).rejects.toThrow(BadRequestException);
      await expect(controller.updateNote(mockRequest, updateNoteDto)).rejects.toThrow('Invalid title format');
    });

    it('should throw BadRequestException if noteText is invalid', async () => {
      mockValidationService.validateForumText1.mockReturnValue({ valid: true });
      mockValidationService.validateForumText.mockReturnValue({ valid: false, message: 'Invalid text format' });

      await expect(controller.updateNote(mockRequest, updateNoteDto)).rejects.toThrow(BadRequestException);
      await expect(controller.updateNote(mockRequest, updateNoteDto)).rejects.toThrow('Invalid text format');
    });

    it('should throw InternalServerErrorException if service throws an error', async () => {
      mockValidationService.validateForumText1.mockReturnValue({ valid: true });
      mockValidationService.validateForumText.mockReturnValue({ valid: true });
      mockNotesService.update.mockRejectedValue(new Error('Service error'));

      await expect(controller.updateNote(mockRequest, updateNoteDto)).rejects.toThrow(InternalServerErrorException);
      await expect(controller.updateNote(mockRequest, updateNoteDto)).rejects.toThrow('Failed to update note');
    });

    it('should handle service NotFoundException', async () => {
      mockValidationService.validateForumText1.mockReturnValue({ valid: true });
      mockValidationService.validateForumText.mockReturnValue({ valid: true });
      mockNotesService.update.mockRejectedValue(new NotFoundException('Note with ID 1 not found'));

      await expect(controller.updateNote(mockRequest, updateNoteDto)).rejects.toThrow(NotFoundException);
      await expect(controller.updateNote(mockRequest, updateNoteDto)).rejects.toThrow('Note with ID 1 not found');
    });

    it('should handle large noteId', async () => {
      const largeNumberDto: UpdateNoteDto = { noteId: Number.MAX_SAFE_INTEGER, noteTitle: 'Updated Note' };
      mockValidationService.validateForumText1.mockReturnValue({ valid: true });
      const serviceResponse = { message: 'Updated' };
      mockNotesService.update.mockResolvedValue(serviceResponse);

      const result = await controller.updateNote(mockRequest, largeNumberDto);

      expect(notesService.update).toHaveBeenCalledWith('1', largeNumberDto);
      expect(result).toEqual(serviceResponse);
    });
  });


});