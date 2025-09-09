import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotesDetails } from './entity/notes.entity';
import { CreateNoteDto } from './dto/create-notes.dto';
import { UpdateNoteDto } from './dto/update-notes.dto';
import { TopicCourseMapping } from '../topic_course_mapping/entity/topic_course_mapping.entity';

@Injectable()
export class NotesService {
  constructor(
    @InjectRepository(NotesDetails)
    private readonly notesRepository: Repository<NotesDetails>,
    @InjectRepository(TopicCourseMapping)
    private readonly topicCourseMappingRepository: Repository<TopicCourseMapping>,
  ) {}

  // CREATE
  async create(userID: number, createNoteDto: CreateNoteDto) {
    // Validate courseId and topicId
    if (!createNoteDto.courseId || !createNoteDto.topicId) {
      throw new BadRequestException('courseId and topicId are required');
    }

    if (isNaN(Number(createNoteDto.courseId)) || isNaN(Number(createNoteDto.topicId))) {
      throw new BadRequestException('courseId and topicId must be valid numbers');
    }

    // Find the topic-course mapping
    const topicMapping = await this.topicCourseMappingRepository.findOne({
      where: {
        fk_course_id: Number(createNoteDto.courseId),
        fk_topic_id: Number(createNoteDto.topicId),
      },
      relations: ['courseLookup', 'topicLookup'],
    });

    if (!topicMapping) {
      throw new NotFoundException(
        `No mapping found for courseId ${createNoteDto.courseId} and topicId ${createNoteDto.topicId}`,
      );
    }

    // Create the note entity
    const newNote = this.notesRepository.create({
      fk_topic_course_mapping_id: topicMapping.pk_topic_course_mapping_id,
      fk_user_id: userID,
      note_title: createNoteDto.noteTitle,
      note_text: createNoteDto.noteText,
    });
    try {
    const savedNote = await this.notesRepository.save(newNote);

    // Return the desired response structure
    return {
      message: 'Note created successfully',
      responseBody: {
        courseId: topicMapping.fk_course_id,
        courseName: topicMapping.courseLookup?.course_title || 'Unknown Course',
        topics: {
          topicId: topicMapping.fk_topic_id,
          topicName: topicMapping.topicLookup?.topic_name || 'Unknown Topic',
          noteDetails: {
            noteId: savedNote.pk_note_id,
            noteTitle: savedNote.note_title,
            noteText: savedNote.note_text,
          },
        },
      },
    };
  } catch (error) {
    throw new BadRequestException('Failed to save note due to database error');
  }
  }


  // GET NOTES BY ID
  async findOne(noteId: number) {
    const note = await this.notesRepository.findOne({
      where: { pk_note_id: noteId },
      relations: [
        'topicCourseMapping',
        'topicCourseMapping.courseLookup',
        'topicCourseMapping.topicLookup',
      ],
    });

    if (!note) {
      throw new NotFoundException(`Note with ID ${noteId} not found`);
    }

    return {
      message: 'Success',
      responseBody: [this.formatNoteResponse(note)],
    };
  }

  // GET NOTES BY COURSE
  async findByCourse(userId: number, courseId: number) {
    const notes = await this.notesRepository
      .createQueryBuilder('note')
      .innerJoinAndSelect('note.topicCourseMapping', 'mapping')
      .innerJoinAndSelect('mapping.courseLookup', 'course')
      .leftJoinAndSelect('mapping.topicLookup', 'topic')
      .where('note.fk_user_id = :userId', { userId })
      .andWhere('mapping.fk_course_id = :courseId', { courseId })
      .orderBy('note.pk_note_id', 'DESC')
      .getMany();

      if (!notes || notes.length === 0) {
        return {
          message: `No notes created for this particular course`
        };
      }

    const topicMap = new Map<number, any>();
    for (const note of notes) {
      const topicId = note.topicCourseMapping.fk_topic_id;
      if (!topicMap.has(topicId)) {
        topicMap.set(topicId, {
          topicId,
          topicName: note.topicCourseMapping.topicLookup?.topic_name || 'Unknown Topic',
          noteDetails: [],
        });
      }
      topicMap.get(topicId).noteDetails.push({
        noteId: note.pk_note_id,
        noteTitle: note.note_title,
        noteText: note.note_text,
      });
    }

    const topics = Array.from(topicMap.values());

    const response = [
      {
        courseId,
        courseName: notes[0]?.topicCourseMapping.courseLookup?.course_title || 'Unknown Course',
        topics,
      },
    ];

    return {
      message: 'Success',
      responseBody: response,
    };
  }

