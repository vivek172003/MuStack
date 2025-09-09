import { Controller, Get, Post, Put, Patch, Body, Query, ParseIntPipe, Req, BadRequestException, InternalServerErrorException, UseGuards } from '@nestjs/common';
import { QuestionsService } from './questions.service';
import { UpdateQuestionDto } from './dto/update-questions.dto';
import { CreateOptionDto } from 'src/question-options/dto/create-options.dto';
import { CreateQuestionTypeMappingDto } from 'src/question-type-mapping/dto/create-question-type-mapping.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from 'src/auth/auth.guard';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';

@ApiBearerAuth()
@ApiTags('Questions')
@UseGuards(AuthGuard, PermissionsGuard)
@Controller('questions')
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  // Helper function to validate text fields
  private validateTextField(field: string, fieldName: string, maxLength: number = 2000): void {
    if (!field || field.trim().length === 0) {
      throw new BadRequestException({ error: `${fieldName} cannot be empty` });
    }
    if (field.length > maxLength) {
      throw new BadRequestException({ error: `${fieldName} exceeds maximum length of ${maxLength} characters` });
    }
  }

  // Helper function to check for duplicate options
  private checkDuplicateOptions(options: Partial<CreateOptionDto>[]): void {
    if (!options || !Array.isArray(options)) return;
    const optionContents = options
      .map(opt => opt.optionContent?.trim().toLowerCase())
      .filter(content => !!content);
    const uniqueContents = new Set(optionContents);
    if (uniqueContents.size !== optionContents.length) {
      throw new BadRequestException({ error: 'Duplicate option text detected for this question' });
    }
  }

  @Permissions(24)
  @Post()
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        questionID: { type: 'number', example: 1 },
        courseID: { type: 'number', example: 1 },
        topicID: { type: 'number', example: 2 },
        question: { 
          type: 'object', 
          properties: {
            questionText: { type: 'string', example: 'Updated question text' },
            isActive: { type: 'boolean', example: true },
            comments: { type: 'string', example: 'Updated comments' },
          },
        },
        options: { 
          type: 'array', 
          items: { 
            type: 'object',
            properties: {
              optionContent: { type: 'string', example: 'Updated option' },
              optionExplanation: { type: 'string', example: 'Updated explanation' },
              isCorrect: { type: 'boolean', example: true },
              comments: { type: 'string', example: 'Updated option comments' },
            },
          },
        },
        questionTypeMappings: { 
          type: 'array', 
          items: { 
            type: 'object',
            properties: {
              questionTypeID: { type: 'number', example: 1 },
              comments: { type: 'string', example: 'Updated mapping comments' },
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Question(s) created successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Created successfully' },
        questionID: { type: 'number', example: 1002}
      },
    },
  })
  async create(@Req() request: any, @Body() body: any) {
    try {
      const userID = request.user.userID;
      const questionsArray = this.normalizeQuestionsArray(body);

      for (const questionEntry of questionsArray) {
        this.validateQuestionEntry(questionEntry);
      }

      const questionIDs = await this.questionsService.createQuestions(userID, questionsArray);
      return { message: 'Created successfully', questionIDs };
    } catch (error) {
      if (error.code === '23505') {
        throw new BadRequestException({ error: 'Duplicate option text for this question' });
      }
      throw error;
    }
  }

  private normalizeQuestionsArray(body: any): any[] {
    if (Array.isArray(body.questions)) {
      return body.questions;
    }

    return [{
      question: body.question,
      options: body.options || [],
      questionTypeMappings: body.questionTypeMappings || [],
    }];
  }

  private validateQuestionEntry(entry: any): void {
    const { question, options } = entry;

    if (!question) {
      throw new BadRequestException({ error: 'Question data is required' });
    }

    this.validateRequiredField(question.courseID, 'courseID');
    this.validateRequiredField(question.topicID, 'topicID');
    this.validateRequiredField(question.questionTypeID, 'questionTypeID');
    this.validateTextField(question.questionText, 'Question text');

    if (question.comments) {
      this.validateTextField(question.comments, 'Comments');
    }

    this.validateOptions(options);
  }

  private validateRequiredField(field: any, fieldName: string): void {
    if (!field) {
      throw new BadRequestException({ error: `${fieldName} is required` });
    }
  }

  private validateOptions(options: any[]): void {
    if (Array.isArray(options)) {
      for (const option of options) {
        this.validateTextField(option.optionContent, 'Option content');
        if (option.optionExplanation) {
          this.validateTextField(option.optionExplanation, 'Option explanation');
        }
      }
      this.checkDuplicateOptions(options);
    }
  }

  @Permissions(59)
  @Put()
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        questionID: { type: 'number', example: 1 },
        courseID: { type: 'number', example: 1 },
        topicID: { type: 'number', example: 2 },
        question: { 
          type: 'object', 
          properties: {
            questionText: { type: 'string', example: 'Updated question text' },
            isActive: { type: 'boolean', example: true },
            comments: { type: 'string', example: 'Updated comments' },
          },
        },
        options: { 
          type: 'array', 
          items: { 
            type: 'object',
            properties: {
              optionContent: { type: 'string', example: 'Updated option' },
              optionExplanation: { type: 'string', example: 'Updated explanation' },
              isCorrect: { type: 'boolean', example: true },
              comments: { type: 'string', example: 'Updated option comments' },
            },
          },
        },
        questionTypeMappings: { 
          type: 'array', 
          items: { 
            type: 'object',
            properties: {
              questionTypeID: { type: 'number', example: 1 },
              comments: { type: 'string', example: 'Updated mapping comments' },
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Question updated successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Updated successfully' },
        //updatedBy: { type: 'string', example: 'John Doe' },
      },
    },
  })
  async update(
    @Req() request: any,
    @Body('questionID') questionID: number,
    @Body('courseID') courseID: number,
    @Body('topicID') topicID: number,
    @Body('question') questionData: UpdateQuestionDto,
    @Body('options') options?: Partial<CreateOptionDto>[],
    @Body('questionTypeMappings') questionTypeMappings?: Partial<CreateQuestionTypeMappingDto>[],
  ) {
    try {
      if (!questionID) {
        throw new BadRequestException({ error: 'questionID is required in request body' });
      }
      if (!courseID) {
        throw new BadRequestException({ error: 'courseID is required' });
      }
      if (!topicID) {
        throw new BadRequestException({ error: 'topicID is required' });
      }
      if (!questionData || typeof questionData !== 'object') {
        throw new BadRequestException({ error: 'Question data must be provided' });
      }

      this.validateTextField(questionData.questionText, 'Question text');

      if (questionData.comments) {
        this.validateTextField(questionData.comments, 'Comments');
      }

      if (options && Array.isArray(options)) {
        for (const option of options) {
          this.validateTextField(option.optionContent, 'Option content');
          if (option.optionExplanation) {
            this.validateTextField(option.optionExplanation, 'Option explanation');
          }
        }
        this.checkDuplicateOptions(options);
      }

      const numericQuestionID = Number(questionID);
      const numericCourseID = Number(courseID);
      const numericTopicID = Number(topicID);

      const processedMappings = (questionTypeMappings || []).map(mapping => ({
        questionTypeID: Number(mapping.questionTypeID),
        comments: mapping.comments,
      }));

      await this.questionsService.updateQuestion(
        numericQuestionID,
        questionData,
        options,
        processedMappings,
        numericCourseID,
        numericTopicID,
        request.user.userID
      );
      return { message: 'Updated successfully'};
    } catch (error) {
      console.error('Error updating question:', error);
      throw new BadRequestException({ error: error.message || 'Failed to update question' });
    }
  }

  @Permissions(60)
  @Patch()
  @ApiBody({
    schema: {
      type: 'object',
      required: ['questionID', 'isActive'],
      properties: {
        questionID: { type: 'number', example: 1 },
        isActive: { type: 'boolean', example: false },
        comments: { type: 'string', example: 'Status change comment' },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Question status updated successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Status updated successfully' },
        updatedBy: { type: 'string', example: 'John Doe' },
      },
    },
  })
  async updateStatus(
    @Req() request: any,
    @Body('questionID') questionID: number,
    @Body() statusData: { questionID: number; isActive: boolean; updatedBy?: number; comments?: string }
  ) {
    try {
      const employeeName = request.user.employeeName || 'Unknown User';
      if (!questionID) {
        throw new BadRequestException({ error: 'questionID is required in request body' });
      }
      if (typeof statusData.isActive !== 'boolean') {
        throw new BadRequestException({ error: 'isActive must be a boolean' });
      }
      if (statusData.comments) {
        this.validateTextField(statusData.comments, 'Comments');
      }

      await this.questionsService.updateQuestionStatus(questionID, {
        ...statusData,
        updatedBy: request.user.userID,
      });
      return { message: 'Status updated successfully', updatedBy: employeeName };
    } catch (error) {
      console.error('Error updating question status:', error);
      throw new InternalServerErrorException({ error: 'Failed to update question status' });
    }
  }

  @Permissions(58)
  @Get()
  @ApiOperation({ 
    summary: 'Get all questions with according to course and optional filters', 
    description: 'Returns questions organized by question type and topic' 
  })
  @ApiQuery({ name: 'courseID', required: true, type: Number, description: 'Filter questions by course ID' })
  @ApiQuery({ name: 'topicID', required: false, type: Number, description: 'Filter questions by topic ID' })
  @ApiResponse({ 
    status: 200, 
    description: 'Returns questions organized by question type and topic',
  })
  async getAll(
    @Req() request: any,
    @Query('courseID', new ParseIntPipe({ optional: true })) fkCourseId?: number,
    @Query('topicID', new ParseIntPipe({ optional: true })) fkTopicId?: number,
  ) {
    try {
      return await this.questionsService.getAllQuestions(fkCourseId, fkTopicId);
    } catch (error) {
      console.error('Error in getAll:', error);
      throw new InternalServerErrorException({ error: 'Failed to retrieve questions' });
    }
  }
}