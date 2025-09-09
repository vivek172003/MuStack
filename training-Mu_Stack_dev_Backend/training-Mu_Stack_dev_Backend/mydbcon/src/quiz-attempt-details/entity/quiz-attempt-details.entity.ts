import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, JoinColumn } from 'typeorm';
import { UserCourseMapping } from 'src/user-course-mapping/entity/employee-course.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
  
  @Entity('quiz_attempt_details',{ schema: 'mustack' })
  export class QuizAttempt{
    @PrimaryGeneratedColumn()
    pk_quiz_attempt_id: number;

    @Column()
    fk_user_course_map_id: number;
  
    @ManyToOne(() => UserCourseMapping, (userCourse) => userCourse.quizAttempts, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'fk_user_course_map_id' })
    userCourseMapping: UserCourseMapping;
  
    @Column({ type: 'json' })
    attempt_snapshot: any;
  
    @Column({ type: 'int' })
    marks_obtained: number;
  
    @Column({ type: 'int' })
    total_marks: number;
  
    @Column({ type: 'int' })
    created_by: number;
  
    @CreateDateColumn({type: 'timestamp', default: ()=> 'CURRENT_TIMESTAMP'})
    created_date: Date;
  
    @Column({ type: 'text', nullable: true })
    comments: string;

    @ManyToOne(() => UserDetails)
    @JoinColumn({ name: 'created_by' })
    createdBy: UserDetails;
  }
  