import { Module } from '@nestjs/common';
import { RolesController } from './roles.controller';
import { RolesService } from './roles.service';
import { RolesLookup } from './entity/roles.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoleFunction } from 'src/role-function-mapping/entity/role-function.entity';
import { Function } from 'src/function-lookup/entity/function.entity';
import { ValidationService } from 'src/validations/validation.service';

@Module({
  imports: [TypeOrmModule.forFeature([RolesLookup,RoleFunction,Function])],
  controllers: [RolesController],
  providers: [RolesService,ValidationService],
  exports: [RolesService]
})
export class RolesModule {}
