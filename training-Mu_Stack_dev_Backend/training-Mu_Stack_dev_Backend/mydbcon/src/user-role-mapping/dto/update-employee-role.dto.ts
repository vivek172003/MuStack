import { IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateUserRoleMappingDto {
  @ApiProperty()
  @IsNumber()
  @IsNotEmpty()
  userID: number;

  @ApiProperty()
  @IsNumber()
  @IsNotEmpty()
  roleID: number;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsInt()
  @IsNotEmpty()
  updatedBy: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  comments?: string;
}