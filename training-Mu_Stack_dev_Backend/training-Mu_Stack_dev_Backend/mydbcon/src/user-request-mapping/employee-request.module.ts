import { Module } from '@nestjs/common';
import { EmployeeRequestService } from './employee-request.service';
import { EmployeeRequestController } from './employee-request.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserRequestMapping } from './entity/employee-request.entity';
import { RequestStatusLookup } from 'src/request-status-lookup/entity/employee-request-status.entity';
import { RolesLookup } from 'src/roles-lookup/entity/roles.entity';
import { UserRoleMapping } from 'src/user-role-mapping/entity/employee-role.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { ValidationService } from 'src/validations/validation.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserRequestMapping, 
      RequestStatusLookup, 
      RolesLookup,     
      UserRoleMapping,  
      UserDetails,
    ]),
  ],
  providers: [EmployeeRequestService,ValidationService],
  controllers: [EmployeeRequestController],
})
export class EmployeeRequestModule {}

