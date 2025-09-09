import { Entity, PrimaryGeneratedColumn,CreateDateColumn,UpdateDateColumn, Column, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { UserNotificationMapping } from '../../user-notification-mapping/entity/user-notification.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
 
@Entity('notification',{ schema: 'mustack' })
export class Notification {
  @PrimaryGeneratedColumn()
  pk_notification_type_id: number;
 
  @Column({ length: 100, nullable: true })
  notification_type: string;
 
  @Column({ length: 100, nullable: true })
  notification_text: string;
 
  @CreateDateColumn({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;
 
  @UpdateDateColumn({ type: 'timestamp', nullable: true })
  updated_date: Date;
 
  @Column({nullable:true})
  comments:string;

  @Column({nullable : true})
  @Column({nullable:true})
  created_by: number;

  @Column({nullable:true})
  updated_by: number;
 
  @OneToMany(() => UserNotificationMapping, (userNotification) => userNotification.notification, { cascade: true, onDelete: 'CASCADE' })
  userNotifications: UserNotificationMapping[];
 
  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'created_by' })
  createdBy: UserDetails;
  
  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'updated_by' })
  updatedBy: UserDetails;
 
 
}