  // GET NOTES BY COURSE AND TOPIC
  async findByCourseAndTopic(userId: number, courseId: number, topicId: number) {
    const mapping = await this.validateCourseTopicMapping(courseId, topicId);

    const notes = await this.notesRepository.find({
      where: {
        fk_user_id: userId,
        fk_topic_course_mapping_id: mapping.pk_topic_course_mapping_id,
      },
      relations: [
        'topicCourseMapping',
        'topicCourseMapping.courseLookup',
        'topicCourseMapping.topicLookup',
      ],
      order: { pk_note_id: 'DESC' },
    });

    return {
      message: 'Success',
      responseBody: (() => {
        const courseMap = new Map<number, any>();
        for (const note of notes) {
          const courseId = note.topicCourseMapping.fk_course_id;
          const topicId = note.topicCourseMapping.fk_topic_id;
          if (!courseMap.has(courseId)) {
            courseMap.set(courseId, {
              courseId,
              courseName: note.topicCourseMapping.courseLookup?.course_title || 'Unknown Course',
              topics: new Map<number, any>(),
            });
          }
          const course = courseMap.get(courseId);
          if (!course.topics.has(topicId)) {
            course.topics.set(topicId, {
              topicId,
              topicName: note.topicCourseMapping.topicLookup?.topic_name || 'Unknown Topic',
              noteDetails: [],
            });
          }
          course.topics.get(topicId).noteDetails.push({
            noteId: note.pk_note_id,
            noteTitle: note.note_title,
            noteText: note.note_text,
          });
        }
        return Array.from(courseMap.values()).map(course => ({
          ...course,
          topics: Array.from(course.topics.values()),
        }));
      })(),
    };
  }

  // UPDATE
  async update(userID: number, updateNoteDto: UpdateNoteDto) {
    const note = await this.notesRepository.findOne({
      where: { pk_note_id: updateNoteDto.noteId },
      relations: ['topicCourseMapping'],
    });

    if (!note) {
      throw new NotFoundException(`Note with ID ${updateNoteDto.noteId} not found`);
    }

    const updateData: Partial<NotesDetails> = {
      updated_date: new Date(),
    };

    if (userID !== undefined) {
      updateData.fk_user_id = userID;
    }

    if (updateNoteDto.noteTitle !== undefined) {
      updateData.note_title = updateNoteDto.noteTitle;
    }

    if (updateNoteDto.noteText !== undefined) {
      updateData.note_text = updateNoteDto.noteText;
    }

    await this.notesRepository.update(updateNoteDto.noteId, updateData);

    return {
      message: 'Updated',
    };
  }

  // DELETE
  async remove(noteId: number) {
    const result = await this.notesRepository.delete(noteId);
    if (result.affected === 0) {
      throw new NotFoundException(`Note with ID ${noteId} not found`);
    }

    return {
      message: 'Deleted',
    };
  }

  // HELPER METHODS
  private async validateCourseTopicMapping(courseId: number, topicId: number) {
    const mapping = await this.topicCourseMappingRepository.findOne({
      where: { fk_course_id: courseId, fk_topic_id: topicId },
      relations: ['courseLookup', 'topicLookup'],
    });

    if (!mapping) {
      throw new BadRequestException(
        'No mapping found for this course and topic combination',
      );
    }

    return mapping;
  }

  private formatNoteResponse(note: NotesDetails) {
    return {
      courseId: note.topicCourseMapping?.fk_course_id,
      courseName: note.topicCourseMapping?.courseLookup?.course_title || 'Unknown Course',
      topicId: note.topicCourseMapping?.fk_topic_id,
      topicName: note.topicCourseMapping?.topicLookup?.topic_name || 'Unknown Topic',
      noteDetails: {
        noteId: note.pk_note_id,
        noteTitle: note.note_title,
        noteText: note.note_text,
      },
    };
  }
}