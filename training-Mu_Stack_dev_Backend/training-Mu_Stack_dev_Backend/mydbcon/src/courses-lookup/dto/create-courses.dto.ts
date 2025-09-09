import { IsNotEmpty,IsOptional, IsString, IsBoolean, IsNumber, IsInt, ValidateNested, IsArray } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';


class CourseDurationDto {
  @IsNumber()
  duration: number;

  @IsString()
  metrics: string;
}

export class CreateCourseDto {

  @IsInt()
  @IsOptional()
  courseID: number;
  
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  courseTitle: string;


  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  courseDescription: string;

  @IsNotEmpty()
  @ValidateNested()
  @Type(() => CourseDurationDto)
  courseDuration: CourseDurationDto;


  @ApiProperty()
  @IsString()
  @IsOptional()
  prerequisite: string;


  @ApiProperty()
  @IsBoolean()
  isActive: boolean;


  @ApiProperty()
  @IsString()
  @IsOptional()
  comments: string;


  @ApiProperty()
  @IsArray()
  @IsNotEmpty()
  courseIntro: any;

  @ApiProperty()
  @IsArray()
  @IsNotEmpty()
  topics: any;
}
