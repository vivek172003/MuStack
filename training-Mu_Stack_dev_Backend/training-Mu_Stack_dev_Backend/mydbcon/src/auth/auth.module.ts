import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { EmployeeModule } from 'src/user-details/employee.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { UserRoleMapping } from 'src/user-role-mapping/entity/employee-role.entity';
import { RolesLookup } from 'src/roles-lookup/entity/roles.entity';
import { JwtModule } from '@nestjs/jwt';
import { JWT_SECRET } from './secret-key';
import { RoleFunctionModule } from 'src/role-function-mapping/role-function.module';
import { RolesModule } from 'src/roles-lookup/roles.module';
import { ConfigModule } from '@nestjs/config';
import { ValidationModule } from 'src/validations/validation.module';

@Module({
  imports : [ ConfigModule,
    TypeOrmModule.forFeature([UserDetails,UserRoleMapping,RolesLookup]),
    EmployeeModule,RoleFunctionModule,RolesModule, ValidationModule,
    JwtModule.register({global:true,secret:JWT_SECRET,signOptions:{expiresIn: '1d'}})],
  providers: [AuthService],
  controllers: [AuthController],
})
export class AuthModule {}
