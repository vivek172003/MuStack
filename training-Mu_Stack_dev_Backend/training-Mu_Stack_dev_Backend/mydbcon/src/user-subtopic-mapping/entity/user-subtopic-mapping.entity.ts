import { Entity, PrimaryGeneratedColumn, Column, ManyToOne,JoinColumn } from 'typeorm';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { Subtopic } from 'src/subtopics-lookup/entity/subtopics.entity';
import { BaseEntity } from 'src/createdupdated/base.entity';

@Entity('user_subtopic_mapping',{ schema: 'mustack' })
export class UserSubtopicMapping extends BaseEntity{
  @PrimaryGeneratedColumn()
  pk_user_subtopic_map_id: number;

  @Column()
  fk_user_id:number;

  @Column()
  fk_subtopic_id:number;

  @ManyToOne(() => UserDetails, (userDetails) => userDetails.userSubtopicMappings)
  @JoinColumn({name : "fk_user_id"})
  fk_user: UserDetails;

  @ManyToOne(() => Subtopic, (subtopic) => subtopic.userSubtopicMappings)
  @JoinColumn({name : "fk_subtopic_id"})
  fk_subtopic: Subtopic;

  @Column({ type: 'boolean', default: true })
  is_completed: boolean;

 
}
