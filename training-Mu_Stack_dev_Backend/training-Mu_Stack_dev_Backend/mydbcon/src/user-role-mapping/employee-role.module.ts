import { Module } from '@nestjs/common';
import { EmployeeRoleController } from './employee-role.controller';
import { EmployeeRoleService } from './employee-role.service';
import { UserRoleMapping } from './entity/employee-role.entity';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([UserRoleMapping])],
  controllers: [EmployeeRoleController],
  providers: [EmployeeRoleService]
})
export class EmployeeRoleModule {}
