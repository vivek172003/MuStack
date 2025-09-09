import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { ForumReply } from 'src/forum-replies/entity/forum-replies.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { CoursesLookup } from 'src/courses-lookup/entity/courses.entity';
import { BaseEntity } from 'src/createdupdated/base.entity';

@Entity('forum',{ schema: 'mustack' })
export class Forum extends BaseEntity {
  @PrimaryGeneratedColumn()
  pk_forum_id: number;

  @Column()
  fk_user_id: number;

  @Column({ type: 'varchar', length: 25 })
  forum_title: string;

  @Column({ type: 'text' })
  forum_text: string;

  @Column()
  fk_course_id: number;
  
  @ManyToOne(() => CoursesLookup, (course) => course.forums)  // Changed property name to 'forums'
  @JoinColumn({ name: "fk_course_id" })
  course: CoursesLookup;


  @ManyToOne(() => UserDetails, user => user.forums)
  @JoinColumn({ name: 'fk_user_id' }) // This should match your DB column
  userDetails: UserDetails;

  @OneToMany(() => ForumReply, (reply) => reply.forum, { cascade: true})
  forumReply: ForumReply[];
  
  
}
 