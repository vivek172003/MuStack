import { PartialType } from '@nestjs/mapped-types';
import { CreateRoleDto } from './create-roles.dto';
import { IsString, IsOptional,IsNotEmpty,IsNumber,IsArray} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateRoleDto extends PartialType(CreateRoleDto) {

       @ApiProperty()
        @IsNotEmpty()
        @IsNumber()
        roleID: number;

        @ApiProperty()
        @IsOptional()
        @IsString()
        roleName: string;
    

        @IsOptional()
        @IsString()
        comments: string;
        


        @IsOptional()
        @IsArray()
        @IsNumber({}, { each: true }) 
        functionIDs?: number[];
}