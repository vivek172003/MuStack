import { UserCourseMapping } from 'src/user-course-mapping/entity/employee-course.entity';
import { Forum } from 'src/forum/entity/forum.entity';
import { ReferenceMaterial } from 'src/reference-materials/entity/materials.entity';
import { Entity, PrimaryGeneratedColumn, Column, OneToMany, JoinColumn, ManyToOne} from 'typeorm';
import { TopicCourseMapping } from 'src/topic_course_mapping/entity/topic_course_mapping.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Entity('courses_lookup',{ schema: 'mustack' })
export class CoursesLookup {
  @PrimaryGeneratedColumn()
  pk_course_id: number;

  @Column({ type: 'varchar', length: 255})
  course_title: string;

  @Column({ type : "text",nullable: true})
  course_description: string;

  @Column({ type: 'jsonb' , nullable: false, default: () => `'{"duration":30,"metrics":"days"}'` })
  course_duration:{
    duration:number;
    metrics:string;
  };

  @Column({ type: 'text' ,nullable :true})
  prerequisite: string;

  @Column({ type : 'jsonb',nullable: true})
  course_intro: {
    heading:string;
    content:string[];
  }[];

  @Column({ default: true })
  is_active: boolean;

  @Column()
  created_by: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;

  @Column({nullable:true})
  updated_by: number;

  @Column({ type: 'timestamp', nullable: true })
  updated_date: Date;

  @Column({ type: 'text', nullable: true })
  comments: string;

  @OneToMany(() => UserCourseMapping, (mapping) => mapping.course,{ cascade: true})
  userCourseMapping: UserCourseMapping[];

  // @ManyToMany(() => TopicLookup, (topic) => topic.course)
  // topics: TopicLookup[];

  @OneToMany(() => TopicCourseMapping, (topic_course_map) => topic_course_map.courseLookup,{ cascade: true})
  topic_course_map: TopicCourseMapping[];

  @OneToMany(() => ReferenceMaterial, (material) => material.course,{ cascade: true})
  referenceMaterials: ReferenceMaterial[];

  @OneToMany(() => Forum, (forumReply) => forumReply.course,{ cascade: true})
  forums: Forum[];

  // courses_lookup
@ManyToOne(() => UserDetails)
@JoinColumn({ name: 'created_by' })
createdBy: UserDetails;

@ManyToOne(() => UserDetails)
@JoinColumn({ name: 'updated_by' })
updatedBy: UserDetails;

    
}
