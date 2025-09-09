import { IsNotEmpty, IsInt, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateTopicCourseMapDto {
    @ApiProperty()
    @IsInt()
    @IsNotEmpty()
    topicID: number

    @ApiProperty()
    @IsInt()
    @IsNotEmpty()
    courseID: number

    @IsOptional()
    @IsString()
    comments: string;

    @ApiProperty()
    @IsInt()
    @IsNotEmpty()
    createdBy: number;
}
