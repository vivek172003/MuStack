import { Controller, Get, UseGuards } from '@nestjs/common';
import { FunctionService } from './function.service';
import { AuthGuard } from 'src/auth/auth.guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';

@ApiTags("Functionalities")
@ApiBearerAuth()
@UseGuards(AuthGuard,PermissionsGuard)
@Controller('functionalities')
export class FunctionController {
  constructor(private readonly functionsService: FunctionService) {}

  @Permissions(52)
  @Get()
  async findAll() {
    
    try{
      return await this.functionsService.findAll();
    }
    catch(error){
      throw new error
    }
  }

}
