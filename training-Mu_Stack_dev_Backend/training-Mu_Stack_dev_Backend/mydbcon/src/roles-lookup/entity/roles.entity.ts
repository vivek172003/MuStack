import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { RoleFunction } from 'src/role-function-mapping/entity/role-function.entity';
import { UserRoleMapping } from 'src/user-role-mapping/entity/employee-role.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Entity('roles_lookup',{ schema: 'mustack' })
export class RolesLookup {
  @PrimaryGeneratedColumn()
  pk_role_id: number;

  @Column({ type: 'varchar', length: 255, unique: true })
  role_name: string;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column()
  created_by: number;

  @CreateDateColumn({ type: 'timestamp' })
  created_date: Date;

  @Column({nullable:true})
  updated_by: number;

  @UpdateDateColumn({ type: 'timestamp', nullable: true })
  updated_date: Date;

  @Column({ type: 'text', nullable: true })
  comments: string;

  @OneToMany(() => RoleFunction, (roleFunction) => roleFunction.role,{ cascade: true})
  roleFunction: RoleFunction[];

  @OneToMany(() => UserRoleMapping, (employeeRole) => employeeRole.role,{ cascade: true})
  userRoleMapping: UserRoleMapping[];

  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'created_by' })
  createdBy: UserDetails;
  
  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'updated_by' })
  updatedBy: UserDetails;
}
