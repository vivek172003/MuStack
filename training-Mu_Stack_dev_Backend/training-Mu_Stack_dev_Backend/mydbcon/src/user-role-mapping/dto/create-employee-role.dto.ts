import { IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserRoleMappingDto {

  @ApiProperty()
  @IsNumber()
  @IsNotEmpty()
  userID: number;

  @ApiProperty()
  @IsNumber()
  @IsNotEmpty()
  roleID: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean = true;

  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  createdBy: number;

  @IsInt()
  @IsOptional()
  updatedBy: number;

  @IsOptional()
  @IsString()
  comments: string;
}
