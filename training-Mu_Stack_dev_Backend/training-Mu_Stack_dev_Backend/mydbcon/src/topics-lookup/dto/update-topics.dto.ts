import { PartialType } from '@nestjs/mapped-types';
import { CreateTopicDto } from './create-topics.dto';

export class UpdateTopicDto extends PartialType(CreateTopicDto) {}