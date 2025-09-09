import { IsInt, IsJSON, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class QuestionAttemptDto {
  @ApiProperty({ example: 123 })
  @IsNumber()
  questionID: number;

  @ApiProperty({ example: 456 })
  @IsNumber()
  selectedOptionID: number;
}

export class CreateQuizAttemptDto {
  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  userCourseMapId: number;

  @ApiProperty()
  @IsJSON()
  attemptSnapshot: any;

  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  marksObtained: number;

  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  totalMarks: number;

  @ApiProperty()
  @IsInt()
  @IsOptional()
  createdBy: number;

  @IsOptional()
  @IsInt()
  updatedBy: number;

  @IsOptional()
  @IsString()
  comments?: string;
}
