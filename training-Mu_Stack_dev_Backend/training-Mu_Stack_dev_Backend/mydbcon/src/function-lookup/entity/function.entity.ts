import {Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn,OneToMany, ManyToOne, JoinColumn} from 'typeorm';
import { RoleFunction } from 'src/role-function-mapping/entity/role-function.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
  
  @Entity('function_lookup',{ schema: 'mustack' })
  export class Function{
    @PrimaryGeneratedColumn()
    pk_function_id: number;
  
    @Column({ type: 'varchar', length: 255,nullable : true})
    function_name: string;
  
    @Column({ type: 'varchar', length: 500 , nullable:true})
    function_description: string;
  
    @Column({ type: 'boolean', default: true })
    is_active: boolean;
  
    @Column()
    created_by: number;
  
    @CreateDateColumn({ type: 'timestamp' ,default: () => 'CURRENT_TIMESTAMP' })
    created_date: Date;
  
    @Column({nullable:true})
    updated_by: number;
  
    @UpdateDateColumn({ type: 'timestamp', nullable: true })
    updated_date: Date;

    @Column({nullable:true})
    comments:string;

    @OneToMany(() => RoleFunction, (roleFunction) => roleFunction.function)
    roleFunction: RoleFunction[];

    @ManyToOne(() => UserDetails)
    @JoinColumn({ name: 'created_by' })
    createdBy: UserDetails;
 
    @ManyToOne(() => UserDetails)
    @JoinColumn({ name: 'updated_by' })
    updatedBy: UserDetails;
  }
  