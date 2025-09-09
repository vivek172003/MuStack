import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Delete, 
  Query, 
  Put, 
  UseGuards, 
  Req, 
  BadRequestException,
  ValidationPipe,
  UsePipes
} from '@nestjs/common';
import { ForumService } from './forum.service';
import { CreateForumDto } from './dto/create-forum.dto';
import { UpdateForumDto } from './dto/update-forum.dto';
import { AuthGuard } from 'src/auth/auth.guard';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';
import { ValidationService } from 'src/validations/validation.service';

@ApiTags("Forum")
@ApiBearerAuth()
@Controller('forum')
@UseGuards(AuthGuard,PermissionsGuard)
@UsePipes(new ValidationPipe({ transform: true }))
export class ForumController {
  constructor(
    private readonly forumService: ForumService,
    private readonly validationService: ValidationService
  ) {}

  @Permissions(22)
  @Post()
  async create(@Body() createForumDto: CreateForumDto, @Req() request: any) {
    try {
      const userID = request.user.userID;

      // Validate forum title
      const titleValidation = this.validationService.validateForumText1(
        createForumDto.forumTitle,
        5,
        100
      );
      if (!titleValidation.valid) {
        throw new BadRequestException(titleValidation.message);
      }

      // Validate forum text
      const textValidation = this.validationService.validateForumText(
        createForumDto.forumText
      );
      if (!textValidation.valid) {
        throw new BadRequestException(textValidation.message);
      }

      return await this.forumService.createForum({
        ...createForumDto,
        userId: userID,
        createdBy: userID,
        updatedBy: userID,
        forumTitle: titleValidation.normalizedText,
        forumText: textValidation.normalizedText
      });
    } catch (error) {
      throw this.validationService.errorMessage(error);
    }
  }

  @Permissions(21)
  @Get()
  @ApiQuery({ name: 'courseId', required: false, type: Number, description: 'Filter questions by course ID' })
  async findAll(
    @Req() request: any,
    @Query('page') page: number = 1, 
    @Query('limit') limit: number = 10,
    @Query('courseId') courseId?: string
  ) {
    const userID = request.user.userID;
    if (courseId) {
      const numericCourseId = parseInt(courseId);
      if (isNaN(numericCourseId)) {
        throw new BadRequestException('courseId must be a valid number');
      }
      return this.forumService.findByCourse(+userID,numericCourseId, page, limit);
    }
    const result = await this.forumService.findAll(+userID,page, limit);
    return result;
  }

  @Permissions(41)
  @Get('queries')
  async findMyQueries(
    @Req() request: any,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10
  ) {
    const userID = request.user.userID;
    const result = await this.forumService.findByUserId(+userID, page, limit);
    return result;
  }

  @Permissions(42)
  @Get('replies')
  async findMyReplies(
    @Req() request: any,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10
  ) {
    const userID = request.user.userID;
    const result = await this.forumService.findRepliesByUserId(+userID, page, limit);
    return result;
  }
  @Permissions(43)
  @Put()
  async update(@Body() updateForumDto: UpdateForumDto, @Req() request: any) {
    try {
      const userID = request.user.userID;

      // Validate forum title if provided
      if (updateForumDto.forumTitle) {
        const titleValidation = this.validationService.validateForumText1(
          updateForumDto.forumTitle,
          5,
          100
        );
        if (!titleValidation.valid) {
          throw new BadRequestException(titleValidation.message);
        }
        updateForumDto.forumTitle = titleValidation.normalizedText;
      }

      // Validate forum text if provided
      if (updateForumDto.forumText) {
        const textValidation = this.validationService.validateForumText(
          updateForumDto.forumText
        );
        if (!textValidation.valid) {
          throw new BadRequestException(textValidation.message);
        }
        updateForumDto.forumText = textValidation.normalizedText;
      }

      return await this.forumService.update(updateForumDto, userID);
    } catch (error) {
      throw this.validationService.errorMessage(error);
    }
  }
// Change from @Delete(':id') to @Delete()
@Permissions(47)
@Delete()
async remove(@Body('forumId') forumId: number, @Req() request: any) {
  if (!forumId) {
    throw new BadRequestException('Forum ID is required');
  }
  return this.forumService.remove(forumId, request.user.userID, request.user.role);
}

  @Permissions(45)
  @Get('courses')
  async getAllCourseNames(@Req() request: any) {
    const result = await this.forumService.getAllCourseNames();
    return result;
  }
}