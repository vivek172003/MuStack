import { IsBoolean, IsInt, IsEmail, IsNotEmpty, IsOptional, IsString, IsPhoneNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDetailsDto {

  @ApiProperty()
  @IsInt()
  @IsOptional()
  userID: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  employeeID: string;

  @IsInt()
  @IsNotEmpty()
  roleID: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  userName: string;

  @ApiProperty()
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsPhoneNumber()
  @IsNotEmpty()
  phoneNumber: string;

  @IsString()
  @IsNotEmpty()
  password: string;

  @IsString()
  @IsOptional()
  newPassword: string;


  @ApiProperty()
  @IsBoolean()
  @IsOptional()
  isActive?: boolean = true;


  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  createdBy: number;


  @ApiProperty()
  @IsInt()
  @IsOptional()
  updatedBy: number;


  @ApiProperty()
  @IsString()
  @IsOptional()
  comments?: string;
}
