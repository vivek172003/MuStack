import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateFunctionDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  functionName: string;

  @ApiProperty()
  @IsString()
  functionDescription: string;

  @ApiProperty()
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;


  @ApiProperty()
  @IsInt()
  createdBy:number;

  @ApiProperty()
  @IsInt()
  @IsOptional()
  updatedBy:number;

  @IsString()
  @IsOptional()
  comments : string;
}
