import { Module } from '@nestjs/common';
import { RoleFunction } from './entity/role-function.entity';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([RoleFunction])]
})
export class RoleFunctionModule {}
