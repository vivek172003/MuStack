
import { Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from './entity/notification.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Injectable()
export class NotificationService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(UserDetails)
        private readonly employeeRepository: Repository<UserDetails>,
  ) {}

  async create(createNotificationDto: CreateNotificationDto): Promise<any> { // Change return type to any
    try {
      const user = await this.employeeRepository.findOne({
        where: { pk_user_id: createNotificationDto.createdBy },
      });
      
      if (!user) {
        throw new NotFoundException('User not found');
      }
      const notification = this.notificationRepository.create({
        notification_type: createNotificationDto.notificationType, // Changed to snake_case for entity
        notification_text: createNotificationDto.notificationText, // Changed to snake_case for entity
        comments: createNotificationDto.comments,
      });
      const savedNotification = await this.notificationRepository.save(notification);
      return this.convertToCamelCase(savedNotification);
    } catch (error) {
      console.error('Error creating notification:', error);
      throw new InternalServerErrorException('Failed to create notification');
    }
  }

  async findAll(): Promise<any[]> {
    try {
      const notifications = await this.notificationRepository.find();
      return notifications.map(this.convertToCamelCase);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      throw new InternalServerErrorException('Failed to fetch notifications');
    }
  }

  async findOne(id: number): Promise<any> {
    try {
      const notification = await this.notificationRepository.findOne({ where: { pk_notification_type_id: id } }); // Changed to snake_case for entity
      if (!notification) {
        throw new NotFoundException(`Notification with ID ${id} not found`);
      }
      return this.convertToCamelCase(notification);
    } catch (error) {
      console.error(`Error finding notification with ID ${id}:`, error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to fetch notification');
    }
  }

  async update(id: number, updateNotificationDto: UpdateNotificationDto): Promise<any> {
    try {
      const notification = await this.notificationRepository.findOne({ where: { pk_notification_type_id: id } }); // Changed to snake_case for entity

      if (!notification) {
        throw new NotFoundException(`Notification with ID ${id} not found`);
      }

      if (updateNotificationDto.notificationType !== undefined) {
        notification.notification_type = updateNotificationDto.notificationType; // Changed to snake_case for entity
      }
      if (updateNotificationDto.notificationText !== undefined) {
        notification.notification_text = updateNotificationDto.notificationText; // Changed to snake_case for entity
      }
      if (updateNotificationDto.comments !== undefined) {
        notification.comments = updateNotificationDto.comments;
      }

      const updatedNotification = await this.notificationRepository.save(notification);
      return this.convertToCamelCase(updatedNotification);
    } catch (error) {
      console.error(`Error updating notification with ID ${id}:`, error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update notification');
    }
  }

  async remove(id: number): Promise<{message : string}> {
    try {
      const result = await this.notificationRepository.delete(id);
      if (result.affected === 0) {
        throw new NotFoundException(`Notification with ID ${id} not found`);
      }
      return { message: `Notification with ID ${id} deleted successfully` };
    } catch (error) {
      console.error(`Error deleting notification with ID ${id}:`, error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to delete notification');
    }
  }

  private convertToCamelCase(notification: Notification): any {
    return {
      NotificationTypeId: notification.pk_notification_type_id, // Changed to snake_case for entity
      notificationType: notification.notification_type, // Changed to snake_case for entity
      notificationText: notification.notification_text, // Changed to snake_case for entity
      createdDate: notification.created_date, // Changed to snake_case for entity
      updatedDate: notification.updated_date, // Changed to snake_case for entity
      comments: notification.comments,
    };
  }
}
 