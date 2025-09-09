import { Module } from '@nestjs/common';
import { UserTopicMapping } from './entity/employee-topic-map.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { TopicLookup } from 'src/topics-lookup/entity/topics.entity';
import { NotesDetails } from 'src/notes-details/entity/notes.entity';


@Module({
  imports: [TypeOrmModule.forFeature([UserTopicMapping, UserDetails, TopicLookup, NotesDetails])],
})
export class EmployeeTopicMapModule {}
