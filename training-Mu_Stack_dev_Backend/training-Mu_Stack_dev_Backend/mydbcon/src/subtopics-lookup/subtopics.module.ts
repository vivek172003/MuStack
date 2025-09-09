import { Module } from '@nestjs/common';
import { Subtopic } from './entity/subtopics.entity';
import { TopicLookup } from 'src/topics-lookup/entity/topics.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Subtopic, TopicLookup,UserDetails])],
})
export class SubtopicsModule {}