import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { ForumReply } from 'src/forum-replies/entity/forum-replies.entity';

@Entity('forum_reply_upvotes',{ schema: 'mustack' })
export class ForumReplyUpvote {
  @PrimaryGeneratedColumn()
  pk_upvote_id: number;

  @Column()
  fk_forum_reply_id:number;

  @Column()
  fk_user_id:number;

  @ManyToOne(() => UserDetails, (user)=> user.upVote,{ onDelete: 'CASCADE' })
  @JoinColumn({name: "fk_user_id"})
  userDetails: UserDetails;

  @ManyToOne(() => ForumReply, (reply)=> reply.upVote,{ onDelete: 'CASCADE' })
  @JoinColumn({name: "fk_forum_reply_id"})
  forumReply: ForumReply;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;

  @Column({ type: 'timestamp',nullable : true})
  updated_date: Date;

  
}
