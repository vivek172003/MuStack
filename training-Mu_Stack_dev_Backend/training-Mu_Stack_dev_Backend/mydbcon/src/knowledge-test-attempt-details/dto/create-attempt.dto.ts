import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsJSON, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CreateAttemptDto {

  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  userTopicMapId: number;

  @ApiProperty()
  @IsJSON()
  attemptSnapshot: any;

  @ApiProperty()
  @IsInt()
  @Min(0)
  marksObtained: number;

  @ApiProperty()
  @IsInt()
  @Min(1)
  totalMarks: number;

  
  @IsInt()
  @IsOptional()
  createdBy: number;

  @IsInt()
  @IsOptional()
  updatedBy: number;

  @IsString()
  @IsOptional()
  comments?: string;
}