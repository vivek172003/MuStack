import { Entity,OneToMany, PrimaryGeneratedColumn,UpdateDateColumn, Column, ManyToOne, CreateDateColumn, JoinColumn } from 'typeorm';
import { Forum } from 'src/forum/entity/forum.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { ForumReplyUpvote } from 'src/forum_reply_upvotes/entity/forum_reply_upvotes.entity';


@Entity('forum_replies',{ schema: 'mustack' })
export class ForumReply {
  @PrimaryGeneratedColumn()
  pk_forum_reply_id: number;

  @Column()
  fk_user_id: number;

  @Column()
  fk_forum_id: number;

  @Column({ type: 'text' })
  reply_text: string;

  @Column({default: 0 })
  upvote_count:number;

  @Column()
  created_by: number;

  @CreateDateColumn({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;

  @Column({ nullable: true })
  updated_by: number;

  @UpdateDateColumn({ type: 'timestamp', nullable: true })
  updated_date: Date;

  @Column({nullable:true})
  comments:string;

  @ManyToOne(() => Forum, (forum) => forum.forumReply, { onDelete: 'CASCADE' })
  @JoinColumn({name : "fk_forum_id"})
  forum: Forum;

  @ManyToOne(() => UserDetails, (user) => user.forumReplies) 
  @JoinColumn({ name: 'fk_user_id' }) 
  user: UserDetails;

  @OneToMany(() => ForumReplyUpvote, (upvote) => upvote.forumReply, { cascade: true})
  upVote: ForumReplyUpvote[];


  @ManyToOne(() => UserDetails)
@JoinColumn({ name: 'created_by' })
createdBy: UserDetails;
 
@ManyToOne(() => UserDetails)
@JoinColumn({ name: 'updated_by' })
updatedBy: UserDetails;
}

 