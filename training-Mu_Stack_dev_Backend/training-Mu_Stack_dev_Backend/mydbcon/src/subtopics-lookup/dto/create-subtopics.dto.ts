import { IsBoolean, IsNotEmpty, IsString,IsOptional,IsInt, IsJSON } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateSubtopicDto {
  @ApiProperty()
  @IsNotEmpty()
  topicID: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  subtopicName: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsJSON()
  subtopicContent: any;

  @ApiProperty()
  @IsNotEmpty()
  @IsInt()
  createdBy: number;

  @ApiProperty()
  @IsBoolean()
  @IsOptional()
  isActive?: boolean = true;


  @IsOptional()
  @IsString()
  comments: string;
}
