import { IsBoolean, IsInt, IsNumber, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateRoleFunctionDto {
  @ApiProperty()
  @IsInt()
  roleID: number;

  @ApiProperty()
  @IsInt()
  functionID: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean = true;

  @ApiProperty()
  @IsNumber()
  createdBy: number;

@ApiProperty()
  @IsString()
  @IsOptional()
  comments: string;
}
