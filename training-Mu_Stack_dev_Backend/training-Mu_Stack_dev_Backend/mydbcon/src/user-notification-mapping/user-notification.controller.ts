import { Controller, Get, Patch, Req, UseGuards,HttpException, HttpStatus,Body } from '@nestjs/common';
import { UserNotificationService } from './user-notification.service';
import { AuthGuard } from 'src/auth/auth.guard';
import { ApiBearerAuth, ApiTags,ApiBody } from '@nestjs/swagger';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';
import { Sse, MessageEvent, Param } from '@nestjs/common';
import { catchError, Observable, Subject, throwError } from 'rxjs';
import { Res,Query } from '@nestjs/common';
import { UserNotificationMappingGateway } from './user-notification-mapping.gateway';
import { Request,Response } from 'express';

@ApiTags("UserNotifications")
@ApiBearerAuth()
@Controller('user-notification')
export class UserNotificationController {
    constructor(private readonly userNotificationService: UserNotificationService,
        private userNotificationMappingGateway: UserNotificationMappingGateway
    ) { }

    @UseGuards(AuthGuard,PermissionsGuard)
    @Permissions(20)
    @Get()
    async findByUserId(@Req() request: any) {
        try {
            const userID = request.user.userID;
            return await this.userNotificationService.findByUserId(userID);
        } catch (error) {
            // Improved error handling:  Use NestJS's HttpException for consistent errors
            if (error instanceof HttpException) {
                throw error; // Re-throw the HttpException if it was already thrown
            } else {
                // Wrap other errors in a 500 Internal Server Error
                throw new HttpException('Internal server error', HttpStatus.INTERNAL_SERVER_ERROR);
            }
        }
    }


    @ApiBody({
      schema: {
        type: 'object',
        required: [ 'notificationId'],
        properties: {
          notificationId : {type: 'number', example: 100},

        },
      },
    })

  @UseGuards(AuthGuard,PermissionsGuard)
  @Permissions(76)
  @Patch()
    async markAsSeen(@Body("notificationId") notificationId: number){
        try {
            const result = await this.userNotificationService.markAsSeen(notificationId);
            return result;
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            } else {
                throw new HttpException('Internal server error', HttpStatus.INTERNAL_SERVER_ERROR);
            }
        }
    }
  }