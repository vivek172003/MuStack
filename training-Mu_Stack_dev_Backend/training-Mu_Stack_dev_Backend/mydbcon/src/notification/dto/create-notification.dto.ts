import { IsNotEmpty, IsOptional, IsString, IsInt } from 'class-validator';
import { Transform} from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
 
export class CreateNotificationDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value)
  notificationType: string;
 
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value)
  notificationText: string;
 
  @IsString()
  @IsOptional()
  @Transform(({ value }) => value)
  comments ?: string;

  @IsInt()
  createdBy: number;
}