import { Controller, Get, Post, Body, Query, BadRequestException, UseGuards, Req } from '@nestjs/common';
import { KnowledgeTestService } from './attempt.service';
import { AuthGuard } from 'src/auth/auth.guard';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';
import { UpdateAttemptDto } from './dto/update-attempt.dto';

@ApiTags("KnowledgeTest")
@ApiBearerAuth()
@UseGuards(AuthGuard,PermissionsGuard)
@Controller('knowledge-test')
export class KnowledgeTestController {
  constructor(private readonly knowledgeTestService: KnowledgeTestService) {}

  @Permissions(30)
  @Get()
  async getKnowledgeTestQuestions(
    @Req() request: any,
    @Query('courseID') courseID: string,
    @Query('topicID') topicID: string
  ) {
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
      return await this.knowledgeTestService.getKnowledgeTestQuestions(
        parsedCourseID, parsedTopicID, parsedUserID
      );
    } catch (error) {
      return {
        statusMessage: error.message || 'Internal Server Error'
      };
    }
  }

  @Permissions(53)
  @Post()
  @ApiBody({ type: UpdateAttemptDto}) 
  async submitKnowledgeTest(
    @Req() request: any,
    @Body() requestBody: {
      topicID: number;
      courseID: number;
      attemptSnapshot: { questionID: number; selectedOptionID: number }[];
    }
      
  ) {
    const userID = request.user.userID;
    // Validate request body
    if (!userID || !requestBody.courseID || !requestBody.topicID || !Array.isArray(requestBody.attemptSnapshot) ||
    requestBody.attemptSnapshot.length === 0) {
      throw new BadRequestException({
        statusMessage: 'Bad Request'
      });
    }

    if (
      requestBody.courseID <= 0 ||
      requestBody.topicID <= 0 ||
      requestBody.attemptSnapshot.some(
        (attempt) => attempt.questionID <= 0 || attempt.selectedOptionID <= 0
      )
    ) {
      throw new BadRequestException({
        statusMessage: 'Bad Request'
      });
    }

    // Check all questions are answered
    const expectedCount = await this.knowledgeTestService.getQuestionCount(requestBody.courseID, requestBody.topicID);
    if (requestBody.attemptSnapshot.length !== expectedCount) {
      throw new BadRequestException({
        statusMessage: `Expected ${expectedCount} answers, received ${requestBody.attemptSnapshot.length}`,
      });
    }


    // Validate that attemptSnapshot contains valid objects
    const isValidSnapshot = requestBody.attemptSnapshot.every(
      (attempt) =>
        typeof attempt.questionID === 'number' &&
        typeof attempt.selectedOptionID === 'number'
    );

    if (!isValidSnapshot) {
      throw new BadRequestException({
        statusMessage: 'Bad Request'
      });
    }
    try{
      return await this.knowledgeTestService.submitKnowledgeTest(userID,requestBody);
    } catch (error) {
      return {
        statusMessage: error.message || 'Internal Server Error',
      };
    }
  }
}
