import { IsNotEmpty,IsDate,Min,Max,IsInt, IsNumber, IsString,IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserCourseMappingDto {

  @ApiProperty()
  @IsNumber()
  @IsNotEmpty()
  courseID: number;

  @IsDate()
  @IsOptional()
  startDate: Date;

  @IsInt()
  @Min(1)
  @Max(5)
  @IsOptional()
  ratings?: number;
 
  @IsOptional()
  @IsString()
  feedback?: string;

  @IsDate()
  @IsOptional()
  dueDate: Date;

  @IsOptional()
  @IsDate()
  completionDate?: Date;

  @IsInt()
  @IsOptional()
  createdBy: number;

  @IsOptional()
  @IsInt()
  updatedBy: number;
 
  @IsOptional()
  @IsString()
  comments: string;
}
