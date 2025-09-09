import { Controller, Get, Post, Body, Delete, Put, Query, BadRequestException, UseGuards, Req, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { NotesService } from './notes.service';
import { CreateNoteDto } from './dto/create-notes.dto';
import { UpdateNoteDto } from './dto/update-notes.dto';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from 'src/auth/auth.guard';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';
import { ValidationService } from 'src/validations/validation.service';

@ApiTags("Notes")
@ApiBearerAuth()
@UseGuards(AuthGuard, PermissionsGuard)
@Controller('notes')
export class NotesController {
  constructor(
    private readonly notesService: NotesService,
    private readonly validationService: ValidationService
  ) {}

  @Permissions(25)
  @Post()
  async create(@Req() request: any, @Body() createNoteDto: CreateNoteDto) {
    try {
      const userID = request.user.userID;
  
      // 1. Validate courseId and topicId presence
      if (!createNoteDto.courseId || !createNoteDto.topicId) {
        throw new BadRequestException('courseId and topicId are required');
      }
  
      const titleValidation = this.validationService.validateForumText1(createNoteDto.noteTitle);
      if (createNoteDto.noteTitle && !titleValidation.valid) {
        throw new BadRequestException(titleValidation.message ?? 'Invalid noteTitle');
      }

      const textValidation = this.validationService.validateForumText(createNoteDto.noteText);
      if (createNoteDto.noteText && !textValidation.valid) {
        throw new BadRequestException(textValidation.message ?? 'Invalid noteText');
      }
  
      // 5. All validations passed, now call service
      return await this.notesService.create(userID, createNoteDto);
    } catch (error) {
      console.error('Error in create note:', error);
      throw error instanceof BadRequestException ? error : new InternalServerErrorException('Failed to create note');
    }
  }  

  @Permissions(54)
  @Get()
  @ApiQuery({ name: 'courseId', type: Number, required: true })
  @ApiQuery({ name: 'topicId', type: Number, required: false })
  @ApiQuery({ name: 'noteId', type: Number, required: false })
  async getNotes(
    @Req() request: any,
    @Query('courseId') courseId?: string,
    @Query('topicId') topicId?: string,
    @Query('noteId') noteId?: string,
  ) {
    const userID = request.user.userID;
    const parsedUserId = parseInt(userID, 10);
    if (isNaN(parsedUserId)) {
      throw new BadRequestException('Invalid userId parameter');
    }

    if (noteId) {
      const parsedNoteId = parseInt(noteId, 10);
      if (isNaN(parsedNoteId)) {
        throw new BadRequestException('Invalid noteId parameter');
      }
      return this.notesService.findOne(parsedNoteId);
    }

    if (courseId && topicId) {
      const parsedCourseId = parseInt(courseId, 10);
      const parsedTopicId = parseInt(topicId, 10);
      if (isNaN(parsedCourseId) || isNaN(parsedTopicId)) {
        throw new BadRequestException('Invalid courseId or topicId parameters');
      }
      return this.notesService.findByCourseAndTopic(parsedUserId, parsedCourseId, parsedTopicId);
    }

    if (courseId) {
      const parsedCourseId = parseInt(courseId, 10);
      if (isNaN(parsedCourseId)) {
        throw new BadRequestException('Invalid courseId parameter');
      }
      return this.notesService.findByCourse(parsedUserId, parsedCourseId);
    }

    
  }

  @Permissions(55)
  @Put()
  async updateNote(@Req() request: any, @Body() updateNoteDto: UpdateNoteDto) {
    try {
      const userID = request.user.userID;


      let isUpdated = false;


      if (updateNoteDto.noteTitle !== undefined) {
        const noteTitleValidation = this.validationService.validateForumText1(updateNoteDto.noteTitle);
        if (!noteTitleValidation.valid) {
          throw new BadRequestException(noteTitleValidation.message ?? 'Invalid noteTitle');
        }
        isUpdated = true;
      }

      // 3. Validate noteText (if present)
      if (updateNoteDto.noteText !== undefined) {
        const noteTextValidation = this.validationService.validateForumText(updateNoteDto.noteText);
        if (!noteTextValidation.valid) {
          throw new BadRequestException(noteTextValidation.message ?? 'Invalid noteText');
        }
        isUpdated = true;
      }

     
      if (!isUpdated) {
        return {
          message: "Nothing was updated in noteTitle or noteText"
        };
      }

      // 5. All validations passed, now call the service to update the note
      return await this.notesService.update(userID, updateNoteDto);
    } catch (error) {
      console.error('Error in update note:', error);
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update note');
    }
  }

  @Permissions(56)
  @Delete()
  remove( @Query('noteId') noteId: string) {
    const parsedNoteId = parseInt(noteId, 10);
    if (isNaN(parsedNoteId)) {
      throw new BadRequestException('Invalid noteId parameter');
    }
    return this.notesService.remove(parsedNoteId);
  }
}