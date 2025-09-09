import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserFlashcardDetailsDto {

  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  questionID: number;

  @ApiProperty()
  @IsBoolean()
  @IsOptional()
  flashcardStatus?: boolean;

  @IsInt()
  @IsOptional()
  createdBy: number;

  @IsOptional()
  @IsInt()
  updatedBy: number;

  @IsOptional()
  @IsString()
  comments?: string;
}
