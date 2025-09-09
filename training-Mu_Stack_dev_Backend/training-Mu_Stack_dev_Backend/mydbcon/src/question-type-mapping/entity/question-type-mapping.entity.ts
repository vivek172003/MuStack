import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Question } from 'src/questions/entity/questions.entity';
import { QuestionType } from 'src/question-type-lookup/entity/question-type-lookup.entity';
import { BaseEntity } from 'src/createdupdated/base.entity';

@Entity('question_type_mapping',{ schema: 'mustack' })
export class QuestionTypeMapping extends BaseEntity {
  @PrimaryGeneratedColumn()
  pk_question_type_map_id: number;

  @Column()
  fk_question_id:number;

  @Column()
  fk_question_type_id:number;

  @ManyToOne(() => Question, (question) => question.questionTypeMapping, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_question_id' })
  questionEntity: Question;

  @ManyToOne(() => QuestionType, (questionType) => questionType.questionTypeMappings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_question_type_id' })
  questionType: QuestionType;

}
