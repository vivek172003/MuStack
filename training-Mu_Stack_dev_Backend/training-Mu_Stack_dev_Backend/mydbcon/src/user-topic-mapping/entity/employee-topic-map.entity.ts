import { Entity, PrimaryGeneratedColumn, ManyToOne, JoinColumn, Column,OneToMany} from 'typeorm';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { TopicLookup } from 'src/topics-lookup/entity/topics.entity';
import { NotesDetails } from 'src/notes-details/entity/notes.entity';
import { KnowledgeTestAttemptDetails } from 'src/knowledge-test-attempt-details/entity/attempt.entity';

@Entity('user_topic_mapping',{ schema: 'mustack' })
export class UserTopicMapping {
  @PrimaryGeneratedColumn()
  pk_user_topic_map_id: number;

  @Column({nullable:true})
  fk_user_id: number

  @Column({nullable:true})
  fk_topic_id: number

  @Column()
  created_by: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;

  @Column({type: 'int',nullable:true})
  updated_by: number;

  @Column({ type: 'timestamp', nullable: true })
  updated_date: Date;

  @Column({ type: 'text', nullable: true })
  comments: string;

  @ManyToOne(() => UserDetails, (user) => user.userTopicMapping, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_user_id' })
  userDetails: UserDetails;

  @ManyToOne(() => TopicLookup, (topic) => topic.userTopicMaps, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_topic_id' })
  topicLookup: TopicLookup;

  @OneToMany(() => KnowledgeTestAttemptDetails , (user) => user.userTopicMapping,{cascade:true})
  knowledgeTestAttempts:  KnowledgeTestAttemptDetails[];

  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'created_by' })
  createdBy: UserDetails;
  
  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'updated_by' })
  updatedBy: UserDetails;
}
