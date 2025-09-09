import { 
    Entity, 
    PrimaryGeneratedColumn, 
    Column, 
    ManyToOne, 
    CreateDateColumn, 
    UpdateDateColumn, 
    JoinColumn
  } from 'typeorm';
  import { UserDetails } from 'src/user-details/entity/employee.entity';
  import { Question } from 'src/questions/entity/questions.entity';
  
  @Entity('user_flashcard_details',{ schema: 'mustack' })
  export class UserFlashcardDetails {
    @PrimaryGeneratedColumn()
    pk_flashcard_status_id: number;

    @Column()
    fk_user_id:number;
    
    @Column()
    fk_question_id: number;
  
    @ManyToOne(() => UserDetails, (user) => user.flashcards, { onDelete: 'CASCADE' })
    @JoinColumn({name : 'fk_user_id'})
    fk_user: UserDetails;
  
    @ManyToOne(() => Question, (question) => question.flashcards, { onDelete: 'CASCADE' })
    @JoinColumn({name : 'fk_question_id'})
    fk_question: Question;
  
    @Column({ type: 'boolean', default: false })
    flashcard_status: boolean;
  
    @Column({ type: 'int',nullable:true })
    created_by: number;
  
    @CreateDateColumn({type: 'timestamp', default: ()=> 'CURRENT_TIMESTAMP'})
    created_date: Date;
  
    @UpdateDateColumn({type: 'timestamp', nullable:true})
    updated_date: Date;
  
    @Column({ type: 'text', nullable: true })
    comments: string;

    @ManyToOne(() => UserDetails)
    @JoinColumn({ name: 'created_by' })
    createdBy: UserDetails;
    
    @ManyToOne(() => UserDetails)
    @JoinColumn({ name: 'updated_by' })
    updatedBy: UserDetails;
  }
  