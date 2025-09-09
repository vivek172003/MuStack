import { RequestStatusLookup  } from 'src/request-status-lookup/entity/employee-request-status.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
 
@Entity('user_request_mapping',{ schema: 'mustack' })
export class UserRequestMapping {
  @PrimaryGeneratedColumn()
  pk_user_request_id: number;
 
  @Column()
  employee_id: string;
 
  @Column()
  employee_name: string;
 
  @Column()
  email: string;
 
  @Column({nullable:true})
  phone_number: string;
 
  @Column({default: 1})
  fk_user_request_status_id:number;
 
  @Column({nullable: true})
  request_status_comment:string;
 
  @Column({nullable: true})
  fk_action_taker_id:number;
 
  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;
 
  @Column({nullable: true})
  updated_by: number;
 
  @Column({ type: 'timestamp', nullable: true })
  updated_date: Date;
 
  @Column({ type: 'text', nullable: true })
  comments: string;
 
  @ManyToOne(() => RequestStatusLookup , (user) => user.userRequestMapping, { eager: true })
  @JoinColumn({ name: 'fk_employee_request_status_id' })
  userRequestStatus: RequestStatusLookup ;
 
  @ManyToOne(() => UserDetails, (user) => user.userRequestMapping, { eager: true })
  @JoinColumn({ name: 'fk_action_taker_id' })
  actiontaker: UserDetails;
  
  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'updated_by' })
  updatedBy: UserDetails;
}
 
 