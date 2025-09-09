import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserRequestMappingDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  employeeID: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  employeeName: string;

  @ApiProperty()
  @IsEmail()
  @IsNotEmpty()
  email: string;
}