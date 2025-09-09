import { Controller, Get, Body, Patch, Query, InternalServerErrorException, BadRequestException, UseGuards, Req } from '@nestjs/common';
import { UserFlashcardDetailsService } from './user-flashcard-details.service';
import { AuthGuard } from 'src/auth/auth.guard';
import { UpdateUserFlashcardDetailsDto } from './dto/update-user-flashcard-details.dto';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';

@ApiTags("Flashcards")
@ApiBearerAuth()
@UseGuards(AuthGuard,PermissionsGuard)
@Controller('flashcards')
export class UserFlashcardDetailsController {
  constructor(private readonly service: UserFlashcardDetailsService) {}

  @Permissions(29)
  @Get()
  async getFlashcardsByTopicAndUser(
    @Req() request:any,
    @Query('courseID') courseID:number,
    @Query('topicID') topicID: number
  ): Promise<any> {
    const userID = request.user.userID; 
    const parsedUserID = Number(userID);
    const parsedCourseID = Number(courseID);
    const parsedTopicID = Number(topicID);
 
    if (isNaN(parsedUserID) || isNaN(parsedCourseID) || isNaN(parsedTopicID)) {
      throw new BadRequestException({
        statusMessage: 'Bad Request'
      });
    }
 
    try {
      return await this.service.getFlashcardsByTopicAndUser(topicID, userID,courseID);
    } catch (error) {
      throw new InternalServerErrorException({
        statusMessage: error.message || 'Internal Server Error',
      });
    }
  }

  @Permissions(75)
  @Patch()
  @ApiBody({ type: UpdateUserFlashcardDetailsDto }) 
  async updateFlashcardStatus(
    @Req() request:any,
    @Body() updateFlashcardDto: UpdateUserFlashcardDetailsDto,
  ): Promise<any> {
    const userID = request.user.userID;
    const { questionID, flashcardStatus } = updateFlashcardDto;
    
    if (!userID || !questionID) {
      throw new BadRequestException({
        statusMessage: 'Bad Request',
      });
    }

    try {
      return await this.service.updateFlashcardStatus(userID, questionID, flashcardStatus);
    } catch (error) {
      throw new InternalServerErrorException({
        statusMessage: error.message || 'An unexpected error occurred.',
      });
    }
  }
}
