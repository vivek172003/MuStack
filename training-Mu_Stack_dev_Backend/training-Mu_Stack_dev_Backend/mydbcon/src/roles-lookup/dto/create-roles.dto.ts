import { IsOptional, IsNotEmpty, IsString,IsArray,IsNumber} from "class-validator";
import { ApiProperty } from '@nestjs/swagger';

export class CreateRoleDto {
    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    roleName: string;

    @IsOptional()
    @IsString()
    comments: string;

    @IsOptional()
    @IsArray()
    @IsNumber({}, { each: true }) // Ensures each element in the array is a number
    functionIDs?: number[];
  }