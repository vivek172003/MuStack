import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany} from 'typeorm';
import { UserRequestMapping } from 'src/user-request-mapping/entity/employee-request.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Entity('request_status_lookup',{ schema: 'mustack' })
export class RequestStatusLookup {
  @PrimaryGeneratedColumn()
  pk_user_request_status_id: number;

  @Column({ type: 'varchar' })
  user_request_status_text: string;

  @Column()
  created_by: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;

  @Column({ nullable: true })
  updated_by: number;

  @Column({ type: 'timestamp', nullable: true })
  updated_date: Date;

  @Column({ type: 'text', nullable: true })
  comments: string;

  @ManyToOne(() => UserDetails, { eager: true })
  @JoinColumn({ name: 'created_by' })
  createdBy: UserDetails;

  @ManyToOne(() => UserDetails, { eager: true })
  @JoinColumn({ name: 'updated_by' })
  updatedBy: UserDetails;

  @OneToMany(() => UserRequestMapping, (userRequest) => userRequest.userRequestStatus)
  userRequestMapping: UserRequestMapping[];

}
