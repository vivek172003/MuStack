import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserNotificationMapping } from './entity/user-notification.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { Notification } from 'src/notification/entity/notification.entity';
import { UserNotificationMappingGateway } from './user-notification-mapping.gateway';

// Define constants for Notification Type IDs
const COURSE_ENROLLMENT_NOTIFICATION_TYPE_ID = 14;
const COURSE_ASSIGNED_NOTIFICATION_TYPE_ID = 16;
const FORUM_REPLY_NOTIFICATION_TYPE_ID = 15;
const QUIZ_RESULT_NOTIFICATION_TYPE_ID = 17;

// Define status messages
const BAD_REQUEST = 'Bad Request';
const NOT_FOUND = 'Not Found';
const INTERNAL_SERVER_ERROR = 'Internal Server Error';
const SUCCESS = 'Success';

@Injectable()
export class UserNotificationService {
  constructor(
    @InjectRepository(UserNotificationMapping)
    private readonly userNotificationRepository: Repository<UserNotificationMapping>,

    @InjectRepository(UserDetails)
    private readonly userRepository: Repository<UserDetails>,

    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    private readonly userNotificationMappingGateway: UserNotificationMappingGateway
  ) {}

  async findByUserId(userID: number): Promise<{ statusMessage: string; responseBody: any }> {
    if (!userID || typeof userID !== 'number' || isNaN(userID)) {
      return {
        statusMessage: BAD_REQUEST,
        responseBody: { message: 'Valid User ID is required' },
      };
    }

    try {
      const notifications = await this.userNotificationRepository.find({
        where: { userDetails: { pk_user_id: userID } },
        relations: ['userDetails', 'notification'],
        order: { created_date: 'DESC' }, // Latest first
      });

      if (!notifications.length) {
        return {
          statusMessage: NOT_FOUND,
          responseBody: { message: `No notifications found` },
        };
      }

      const formattedNotifications = notifications.map((notification) => {
        let message = '';
        let variables: Record<string, any> = {};
      
        if (notification.notification) {
          message = notification.notification.notification_text || '';
          
          // Assign notification variables if they exist
          if (notification.notification_variables) {
            variables = notification.notification_variables;
          }
      
          try {
            // Replace the placeholders with corresponding values from the variables
            for (const [key, value] of Object.entries(variables)) {
              message = message.replace(`$(${key})`, String(value));
              console.log(message); // Optional: for debugging purposes
            }
          } catch (error) {
            console.error('Error processing notification_variables:', error, notification.notification_variables);
          }
        }
      
        return {
          notificationId: notification.pk_user_notification_id,
          notificationText: message,
          redirectedTo: notification.redirected_to,
          createdDate: notification.created_date,
          isSeenDate: notification.is_seen_date,
        };
      });
      
      return {
        statusMessage: SUCCESS,
        responseBody: formattedNotifications,
      };
    } catch (error) {
      console.error('Error fetching notifications:', error);
      return {
        statusMessage: INTERNAL_SERVER_ERROR,
        responseBody: { message: 'Failed to fetch notifications' },
      };
    }
  }

  async markAsSeen(notificationId: number): Promise<{ statusMessage: string; responseBody: any }> {
    if (!notificationId) {
      return { statusMessage: BAD_REQUEST, responseBody: { message: 'Notification ID is required' } };
    }

    const existingNotification = await this.userNotificationRepository.findOne({
      where: { pk_user_notification_id: notificationId },
    });

    if (!existingNotification) {
      return {
        statusMessage: NOT_FOUND,
        responseBody: { message: `User Notification not found` },
      };
    }

    existingNotification.is_seen_date = new Date();
    await this.userNotificationRepository.save(existingNotification);

    return { statusMessage: SUCCESS, responseBody: { message: 'Notification marked as seen' } };
  }

  async sendCourseEnrollmentNotification(
    userID: number,
    courseName: string,
    courseId: number,
  ): Promise<{ statusMessage: string; responseBody: any }> {
    const userDetails = await this.userRepository.findOne({ where: { pk_user_id: userID } });
    if (!userDetails) {
      return {
        statusMessage: BAD_REQUEST,
        responseBody: { message: `User not found` },
      };
    }

    const notificationTemplate = await this.notificationRepository.findOne({
      where: { pk_notification_type_id: COURSE_ENROLLMENT_NOTIFICATION_TYPE_ID },
    });
    if (!notificationTemplate) {
      console.warn(
        `Notification template not found for type ID: ${COURSE_ENROLLMENT_NOTIFICATION_TYPE_ID}`,
      );
      return {
        statusMessage: INTERNAL_SERVER_ERROR,
        responseBody: { message: 'Course enrollment notification template not found' },
      };
    }

    const notificationVariables = {
      userName: userDetails.employee_name,
      courseName: courseName,
    };
    let resolvedMessage = notificationTemplate.notification_text || '';
    try {
      for (const [key, value] of Object.entries(notificationVariables)) {
        resolvedMessage = resolvedMessage.replace(`$(${key})`, String(value));
      }
    } catch (error) {
      console.error('Error resolving notification message variables:', error);
    }

    const userNotification = this.userNotificationRepository.create({
      fk_user_id: userDetails.pk_user_id,
      fk_notification_type_id: notificationTemplate.pk_notification_type_id,
      notification_text: resolvedMessage,
      redirected_to: `/Course/coursepage?Course_id=${courseId}`, // Or some default value
      notification_variables: notificationVariables,
      created_date: new Date(), // Default to now
      is_seen_date: null,
    });

    await this.userNotificationRepository.save(userNotification);
    return {
      statusMessage: SUCCESS,
      responseBody: { message: 'User Notification created successfully' },
    };
  }

