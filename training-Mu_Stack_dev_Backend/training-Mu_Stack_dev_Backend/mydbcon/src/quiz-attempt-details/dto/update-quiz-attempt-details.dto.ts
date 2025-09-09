import { Type } from 'class-transformer';
import { IsArray, IsNumber, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { QuestionAttemptDto } from './create-quiz-attempt-details.dto';

export class UpdateQuizAttemptDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  courseID: number;

  @ApiProperty({
    type: [QuestionAttemptDto],
    description: 'List of question attempts with selected option',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionAttemptDto)
  attemptSnapshot: QuestionAttemptDto[];
}
