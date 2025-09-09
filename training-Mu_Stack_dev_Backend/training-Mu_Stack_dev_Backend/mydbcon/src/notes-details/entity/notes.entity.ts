import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { TopicCourseMapping } from '../../topic_course_mapping/entity/topic_course_mapping.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { UserCourseMapping } from 'src/user-course-mapping/entity/employee-course.entity';
import { UserTopicMapping } from 'src/user-topic-mapping/entity/employee-topic-map.entity';

@Entity('notes_details',{ schema: 'mustack' })
export class NotesDetails {
  @PrimaryGeneratedColumn()
  pk_note_id: number;

  @Column()
  fk_topic_course_mapping_id: number;

  @Column()
  fk_user_id: number;

  @Column()
  note_title: string;

  @Column({ type: 'text' })
  note_text: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;

  @Column({ type: 'timestamp', nullable: true })
  updated_date: Date;

  @ManyToOne(() => UserDetails, (user) => user.notes)
  @JoinColumn({ name: "fk_user_id" })
  userDetails: UserDetails;

  @ManyToOne(() => TopicCourseMapping, (mapping) => mapping.notes)
  @JoinColumn({ name: "fk_topic_course_mapping_id" })
  topicCourseMapping: TopicCourseMapping;

}