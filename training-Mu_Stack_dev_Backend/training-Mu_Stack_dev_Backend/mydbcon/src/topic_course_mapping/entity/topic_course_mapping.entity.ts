import { Entity, PrimaryGeneratedColumn, ManyToOne, Column, OneToMany,JoinColumn } from 'typeorm';
import { CoursesLookup} from 'src/courses-lookup/entity/courses.entity';
import { TopicLookup } from 'src/topics-lookup/entity/topics.entity';
import { NotesDetails } from 'src/notes-details/entity/notes.entity';
import { Question } from 'src/questions/entity/questions.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';


@Entity('topic_course_mapping',{ schema: 'mustack' })
export class TopicCourseMapping {
  @PrimaryGeneratedColumn()
  pk_topic_course_mapping_id: number;

  @Column()
  fk_course_id: number

  @Column()
  fk_topic_id: number

  @Column()
  created_by: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;
  
  @Column({ nullable: true })
  comments: string;

  @OneToMany(() => NotesDetails, (note) => note.topicCourseMapping)
  notes: NotesDetails[];

  @OneToMany(() => Question, ques => ques.topicCourseMapping,{cascade : true})
  ques: Question[];

  @ManyToOne(() => CoursesLookup, (course) => course.topic_course_map)
  @JoinColumn({ name: "fk_course_id" })
  courseLookup: CoursesLookup;

  @ManyToOne(() => TopicLookup, (topic) => topic.topicCourseMap)
  @JoinColumn({name : "fk_topic_id"})
  topicLookup: TopicLookup;

  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'created_by' })
  createdBy: UserDetails;

}

 