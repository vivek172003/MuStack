import { Type } from 'class-transformer';
import { IsArray, IsNumber, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { QuestionAttemptDto } from '../../quiz-attempt-details/dto/create-quiz-attempt-details.dto';

export class UpdateAttemptDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  courseID: number;

  @ApiProperty({ example: 1 })
  @IsNumber()
  topicID: number;

  @ApiProperty({
    type: [QuestionAttemptDto],
    description: 'List of question attempts with selected option',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionAttemptDto)
  attemptSnapshot: QuestionAttemptDto[];
}
