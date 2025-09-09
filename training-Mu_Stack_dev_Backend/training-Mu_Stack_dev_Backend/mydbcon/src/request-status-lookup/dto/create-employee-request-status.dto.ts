import { IsNotEmpty,IsOptional, IsString, IsInt } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateRequestStatusDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  user_request_status_text: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsInt()
  created_by: number;

  @IsOptional()
  @IsInt()
  updated_by : number;

  @IsOptional()
  @IsString()
  comments: string;
}
