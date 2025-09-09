import { Module } from '@nestjs/common';
import { EmployeeController } from './employee.controller';
import { EmployeeService } from './employee.service';
import { UserDetails } from './entity/employee.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RolesLookup } from 'src/roles-lookup/entity/roles.entity';
import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule } from '@nestjs/config';


@Module({
  imports : [ConfigModule,TypeOrmModule.forFeature([UserDetails,RolesLookup]),CacheModule.register(),],
  controllers: [EmployeeController],
  providers: [EmployeeService],
  exports: [EmployeeService]
})
export class EmployeeModule {}
