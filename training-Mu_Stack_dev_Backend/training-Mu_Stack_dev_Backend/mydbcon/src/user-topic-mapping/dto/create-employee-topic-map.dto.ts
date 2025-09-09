import { IsNotEmpty, IsInt, IsOptional,IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';


export class CreateUserTopicMappingDto {
  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  fk_user_id: number;

 @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  fk_employee_id: number;


  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  fk_topic_id: number;

  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  created_by: number;

  @IsInt()
  @IsOptional()
  updated_by: number;

  @ApiProperty()
  @IsString()
  comments:string;
}
