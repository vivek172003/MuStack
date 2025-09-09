import { IsNotEmpty, IsString, IsOptional, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateMaterialDto {
  @ApiProperty()
  @IsNotEmpty()
  courseID: number;

  @ApiProperty()
  @IsString()
  materialTitle: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  materialDescription: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  referenceMaterialPath: string;

  @ApiProperty()
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
  
  @IsString()
  @IsOptional()
  comments: string;
}