import { IsNotEmpty, IsOptional, IsString, IsInt } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';


export class UpdateNoteDto {
  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  noteId: number;


  

  @ApiProperty()
  @IsString()
  @IsOptional()
  noteTitle?: string;


  @ApiProperty()
  @IsString()
  @IsOptional()
  noteText?: string;
}