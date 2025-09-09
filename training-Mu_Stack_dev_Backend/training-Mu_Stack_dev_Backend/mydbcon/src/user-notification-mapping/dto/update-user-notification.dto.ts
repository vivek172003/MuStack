import { PartialType } from "@nestjs/mapped-types";
import { CreateUserNotificationDto } from "./create-user-notifications.entity";
import { IsDate, IsNotEmpty, IsNumber, IsOptional } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
 
export class UpdateUserNotificationDto extends PartialType(CreateUserNotificationDto){

    @ApiProperty()
    @IsNotEmpty()
    @IsNumber()
    notificationId : number;
    userId?: number;
    notificationTypeId?: number;
    redirectedTo?: string;


    @ApiProperty()
    @IsOptional()
    @IsDate()
    isSeenDate?: Date ;
    comments?: string;
}