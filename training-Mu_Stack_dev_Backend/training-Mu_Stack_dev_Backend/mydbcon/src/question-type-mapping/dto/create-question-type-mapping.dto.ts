import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateQuestionTypeMappingDto {
  @ApiProperty({ required: false })
  @IsInt()
  @IsOptional()
  questionID?: number;

  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  questionTypeID: number;

  @ApiProperty({ required: false })
  @IsInt()
  @IsNotEmpty()
  createdBy?: number;

  @ApiProperty({ required: false })
  @IsInt()
  @IsOptional()
  updatedBy?: number;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  comments?: string;
}