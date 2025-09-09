import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsNumber, IsDate } from 'class-validator';
 
export class CreateUserNotificationDto {
  @ApiProperty()
  @IsNumber()
  @IsNotEmpty()
  userID: number;
 
  @ApiProperty()
  @IsNumber()
  notificationTypeId: number | null;
 
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  notificationText : string;
 
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  notificationVariables : string;
 

  @ApiProperty()
  @IsString()
  @IsOptional()
  comments: string | null;
 
  @ApiProperty()
  @IsOptional()
  @IsNumber()
  courseId : number;
 

  @ApiProperty()
  @IsString()
  @IsOptional()
  redirectedTo?: string;
 

  @ApiProperty()
  @IsDate()
  createdDate?: Date;
 
  @ApiProperty()
  @IsDate()
  isSeenDate?: Date;
 
}