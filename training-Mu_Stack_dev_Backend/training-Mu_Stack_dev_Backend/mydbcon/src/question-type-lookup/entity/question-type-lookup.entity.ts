import { QuestionTypeMapping } from 'src/question-type-mapping/entity/question-type-mapping.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, ManyToOne, JoinColumn } from 'typeorm';

@Entity('question_type_lookup',{ schema: 'mustack' })
export class QuestionType {
  @PrimaryGeneratedColumn()
  pk_question_type_id: number;

  @Column({ type: 'varchar', length: 255 })
  question_type_description: string;

  @Column({ type: 'int' })
  created_by: number;

  @CreateDateColumn({type: 'timestamp', default: ()=> 'CURRENT_TIMESTAMP'})
  created_date: Date;

  @Column({ type: 'int', nullable: true })
  updated_by: number;

  @UpdateDateColumn({type: 'timestamp', nullable:true})
  updated_date: Date;

  @Column({ type: 'text', nullable: true })
  comments: string;

  @OneToMany(() => QuestionTypeMapping, (mapping) => mapping.questionType)
  questionTypeMappings: QuestionTypeMapping[];

  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'created_by' })
  createdBy: UserDetails;
  
  @ManyToOne(() => UserDetails)
  @JoinColumn({ name: 'updated_by' })
  updatedBy: UserDetails;
}
