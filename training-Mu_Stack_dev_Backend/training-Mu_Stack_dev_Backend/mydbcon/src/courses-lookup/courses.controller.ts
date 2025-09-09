import {
  Controller,
  Get,
  UseGuards,
  Post,
  Body,
  Req,
  Query,
  InternalServerErrorException,
  BadRequestException,
  Patch,
} from '@nestjs/common';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-courses.dto';
import { AuthGuard } from 'src/auth/auth.guard';
import { ApiBearerAuth, ApiBody, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';

@ApiTags('Courses')
@ApiBearerAuth()
@Controller()
@UseGuards(AuthGuard, PermissionsGuard) 
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}



  @Permissions(11)
  @ApiBody({
    schema: {
      type: 'object',
      required: ['courseTitle', 'courseDescription', 'courseDuration', 'isActive', 'createdBy'],
      properties: {
        courseTitle: { type: 'string', example: 'Demo Course' },
        courseDescription: { type: 'string', example: 'DEmo Course description' },
        courseDuration: {
          type: 'object',
          properties: {
            metrics: { type: 'string', example: 'days' },
            duration: { type: 'number', example: 30 }
          }
        },
        isActive: { type: 'boolean', example: true },
        courseIntro: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              heading: { type: 'string', example: 'Course Overview' },
              content: {
                type: 'array',
                items: { type: 'string', example: 'This course provides an in-depth understanding of HTML.' }
              }
            }
          }
        },
        topics: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              topicID: { type: 'number', example: 126 },
              topicName: { type: 'string', example: 'Forms and Inputs 3' },
              comments: { type: 'string', example: 'Detailed explanation of forms 2' },
              isActive: { type: 'boolean', example: true },
              subtopics: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    subtopicID: { type: 'number', example: 222 },
                    subtopicName: { type: 'string', example: 'Form Basics 240' },
                    isActive: { type: 'boolean', example: true },
                    subtopicContent: {
                      oneOf: [
                        {
                          type: 'array',
                          items: {
                            type: 'object',
                            properties: {
                              heading: { type: 'string', example: 'heading123' },
                              content: {
                                type: 'array',
                                items: { type: 'string', example: 'string Content 1' }
                              },
                              language: { type: 'string', example: 'html' },
                              codeSnippet: { type: 'string', example: '<h1> Heading Sample </h1>' }
                            }
                          }
                        }
                      ]
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  })  
  @Post('courses')
  async createCourse(@Req() request: any,@Body() createCourseDto: CreateCourseDto) {
    try {
      return await this.coursesService.createCourse(createCourseDto,request);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }


  @Permissions(34)
  @Get('courses')
  @ApiQuery({ name: 'topRated', type: Boolean, required: false })
  @ApiQuery({ name: 'activeCourses', type: Boolean, required: false })
  async findAll(
    @Req() request: any,
    @Query('topRated') topRated?: string,
    @Query('activeCourses') activeCourses?: string
  ) {
    try {
      const userID = request.user.userID;
      const isTopRated = topRated?.toString().toLowerCase() === 'true';
      const onlyActive = activeCourses?.toString().toLowerCase() === 'true';
  
      if (isTopRated || onlyActive) {
        return await this.coursesService.filterCourses(userID, isTopRated, onlyActive);
      }
  
      return await this.coursesService.findAllCourses(userID);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }
  


  @Permissions(37)
  @Get('course_details')
  @ApiQuery({ name: 'courseID', type: Number, required: true })
  async getCourseDetails(@Req() request: any, @Query('courseID') courseID: string) {
    try {
      const userID = request.user.userID;
      if (!courseID) throw new BadRequestException('courseID is required');
      return await this.coursesService.getFullCourseDetails(userID, +courseID);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }
  

  @Permissions(38)
  @Get('subtopic_details')
  @ApiQuery({ name: 'courseID', type: Number, required: false })
  @ApiQuery({ name: 'topicID', type: Number, required: true })
  async getSubtopicDetails(
    @Req() request: any,
    @Query('courseID') courseID: string,
    @Query('topicID') topicID: string,
    ) {
      try {
        const userID = request.user.userID;
        return await this.coursesService.getSubtopicDetails(userID, +courseID, +topicID); //, +subtopicID
      } catch (error) {
        throw new InternalServerErrorException(error.message);
      }
    }



  @Permissions(39)
  @Get('courses/topics')
  async getFormattedTopics(@Req() request: any) {
    try {
      return await this.coursesService.getFormattedTopics();
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }


  @Permissions(13)
  @Patch('courses')
  async remove(@Req() request: any, @Query('courseID') courseID: number) {
    try {
      return await this.coursesService.remove(+courseID);
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }
}