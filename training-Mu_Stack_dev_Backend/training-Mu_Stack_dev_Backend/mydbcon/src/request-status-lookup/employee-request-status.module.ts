import { Module } from '@nestjs/common';
import { RequestStatusLookup } from './entity/employee-request-status.entity';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([RequestStatusLookup])]
})
export class EmployeeRequestStatusModule {}
