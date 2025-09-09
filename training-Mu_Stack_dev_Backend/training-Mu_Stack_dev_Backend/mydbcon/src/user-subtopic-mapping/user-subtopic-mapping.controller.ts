import { Controller, Body, Patch, UseGuards, Req, InternalServerErrorException } from '@nestjs/common';
import { UserSubtopicMappingService } from './user-subtopic-mapping.service';
import { CreateUserSubtopicMappingDto } from './dto/create-user-subtopic-mapping-dto';
import { AuthGuard } from 'src/auth/auth.guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';

@ApiTags("UserSubtopic")
@ApiBearerAuth()
@UseGuards(AuthGuard,PermissionsGuard)
@Controller()
export class UserSubtopicMappingController {
  constructor(private readonly service: UserSubtopicMappingService) {}

  @Permissions(79)
  @Patch('/subtopic/mark-completed')
  async markSubtopicAsCompleted(
    @Body() data: CreateUserSubtopicMappingDto,
    @Req() request : any
  ) {
    try{
        const userID = request.user.userID;
        return await this.service.markAsCompleted(userID, data);
    }
    catch(error){
      throw new InternalServerErrorException(error.message)
    }
  }
 
}