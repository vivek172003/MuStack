import { IsNotEmpty, IsInt, Min, Max, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateEmployeeCourseDto {
  @ApiProperty({ description: 'The ID of the course to submit feedback for' })
  @IsInt()
  @IsNotEmpty()
  courseID: number;

  @ApiProperty({ description: 'Rating for the course (1-5)', minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  @IsNotEmpty()
  ratings: number;

  @ApiProperty({ description: 'Feedback text for the course' })
  @IsString()
  @IsNotEmpty()
  feedback: string;
}