  async createForumReplyNotification(
    forum: any, // Replace 'any' with your Forum entity type
    replier: any, // Replace 'any' with your Employee/User entity type
  ): Promise<{ statusMessage: string; responseBody: any }> {
    const notificationType = await this.notificationRepository.findOne({ where: { pk_notification_type_id: FORUM_REPLY_NOTIFICATION_TYPE_ID } });

    if (!notificationType) {
      return {
        statusMessage: NOT_FOUND,
        responseBody: { message: `Notification type ${FORUM_REPLY_NOTIFICATION_TYPE_ID} not found` },
      };
    }

    const notificationVariables = {
      userName: forum.userDetails.employee_name, // Question poster's name
      replierName: replier.employee_name, // Replier's name
    };

    console.log("Notification Type",notificationType);

    let resolvedNotificationText = notificationType.notification_text || '';
    for (const key in notificationVariables) {
      resolvedNotificationText = resolvedNotificationText.replace(`$(${key})`, notificationVariables[key]);
    }

    const newUserNotification = this.userNotificationRepository.create({
      fk_user_id: forum.userDetails.pk_user_id, // Use the relation directly
      fk_notification_type_id: notificationType.pk_notification_type_id, // Use the entity directly
      notification_variables: notificationVariables,
      notification_text: resolvedNotificationText,
      redirected_to: `/forum`,
    });

    const notification=await this.userNotificationRepository.save(newUserNotification);

    const data={notificationId: notification.pk_user_notification_id,
      notificationText: notification.notification_text,
      redirectedTo: notification.redirected_to,
      createdDate: notification.created_date,
      isSeenDate: null
    }
    console.log("Sending Notification")
    await this.userNotificationMappingGateway.sendNotificationToUser(notification.fk_user_id,data);

    // Format and send via WebSocket

    return {
      statusMessage: SUCCESS,
      responseBody: { message: 'Forum reply notification created successfully' },
    };
  }

  async createQuizResultNotification(
    userID: number,
    courseId : number,
    marksObtained: number,
    totalMarks: number,
    courseName: string, // Added courseName
  ): Promise<{ statusMessage: string; responseBody: any } | null> {
    const notificationType = await this.notificationRepository.findOne({
      where: { pk_notification_type_id: QUIZ_RESULT_NOTIFICATION_TYPE_ID },
    });
    const user = await this.userRepository.findOne({ where: { pk_user_id: userID } });

    if (!notificationType) {
      console.warn(`Notification template not found for type ID: ${QUIZ_RESULT_NOTIFICATION_TYPE_ID}`);
      return {
        statusMessage: INTERNAL_SERVER_ERROR,
        responseBody: { message: 'Quiz result notification template not found' },
      };
    }

    if (!user) {
      return {
        statusMessage: BAD_REQUEST,
        responseBody: { message: `User not found` },
      };
    }

    const userName = user.employee_name;
    const percentage = (marksObtained / totalMarks) * 100;

    const notificationVariables = {
      userName: userName,
      marksObtained: marksObtained,
      totalMarks: totalMarks,
      courseName: courseName,
    };

    if (percentage >= 50) {
      let resolvedNotificationText = notificationType.notification_text || '';
      try {
        for (const [key, value] of Object.entries(notificationVariables)) {
          resolvedNotificationText = resolvedNotificationText.replace(`$(${key})`, String(value));
        }
      } catch (error) {
        console.error('Error resolving notification message variables:', error);
      }

      const userNotification = this.userNotificationRepository.create({
        fk_user_id: user.pk_user_id,
        fk_notification_type_id: notificationType.pk_notification_type_id,
        notification_text: resolvedNotificationText,
        notification_variables: notificationVariables,
        redirected_to: `/Course/coursepage?Course_id=${courseId}`,
        created_date: new Date(),
      });

      await this.userNotificationRepository.save(userNotification);

      return {
        statusMessage: SUCCESS,
        responseBody: { notificationId : userNotification.pk_user_notification_id, message: 'Quiz result notification created successfully' },
      };
    }
    return null;
  }

  async sendCourseAssignedNotification(
    userID: number,
    courseName : string,
  ): Promise<{ statusMessage: string; responseBody: any }> {
    const user = await this.userRepository.findOne({
      where: { pk_user_id: userID },
    });

    const notificationType = await this.notificationRepository.findOne({
      where: { pk_notification_type_id: COURSE_ASSIGNED_NOTIFICATION_TYPE_ID },
    });

    if (!user) {
      return {
        statusMessage: BAD_REQUEST,
        responseBody: { message: `User with not found` },
      };
    }

    if (!notificationType) {
      console.warn(
        `Notification template not found for type ID: ${COURSE_ASSIGNED_NOTIFICATION_TYPE_ID}`,
      );
      return {
        statusMessage: INTERNAL_SERVER_ERROR,
        responseBody: { message: 'Course assigned notification template not found' },
      };
    }

    const notificationVariables = {
      userName: user.employee_name,
      courseName: courseName,
    };

    let resolvedNotificationText = notificationType.notification_text || '';
    try {
      for (const [key, value] of Object.entries(notificationVariables)) {
        resolvedNotificationText = resolvedNotificationText.replace(`$(${key})`, String(value));
      }
    } catch (error) {
      console.error('Error resolving notification message variables:', error);
    }

    const userNotification = this.userNotificationRepository.create({
      fk_user_id: user.pk_user_id,
      fk_notification_type_id: notificationType.pk_notification_type_id,
      notification_variables: notificationVariables,
      notification_text: resolvedNotificationText,
      redirected_to: '/course',
      created_date: new Date(),
    });

    await this.userNotificationRepository.save(userNotification);

    return {
      statusMessage: SUCCESS,
      responseBody: { notificationId : userNotification.pk_user_notification_id,message: 'Course assigned notification sent successfully' },
    };
  }
}