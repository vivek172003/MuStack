import {Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn} from 'typeorm';
import { UserTopicMapping } from 'src/user-topic-mapping/entity/employee-topic-map.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
  
@Entity('knowledge_test_attempt_details',{ schema: 'mustack' })
export class KnowledgeTestAttemptDetails {
  @PrimaryGeneratedColumn()
  pk_knowledge_test_attempt_id: number;

  @Column()
  fk_user_topic_map_id: number;

  @Column({ type: 'json' })
  attempt_snapshot: any;

  @Column()
  marks_obtained: number;

  @Column()
  total_marks: number;

  @Column()
  created_by: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;


  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP',nullable:true })
  updated_date: Date;

  @Column({ type: 'text', nullable: true })
  comments: string;
  
  @ManyToOne(() => UserTopicMapping, (userTopicMapping) => userTopicMapping.knowledgeTestAttempts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_user_topic_map_id' })
  userTopicMapping: UserTopicMapping;

  @ManyToOne(() => UserDetails)
@JoinColumn({ name: 'created_by' })
createdBy: UserDetails;
 

}