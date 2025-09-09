import {
  Controller,
  Get,
  Body,
  Req,
  ParseIntPipe,
  Patch,
  InternalServerErrorException,
  UseGuards,
  NotFoundException,
  Query,
  DefaultValuePipe,
  Post

} from '@nestjs/common';
import { EmployeeService } from './employee.service';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { ApiBearerAuth, ApiBody, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from 'src/auth/auth.guard';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';

@ApiTags("Users")
@ApiBearerAuth()
@Controller('employee')
export class EmployeeController {
  constructor(private readonly employeeService: EmployeeService) {}


  @UseGuards(AuthGuard,PermissionsGuard)
  @ApiQuery({ name: 'statusType', required: false, type: Boolean})
  @ApiQuery({ name: 'roleType', required: false, type: Number})
  @ApiQuery({ name: 'name', required: false, type: String})
  @ApiQuery({ name: 'employeeID', required: false, type: String})
  @Permissions(71)
  @Get()
  async findAll(
    @Req() request: any,
    @Query('roleType') roleType?: number,
    @Query('statusType') statusType?: string,
    @Query('name') name?: string,
    @Query('employeeID') employeeID?: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number = 1,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number = 10
  ) {
    try {
      const isSearching = !!(name || employeeID);
      const isFilteringByRole = !!roleType;
      const isFilteringByStatus = !!statusType;

      if (isFilteringByRole && isFilteringByStatus) {
        const status = this.getStatusFromType(statusType);
        return this.getFilteredUsersByRoleAndStatus(roleType, status, page, limit);
      }

      if (isFilteringByRole) {
        return this.employeeService.filterByRole(roleType, page, limit);
      }

      if (isFilteringByStatus) {
        const status = this.getStatusFromType(statusType);
        return this.employeeService.filterByStatus(status, page, limit);
      }

      if (isSearching) {
        return this.employeeService.searchUsers({
          name,
          employeeID,
          page,
          limit
        });
      }

      return this.employeeService.findAll(page, limit);
    } catch (error) {
      console.error(error);
      throw error;
    }
  }
  private getStatusFromType(statusType?: string): boolean | undefined {
    if (statusType === 'Active') return true;
    if (statusType === 'Inactive') return false;
    return undefined;
  }

  private async getFilteredUsersByRoleAndStatus(
    roleType: number,
    status: boolean | undefined,
    page: number,
    limit: number
  ) {
    const [userByRoles, userByStatus] = await Promise.all([
      this.employeeService.filterByRole(roleType, page, limit),
      this.employeeService.filterByStatus(status, page, limit),
    ]);

    const userIDsWithStatus = new Set(userByStatus.responseBody.map(user => user.userID));
    const commonUsers = userByRoles.responseBody.filter(user => userIDsWithStatus.has(user.userID));

    return {
      statusMessage: 'Success',
      responseBody: commonUsers,
      pagination: {
        totalCount: commonUsers.length,
        currentPage: page,
        pageSize: limit,
        totalPages: Math.ceil(commonUsers.length / limit)
      }
    };
  }


  @ApiBody({
    schema: {
      type: 'object',
      required: ['email', 'password', 'newPassword'],
      properties: {
        email: { type: 'string', example: 'iron@mu-sigma.com' },
        password: { type: 'string', example: 'Password@10' },
        newPassword: { type: 'string', example: 'Password@10' },
      },
    },
  })
  @Post('change-password')
  async changePassword(@Body() body: UpdateEmployeeDto) {
    try{
      const result = await this.employeeService.changePassword(body);
      return result;
    }
    catch(error){
      console.error(error)
      throw error;
    }
  }



  @ApiBody({
    schema: {
      type: 'object',
      required: ['userID', 'comments'],
      properties: {
        userID: { type: 'number', example: 1 },
        comments: { type: 'string', example: 'Demo Comment' },
      },
    },
  })
  @UseGuards(AuthGuard,PermissionsGuard)
  @Permissions(72)
  @Patch('/status')
  async toggleStatus(@Req() request: any, @Body() dto: UpdateEmployeeDto) {
    try {
      const updatedByUserID = request.user?.userID;
      if (dto.userID === undefined || dto.userID === null) {
        throw new NotFoundException('User ID not found in request body');
      }

      return await this.employeeService.toggleStatus(dto.userID,updatedByUserID, dto.comments);
    } catch (error) {
      console.error(error)
      throw new InternalServerErrorException(error.message);
    }
  }


@UseGuards(AuthGuard,PermissionsGuard)  
@ApiQuery({ name: 'name', required: false, type: String})
@ApiQuery({ name: 'employeeID', required: false, type: String})
@Permissions(73)
@Get('search')
async searchUsers(
  @Query('name') name?: string,
  // @Query('userID') userID?: number,
  @Query('employeeID') employeeID?: string,
  // @Query('role') role?: string,
  @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number = 1,
  @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number = 10
) {
  try{
    const result = await this.employeeService.searchUsers({
      name,
      // userID,
      employeeID,
      // role,
      page,
      limit
    });
    return result;
  }catch(error){
    console.error(error)
    throw error;
  }
  
}


}
