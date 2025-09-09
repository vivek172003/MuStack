import { Module } from '@nestjs/common';
import { Question } from 'src/questions/entity/questions.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Options } from './entity/options.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Options, Question,UserDetails])],
  exports: [TypeOrmModule], // Export for use in other modules
})
export class OptionsModule {}
