import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { UserDetails } from '../../user-details/entity/employee.entity';
import { Notification } from '../../notification/entity/notification.entity';
 
@Entity('user_notification_mapping',{ schema: 'mustack' })
export class UserNotificationMapping {
  @PrimaryGeneratedColumn()
  pk_user_notification_id: number;
 
  @Column()
  fk_user_id: number
 
  @Column()
  fk_notification_type_id: number
 
  @Column({nullable : true})
  notification_text : string;
 
 
  @Column({ type: 'jsonb', nullable: true })
  notification_variables: Record<string, any> | null;
 
  @Column({ length: 250, nullable: true })
  redirected_to: string;
 
  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;
 
  @Column({ type: 'timestamp', nullable: true })
  is_seen_date: Date | null;
 
  @Column({type: 'varchar', length:255,nullable : true})
  comments:string | null;

  @ManyToOne(() => UserDetails, (userDetails) => userDetails.notifications, { eager: true })
  @JoinColumn({ name: 'fk_user_id' })
  userDetails: UserDetails | null;
 
  @ManyToOne(() => Notification, (notification) => notification.userNotifications, {onDelete:"CASCADE"})
  @JoinColumn({ name: 'fk_notification_type_id' })
  notification: Notification | null;
  
}
