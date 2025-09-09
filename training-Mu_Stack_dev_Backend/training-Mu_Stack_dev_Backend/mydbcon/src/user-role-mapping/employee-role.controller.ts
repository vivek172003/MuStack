import { Controller, Body, Patch, InternalServerErrorException, UseGuards, Req } from '@nestjs/common';
import { EmployeeRoleService } from './employee-role.service';
import { UpdateUserRoleMappingDto } from './dto/update-employee-role.dto';
import { AuthGuard } from 'src/auth/auth.guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';

@ApiTags("UserRole")
@ApiBearerAuth()
@UseGuards(AuthGuard,PermissionsGuard)
@Controller('employee-role')
export class EmployeeRoleController {
  constructor(private readonly employeeRoleService: EmployeeRoleService) {}

  @Permissions(78)
  @Patch()
  async update(@Req() request: any, @Body() updateDto: UpdateUserRoleMappingDto) {
    try {
      const userID=request.user.userID;
      return await this.employeeRoleService.update(updateDto,userID);
      } catch (error) {
        throw new InternalServerErrorException(error.message);
    }
  }
}