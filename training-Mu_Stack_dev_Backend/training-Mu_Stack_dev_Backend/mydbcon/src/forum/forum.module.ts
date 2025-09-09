import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Forum } from './entity/forum.entity';
import { ForumService } from './forum.service';
import { ForumController } from './forum.controller';
import { UserDetails } from '../user-details/entity/employee.entity';
import { CoursesLookup } from '../courses-lookup/entity/courses.entity';
import { ForumReply } from '../forum-replies/entity/forum-replies.entity';
import { ValidationService } from 'src/validations/validation.service';
import { ForumUtils } from './forum.utils';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Forum,
      UserDetails,
      CoursesLookup,
      ForumReply
    ])
  ],
  controllers: [ForumController],
  providers: [ForumService,ValidationService,ForumUtils],
})
export class ForumModule {}
 