import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { RolesLookup } from 'src/roles-lookup/entity/roles.entity';

@Entity('user_role_mapping',{ schema: 'mustack' })
export class UserRoleMapping {
  @PrimaryGeneratedColumn()
  pk_user_role_map_id: number;

  @Column()
  fk_user_id:number;

  @Column()
  fk_role_id:number
 
  @Column({ default: true })
  is_active: boolean;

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

  @ManyToOne(() => UserDetails, (user) => user.userRoles, { onDelete: 'CASCADE' })
  @JoinColumn({name : "fk_user_id"})
  userDetails: UserDetails;

  @ManyToOne(() => RolesLookup, (role) => role.userRoleMapping, { onDelete: 'CASCADE' })
  @JoinColumn({name : "fk_role_id"})
  role: RolesLookup;

  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'created_by' })
  createdBy: UserDetails;
  
  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'updated_by' })
  updatedBy: UserDetails;
}
