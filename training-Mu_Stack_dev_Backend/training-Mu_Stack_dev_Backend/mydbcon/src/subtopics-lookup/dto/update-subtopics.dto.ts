import { PartialType } from '@nestjs/mapped-types';
import { CreateSubtopicDto } from './create-subtopics.dto';

export class UpdateSubtopicDto extends PartialType(CreateSubtopicDto) {}