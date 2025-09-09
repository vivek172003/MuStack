import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn, JoinColumn, Unique } from 'typeorm';
import { Question } from 'src/questions/entity/questions.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Entity('question_options',{ schema: 'mustack'})
@Unique(['fk_question_id', 'option_content']) 
export class Options {
  @PrimaryGeneratedColumn()
  pk_option_id: number;

  @Column()
  fk_question_id: number;

  @Column({type : "text"})
  option_content: string;

  @Column({nullable:true})
  option_explanation: string;

  @Column({ default: false, nullable:true })
  is_correct: boolean;

  @Column()
  created_by:number;

  @CreateDateColumn({type:'timestamp'})
  created_date: Date;

  @Column({ nullable: true })
  updated_by: number;

  @UpdateDateColumn({type:'timestamp',nullable:true})
  updated_date: Date;

  @Column({nullable:true})
  comments: string;

  @ManyToOne(() => Question, (question) => question.options, { onDelete: 'CASCADE' })
  @JoinColumn({name : "fk_question_id"})
  question: Question;

  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'created_by' })
  createdBy: UserDetails;
  
  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'updated_by' })
  updatedBy: UserDetails;
}
