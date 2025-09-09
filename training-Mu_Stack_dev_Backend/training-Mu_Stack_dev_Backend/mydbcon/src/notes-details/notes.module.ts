import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotesController } from './notes.controller';
import { NotesService } from './notes.service';
import { NotesDetails } from './entity/notes.entity';
import { TopicCourseMapping } from '../topic_course_mapping/entity/topic_course_mapping.entity';
import { ValidationService } from 'src/validations/validation.service';

@Module({
  imports: [TypeOrmModule.forFeature([NotesDetails, TopicCourseMapping])],
  controllers: [NotesController],
  providers: [NotesService,ValidationService],
})
export class NotesModule {}