import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  UseGuards,
  InternalServerErrorException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { EmployeeCourseService } from './employee-course.service';
import { CreateUserCourseMappingDto } from './dto/create-employee-course.dto';
import { UpdateEmployeeCourseDto } from './dto/update-employee-course.dto';
import { AuthGuard } from 'src/auth/auth.guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Permissions } from 'src/auth/permissions.decorator';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { ValidationService } from 'src/validations/validation.service';

@ApiTags('EnrolledCourses')
@ApiBearerAuth()
@UseGuards(AuthGuard, PermissionsGuard)
@Controller('enrolled-courses')
export class EmployeeCourseController {
  constructor(
    private readonly employeeCourseService: EmployeeCourseService,
    private readonly validationService: ValidationService,
  ) {}

  @Permissions(19)
  @Post()
  async create(@Req() request: any, @Body() createEmployeeCourseDto: CreateUserCourseMappingDto) {
    try {
      const userID = request.user.userID;
      return await this.employeeCourseService.create(userID, createEmployeeCourseDto);
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error; // Rethrow specific exceptions
      }
      throw new InternalServerErrorException(error.message);
    }
  }

  @Permissions(70)
  @Get()
  async findByEmployeeID(@Req() request: any) {
    try {
      const userID = request.user.userID;
      return await this.employeeCourseService.findByEmployeeID(userID);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  @Permissions(28)
  @Post('/submit-feedback')
  async updateFeedback(@Req() request: any, @Body() updateEmployeeCourseDto: UpdateEmployeeCourseDto) {
    try {
      const userID = request.user.userID;

      // Validate required fields
      if (
        !updateEmployeeCourseDto.courseID ||
        updateEmployeeCourseDto.ratings === undefined ||
        !updateEmployeeCourseDto.feedback
      ) {
        throw new BadRequestException('courseID, ratings, and feedback are required');
      }

      // Validate feedback text
      const feedbackTextValidation = this.validationService.validateFeedback(updateEmployeeCourseDto.feedback);
      if (!feedbackTextValidation.valid) {
        throw new BadRequestException('Invalid feedback');
      }

      // Validate rating
      if (
        typeof updateEmployeeCourseDto.ratings !== 'number' ||
        updateEmployeeCourseDto.ratings < 1 ||
        updateEmployeeCourseDto.ratings > 5
      ) {
        throw new BadRequestException('Rating must be a number between 1 and 5');
      }

      // Call the service to update the feedback
      return await this.employeeCourseService.updateFeedback(userID, updateEmployeeCourseDto);
    } catch (error) {
      console.error('Error in update feedback:', error);
      throw error;
    }
  }
}