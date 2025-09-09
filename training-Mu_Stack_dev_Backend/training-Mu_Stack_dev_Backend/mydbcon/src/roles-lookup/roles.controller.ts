import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  InternalServerErrorException,
  UseGuards,
  Req,
  Patch
} from '@nestjs/common';
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dto/create-roles.dto';
import { UpdateRoleDto } from './dto/update-roles.dto';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from 'src/auth/auth.guard';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';

interface RoleIDDto {
  roleID: number;
}

@ApiTags("Roles")
@ApiBearerAuth()
@UseGuards(AuthGuard,PermissionsGuard)
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @ApiBody({
      schema: {
        type: 'object',
        required: ['roleName', 'functionIDs'],
        properties: {
          roleName: { type: 'string', example: "user" },
          functionIDs: { type: 'array', example: [1,2] },
        },
      },
    })
  @Permissions(18)
  @Post()
  async create(@Req() request: any,@Body() createRoleDto: CreateRoleDto) {
    try {
      const userID=request.user.userID
      return await this.rolesService.create(createRoleDto,userID);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  @Permissions(67)
  @Get()
  async findAll(@Req() request: any) {
    try {
      return await this.rolesService.findAll();
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  @ApiBody({
    schema: {
      type: 'object',
      required: [ 'roleID','roleName', 'functionIDs'],
      properties: {
        roleID : {type: 'number', example: 100},
        roleName: { type: 'string', example: "user" },
        functionIDs: { type: 'array', example: [1,2] },
      },
    },
  })
  @Permissions(16)
  @Put() 
  async update(
    @Req() request: any,
    @Body() updateRoleDto: UpdateRoleDto, // Updated type to use UpdateRoleDto
  ) {
    try {
      const userID = request.user.userID;
      // The roleID is now part of the updateRoleDto
      return await this.rolesService.update(updateRoleDto.roleID, updateRoleDto, userID);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }


  @ApiBody({
    schema: {
      type: 'object',
      required: ['roleID', 'comments'],
      properties: {
        roleID: { type: 'number', example: 1},
        comments: { type: 'text', example: "string" },
      },
    },
  })
  @Permissions(68)
  @Patch()
  async delete(@Req() request: any, @Body() updateRoleDto: UpdateRoleDto) {
    try {
      return await this.rolesService.delete(updateRoleDto.roleID, updateRoleDto.comments);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }
  
}
