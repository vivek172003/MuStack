import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { UserDetails } from '../../user-details/entity/employee.entity';
import { CoursesLookup } from '../../courses-lookup/entity/courses.entity';
import { NotesDetails } from '../../notes-details/entity/notes.entity';
import { QuizAttempt } from 'src/quiz-attempt-details/entity/quiz-attempt-details.entity';

@Entity('user_course_mapping',{ schema: 'mustack' })
export class UserCourseMapping{
  @PrimaryGeneratedColumn()
  pk_user_course_map_id: number;

  @Column()
  fk_user_id:number

  @Column()
  fk_course_id:number 

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  start_date: Date

  @Column({nullable : true})
  ratings : number

  @Column({nullable : true})
  feedback_description : string

  @Column({ type: 'timestamp',nullable:true })
  due_date : Date

  @Column({nullable : true})
  completion_date:Date

  @Column()
  created_by: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;

  @Column({nullable : true})
  updated_by: number;

  @Column({ type: 'timestamp', nullable: true })
  updated_date: Date;

  @Column({nullable: true })
  comments: string;

  @ManyToOne(() => UserDetails, (user) => user.userCourses, {onDelete: 'CASCADE' })
  @JoinColumn({name : "fk_user_id"})
  userDetails: UserDetails;

  @ManyToOne(() => CoursesLookup, (course) => course.userCourseMapping, { onDelete: 'CASCADE' })
  @JoinColumn({name : "fk_course_id"})
  course: CoursesLookup;

  @OneToMany(() => QuizAttempt, (quizAttempt) => quizAttempt.userCourseMapping,{ cascade: true})
  quizAttempts: QuizAttempt[];

  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'created_by' })
  createdBy: UserDetails;
  
  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'updated_by' })
  updatedBy: UserDetails;
}
