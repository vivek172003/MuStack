import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn, OneToMany, JoinColumn } from 'typeorm';
import { Subtopic } from 'src/subtopics-lookup/entity/subtopics.entity';
import { KnowledgeTestAttemptDetails } from 'src/knowledge-test-attempt-details/entity/attempt.entity';
import { UserTopicMapping} from 'src/user-topic-mapping/entity/employee-topic-map.entity';
import { TopicCourseMapping } from 'src/topic_course_mapping/entity/topic_course_mapping.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';


@Entity('topics_lookup',{ schema: 'mustack' })
export class TopicLookup {
  @PrimaryGeneratedColumn()
  pk_topic_id: number;

  @Column({ type: 'varchar', length: 255 })
  topic_name: string;

  @Column({default : false})
  is_active : boolean;

  @Column()
  created_by: number;


  @CreateDateColumn({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;

  @Column({nullable:true })
  updated_by: number;

  @UpdateDateColumn({nullable:true})
  updated_date: Date;

  @Column({nullable:true})
  comments: string;

  @OneToMany(() => Subtopic, (subtopic) => subtopic.topicLookup, { cascade: true })
  subtopics: Subtopic[];

  @OneToMany(() => UserTopicMapping, (userTopicMapping) => userTopicMapping.topicLookup, { cascade: true })
  userTopicMaps: UserTopicMapping[];

  @OneToMany(() => TopicCourseMapping,(topic) => topic.topicLookup,{cascade : true})
  topicCourseMap: TopicCourseMapping[];

  @OneToMany(() => KnowledgeTestAttemptDetails, (knowledgeTestAttempt) => knowledgeTestAttempt.fk_user_topic_map_id, {cascade : true})
  attempts: KnowledgeTestAttemptDetails[];

  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'created_by' })
  createdBy: UserDetails;
  
  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'updated_by' })
  updatedBy: UserDetails;
}
