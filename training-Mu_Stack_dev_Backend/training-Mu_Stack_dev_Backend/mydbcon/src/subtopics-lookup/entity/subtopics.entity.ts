import { Entity, PrimaryGeneratedColumn, Column, ManyToOne ,JoinColumn,OneToMany } from 'typeorm';
import { TopicLookup } from 'src/topics-lookup/entity/topics.entity';
import { UserSubtopicMapping } from 'src/user-subtopic-mapping/entity/user-subtopic-mapping.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Entity('subtopic_lookup',{ schema: 'mustack' })
export class Subtopic {
  @PrimaryGeneratedColumn()
  pk_subtopic_id: number;

  @Column()
  fk_topic_id: number

  @ManyToOne(() => TopicLookup, (topic) => topic.subtopics, { onDelete: 'CASCADE' })
  @JoinColumn({name : "fk_topic_id"})
  topicLookup: TopicLookup;


  @Column()
  subtopic_name: string;

  @Column({ type: 'json',nullable:true })
  subtopic_content: {
      heading:string;
      content:string[];
      language: string;
      codeSnippet: string[];
    }[];

  @Column()
  created_by: number;

  @Column()
  is_active:boolean;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;

  @Column({nullable:true})
  updated_by: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  updated_date: Date;

  @Column({nullable:true})
  comments: string;

  @OneToMany(() => UserSubtopicMapping, (mapping) => mapping.fk_subtopic,{ cascade: true})
  userSubtopicMappings: UserSubtopicMapping[];

  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'created_by' })
  createdBy: UserDetails;
  
  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'updated_by' })
  updatedBy: UserDetails;
}
