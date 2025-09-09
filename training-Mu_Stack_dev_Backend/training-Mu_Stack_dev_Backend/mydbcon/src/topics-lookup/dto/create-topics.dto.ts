import {IsInt, IsNotEmpty, IsString,IsOptional, IsBoolean} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';


export class CreateTopicDto {

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  topicName: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsInt()
  createdBy: number;

  @IsNotEmpty()
  @IsOptional()
  updatedBy: number;

  @IsOptional()
  @IsString()
  comments: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
