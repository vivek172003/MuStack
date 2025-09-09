import { Controller, Get, InternalServerErrorException, UseGuards, Req } from '@nestjs/common';
import { TopicsService } from './topics.service';
import { AuthGuard } from 'src/auth/auth.guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';

@ApiTags("Topics")
@ApiBearerAuth()
@UseGuards(AuthGuard,PermissionsGuard)
@Controller('topics')
export class TopicsController {
  constructor(private readonly topicsService: TopicsService) {}

  @Permissions(69)
  @Get()
  async findAll(@Req() request: any) {
    try {
      return await this.topicsService.findAll();
        } catch (error) {
          throw new InternalServerErrorException(error.message);
        }
    
  }
}
