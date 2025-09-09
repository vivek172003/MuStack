import { Entity, PrimaryGeneratedColumn, ManyToOne, Column, CreateDateColumn, UpdateDateColumn, JoinColumn } from 'typeorm';
import { RolesLookup } from 'src/roles-lookup/entity/roles.entity';
import { Function } from 'src/function-lookup/entity/function.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Entity('role_function_mapping',{ schema: 'mustack' })
export class RoleFunction {
  @PrimaryGeneratedColumn()
  pk_role_function_map_id: number;

  @Column()
  fk_role_id: number;

  @Column()
  fk_function_id: number;

  @ManyToOne(() => RolesLookup, (role) => role.roleFunction, { onDelete: 'CASCADE' })
  @JoinColumn({ name : "fk_role_id"})
  role: RolesLookup;

  // @ManyToOne(() => Function, (func) => func.roleFunction, {onDelete: 'CASCADE'})
  // @JoinColumn({ name : "fk_function_id"})
  // func: Function;

  @Column({ default: true })
  is_active: boolean;

  @Column()
  created_by: number;

  @CreateDateColumn({ type: 'timestamp' ,default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;

  @Column({ nullable: true })
  updated_by: number;

  @UpdateDateColumn({nullable: true})
  updated_date: Date;

  @Column({ nullable: true })
  comments: string;

  @ManyToOne(() => Function, func => func.roleFunction, { eager: true }) // Ensure eager loading if needed or rely on relations in find
  @JoinColumn({ name: 'fk_function_id' })
  function: Function; // TypeScript should recognize this as the related Function entity

  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'created_by' })
  createdBy: UserDetails;
  
  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'updated_by' })
  updatedBy: UserDetails;
}
