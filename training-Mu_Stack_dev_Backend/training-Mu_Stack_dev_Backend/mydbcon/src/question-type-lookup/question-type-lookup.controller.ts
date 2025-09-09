import { Controller, Get, UseGuards, Req } from '@nestjs/common';
import { QuestionTypeService } from './question-type-lookup.service';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from 'src/auth/auth.guard';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';

// Define the response schema for Swagger documentation
class QuestionTypeResponse {
  questionTypeID: number;
  questionTypeDescription: string;
  createdBy: number;
  createdDate: string;
  updatedBy: number | null;
  updatedDate: string | null;
  comments: string | null;
}

@ApiTags('QuestionType')
@UseGuards(AuthGuard,PermissionsGuard)
@ApiBearerAuth()
@Controller('question-type')
export class QuestionTypeController {
  constructor(private readonly service: QuestionTypeService) {}
  
  @Get()
  @Permissions(57)
  @ApiOperation({ summary: 'Get all question types' })
  @ApiResponse({ 
    status: 200, 
    description: 'Returns all question types',
    type: [QuestionTypeResponse]
  })
  async findAll(@Req() request: any) {
    try {
      const questionTypes = await this.service.findAll();
      
      // Transform the response to exclude questionTypeMappings
      return questionTypes.map(qt => ({
        questionTypeID: qt.questionTypeID,
        questionTypeDescription: qt.questionTypeDescription,
        createdBy: qt.createdBy,
        createdDate: qt.createdDate,
        updatedBy: qt.updatedBy,
        updatedDate: qt.updatedDate,
        comments: qt.comments
      }));
    } catch(error) {
      console.error(error)
      throw error;
    }
  }
}