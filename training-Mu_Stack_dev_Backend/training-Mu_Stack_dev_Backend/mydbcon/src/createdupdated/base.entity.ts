import { Entity, Column, ManyToOne, CreateDateColumn, UpdateDateColumn, JoinColumn } from 'typeorm';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Entity()
export abstract class BaseEntity {
  @Column({type:'int',nullable:true})
  created_by: number;

  @CreateDateColumn({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;

  @Column({ type:'int', nullable: true })
  updated_by: number;

  @UpdateDateColumn({ type: 'timestamp', nullable: true })
  updated_date: Date;

  @Column({ type: 'text',nullable: true })
  comments: string;

  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'created_by' })
  createdBy: UserDetails;

  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'updated_by' })
  updatedBy: UserDetails;
}