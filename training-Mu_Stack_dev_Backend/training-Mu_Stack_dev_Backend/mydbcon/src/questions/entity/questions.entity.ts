import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn, JoinColumn, OneToMany} from 'typeorm';
import { Options } from 'src/question-options/entity/options.entity';
import {TopicCourseMapping } from 'src/topic_course_mapping/entity/topic_course_mapping.entity';
import { QuestionTypeMapping } from 'src/question-type-mapping/entity/question-type-mapping.entity';
import { UserFlashcardDetails } from 'src/user-flashcard-details/entity/user-flashcard-details.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Entity('questions',{ schema: 'mustack' })
export class Question {
  @PrimaryGeneratedColumn()
  pk_question_id: number;

  @Column()
  fk_topic_course_mapping_id: number;

  @Column({ type:'text', nullable:true})
  question_text: string;

  @Column({ default: true })
  is_active: boolean;

  @Column()
  created_by: number;

  @CreateDateColumn({ type: 'timestamp' })
  created_date: Date;

  @Column({ nullable: true })
  updated_by: number;

  @UpdateDateColumn({ type: 'timestamp' ,nullable:true})
  updated_date: Date;

  @ManyToOne(() => TopicCourseMapping, (topic_course_mapping) => topic_course_mapping.ques, { onDelete: 'CASCADE' })
  @JoinColumn({name : "fk_topic_course_mapping_id"})
  topicCourseMapping: TopicCourseMapping;

  @OneToMany(() => Options, (option) => option.question, { cascade: true })
  options: Options[];

  @Column({ nullable: true })
  comments: string;

  @OneToMany(() => QuestionTypeMapping, (mapping) => mapping.questionEntity)
  questionTypeMapping: QuestionTypeMapping[];

  @OneToMany(() => UserFlashcardDetails, (flashcard) => flashcard.fk_question)
  flashcards: UserFlashcardDetails[];

  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'created_by' })
  createdByUser: UserDetails;
  
  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'updated_by' })
  updatedByUser: UserDetails;
}
