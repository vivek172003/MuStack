import { IsString, IsOptional, IsNotEmpty, IsBoolean, IsIn } from 'class-validator';

export class CreateCourseDto {
  @IsNotEmpty()
  @IsString()
  course_title: string;

  @IsNotEmpty()
  course_description: any;

  @IsNotEmpty()
  course_duration: any;

  @IsOptional()
  @IsString()
  prerequisite?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @IsString()
  comments?: string;

  @IsNotEmpty()
  @IsString()
  created_by: string;

  @IsOptional()
  course_intro?: string;
}

export class UpdateCourseDto {
  @IsOptional()
  @IsString()
  course_title?: string;

  @IsOptional()
  course_description?: any;

  @IsOptional()
  course_duration?: any;

  @IsOptional()
  @IsString()
  prerequisite?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @IsString()
  comments?: string;

  @IsOptional()
  @IsString()
  updated_by?: string;

  @IsOptional()
  course_intro?: string;
}

export class CourseDurationDto {
  @IsNotEmpty()
  @IsIn(['Days', 'Weeks', 'Months', 'Years'])
  metrics: string;

  @IsNotEmpty()
  duration: number;
}