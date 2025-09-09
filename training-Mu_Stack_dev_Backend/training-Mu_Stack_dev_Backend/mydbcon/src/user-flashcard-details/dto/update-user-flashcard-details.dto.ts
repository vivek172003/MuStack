import { IsBoolean, IsInt, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserFlashcardDetailsDto {
  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  questionID: number;

  @ApiProperty()
  @IsBoolean()
  @IsNotEmpty()
  flashcardStatus: boolean;
}