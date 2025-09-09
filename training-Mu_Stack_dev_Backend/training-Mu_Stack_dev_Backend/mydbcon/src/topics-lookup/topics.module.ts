import { Module } from '@nestjs/common';
import { TopicsController } from './topics.controller';
import { TopicsService } from './topics.service';
import { TopicLookup } from './entity/topics.entity';
import { CoursesLookup } from 'src/courses-lookup/entity/courses.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Module({
  imports: [TypeOrmModule.forFeature([TopicLookup, CoursesLookup,UserDetails])],
  controllers: [TopicsController],
  providers: [TopicsService]
})
export class TopicsModule {}
