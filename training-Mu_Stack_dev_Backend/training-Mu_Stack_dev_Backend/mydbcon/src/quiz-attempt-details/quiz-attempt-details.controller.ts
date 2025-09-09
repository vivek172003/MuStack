import { Controller, Get, Post, Body, InternalServerErrorException, Query,BadRequestException, HttpException, UseGuards, Req} from '@nestjs/common';
import { QuizAttemptService } from './quiz-attempt-details.service';
import { AuthGuard } from 'src/auth/auth.guard';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';
import { UpdateQuizAttemptDto } from './dto/update-quiz-attempt-details.dto';
 
@ApiTags("FinalQuiz")
@ApiBearerAuth()
@UseGuards(AuthGuard,PermissionsGuard)
@Controller('quiz')
export class QuizAttemptController {
  constructor(private readonly service: QuizAttemptService) {}
 
  @Permissions(26)
  @Get()
  async getFinalQuizQuestions(
    @Req() request : any,
    @Query('courseID') courseID: number
  ) {
 
    const userID = request.user.userID;
 
    if (!courseID || !userID) {
          throw new BadRequestException({
            statusMessage: 'Bad Request'
          });
        }
      const parsedUserId = Number(userID);
      const parsedCourseId = Number(courseID);
 
      if (isNaN(parsedUserId) || isNaN(parsedCourseId)) {
        throw new HttpException({
          statusMessage: 'Invalid userID or CourseID. Please provide a valid integer value.',
        }, 417);
      }
      try{
        return await this.service.getFinalQuizQuestions(userID,courseID);
    }
    catch (error) {    
      console.error(error)
      throw error
    }
  }
 
  @Permissions(61)
  @Post()
  @ApiBody({ type: UpdateQuizAttemptDto}) 
  async submitFinalQuizAttempt(
    @Req() request : any,
    @Body() data : {
      courseID: number;
      attemptSnapshot: {questionID: number; selectedOptionID: number}}
    ) {
 
      const userID = request.user.userID;
      if (!userID || !data.courseID || !data.attemptSnapshot || !Array.isArray(data.attemptSnapshot)) {
        throw new BadRequestException({
          statusMessage: 'Bad Request'
        });
      }
 
      // Validate that attemptSnapshot contains valid objects
      const isValidSnapshot = data.attemptSnapshot.every(
        (attempt) =>
          typeof attempt.questionID === 'number' &&
          typeof attempt.selectedOptionID === 'number'
      );
 
      if (!isValidSnapshot) {
        throw new BadRequestException({
          statusMessage: 'Invalid Input for questions and options!'
        });
      }

      // Check all questions are answered
      const expectedCount = await this.service.getQuestionCountForCourse(data.courseID);
      if (data.attemptSnapshot.length !== expectedCount) {
        throw new BadRequestException({
          statusMessage: `Expected ${expectedCount} answers, received ${data.attemptSnapshot.length}`,
        });
      }
 
      try {
        return await this.service.submitFinalQuizAttempt(userID, data);
      } catch (error) {
        throw new InternalServerErrorException({
          statusMessage: error.message || 'Internal Server Error',
        });
      }
  }
 
 
  @Permissions(62)
  @Get('quiz-history')
  async getQuizAttempts(
    @Req() request : any,
    @Query('courseID') courseID: number) {
      const userID = request.user.userID;
      if (!courseID || !userID) {
        throw new BadRequestException({
          statusMessage: 'Bad Request'
        });
      }
    const parsedUserId = Number(userID);
    const parsedCourseId = Number(courseID);
 
    if (isNaN(parsedUserId) || isNaN(parsedCourseId)) {
      throw new HttpException({
        statusMessage: 'Invalid userID or CourseID. Please provide a valid integer value.',
      }, 417);
    }
    try{
      return await this.service.getQuizAttempts(userID, courseID);
    }
    catch (error) {
      throw new error;
    }
  }
 
  @Permissions(63)
  @Get('detailed-quiz-history')
  async getQuizAttemptDetails(
    @Query('quizAttemptID') quizAttemptID: number,
    @Req() request : any,
    @Query('courseID') courseID: number) {
 
      const userID = request.user.userID;
 
      if ( !userID || !quizAttemptID ||!courseID) {
        throw new BadRequestException({
          statusMessage: 'Bad Request'
        });
      }
    const parsedUserId = Number(userID);
    const parsedCourseId = Number(courseID);
    const parsesQuizAttemptID = Number(quizAttemptID);
 
    if (isNaN(parsedUserId) || isNaN(parsedCourseId) || isNaN(parsesQuizAttemptID )) {
      throw new HttpException({
        statusMessage: 'Invalid userID or CourseID. Please provide a valid integer value.',
      }, 417);
    }
    try{
      return await this.service.getQuizAttemptDetails(quizAttemptID,userID, courseID);
    }
    catch (error) {
      throw new error;
    }
  }
}