import { Entity, PrimaryGeneratedColumn, Column, OneToMany, JoinColumn, ManyToOne } from 'typeorm';
import { Forum } from 'src/forum/entity/forum.entity';
import { UserRoleMapping } from 'src/user-role-mapping/entity/employee-role.entity';
import { UserCourseMapping } from 'src/user-course-mapping/entity/employee-course.entity';
import { UserNotificationMapping } from 'src/user-notification-mapping/entity/user-notification.entity';
import { ForumReply } from 'src/forum-replies/entity/forum-replies.entity';
import { UserRequestMapping } from 'src/user-request-mapping/entity/employee-request.entity';
import { UserTopicMapping } from 'src/user-topic-mapping/entity/employee-topic-map.entity';
import { NotesDetails } from 'src/notes-details/entity/notes.entity';
import { UserSubtopicMapping } from 'src/user-subtopic-mapping/entity/user-subtopic-mapping.entity';
import { UserFlashcardDetails } from 'src/user-flashcard-details/entity/user-flashcard-details.entity';
import { ForumReplyUpvote } from 'src/forum_reply_upvotes/entity/forum_reply_upvotes.entity';
import { CoursesLookup } from 'src/courses-lookup/entity/courses.entity';
import { KnowledgeTestAttemptDetails } from 'src/knowledge-test-attempt-details/entity/attempt.entity'
import { Options } from 'src/question-options/entity/options.entity';
import { QuestionType } from 'src/question-type-lookup/entity/question-type-lookup.entity';
import { QuestionTypeMapping } from 'src/question-type-mapping/entity/question-type-mapping.entity';
import { Question } from 'src/questions/entity/questions.entity';
import { QuizAttempt } from 'src/quiz-attempt-details/entity/quiz-attempt-details.entity';
import { ReferenceMaterial } from 'src/reference-materials/entity/materials.entity';
import { RequestStatusLookup } from 'src/request-status-lookup/entity/employee-request-status.entity';
import { RoleFunction } from 'src/role-function-mapping/entity/role-function.entity';
import { RolesLookup } from 'src/roles-lookup/entity/roles.entity';
import { Subtopic } from 'src/subtopics-lookup/entity/subtopics.entity';
import { TopicCourseMapping } from 'src/topic_course_mapping/entity/topic_course_mapping.entity';
import { TopicLookup } from 'src/topics-lookup/entity/topics.entity';
import { Function } from 'src/function-lookup/entity/function.entity';
import { Notification } from 'src/notification/entity/notification.entity';

@Entity('user_details',{ schema: 'mustack' })
export class UserDetails {
  @PrimaryGeneratedColumn()
  pk_user_id: number;

  @Column( { unique : true})
  employee_id:string;

  @Column()
  employee_name: string;

  @Column({ unique : true})
  email: string;

  @Column({nullable:true})
  phone_number: string;

  @Column()
  password: string;  

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column()
  created_by: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  created_date: Date;

  @Column({nullable: true})
  updated_by: number;

  @Column({ type: 'timestamp', nullable: true })
  updated_date: Date;

  @Column({ nullable: true })
  comments?: string;

  @OneToMany(() => UserRoleMapping, (user) => user.userDetails,{ cascade: true})
  userRoles: UserRoleMapping[];

  @OneToMany(() => UserCourseMapping, (user) => user.userDetails,{ cascade: true})
  userCourses: UserCourseMapping[];

  @OneToMany(() => Forum, (forum) => forum.userDetails)
  forums: Forum[];

  @OneToMany(() => ForumReply, (forumReply) => forumReply.user)
  forumReplies: ForumReply[];

  @OneToMany(() => UserRequestMapping, (employeeRequest) => employeeRequest.actiontaker,{ cascade: true})
  userRequestMapping: UserRequestMapping[];

  @OneToMany(() => UserNotificationMapping, (notification) => notification.userDetails)
  notifications: UserNotificationMapping[];

  @OneToMany(() => ForumReplyUpvote, (upvote) => upvote.userDetails)
  upVote: ForumReplyUpvote[];

  @OneToMany(() => UserTopicMapping, (userTopicMap) => userTopicMap.userDetails,{ cascade: true})
  userTopicMapping: UserTopicMapping[];

  @OneToMany(() => NotesDetails, (note) => note.userDetails)
notes: NotesDetails[];

  @OneToMany(() => UserSubtopicMapping, (mapping) => mapping.fk_user,{ cascade: true})
  userSubtopicMappings: UserSubtopicMapping[];

  @OneToMany(() => UserFlashcardDetails, (flashcard) => flashcard.fk_user,{ cascade: true})
  flashcards: UserFlashcardDetails[];

  @OneToMany(() => CoursesLookup, (entity) => entity.createdBy)
createdCoursesLookups: CoursesLookup[];

@OneToMany(() => CoursesLookup, (entity) => entity.updatedBy)
updatedCoursesLookups: CoursesLookup[];
 
// forum
@OneToMany(() => Forum, (entity) => entity.createdBy)
createdForums: Forum[];
 
@OneToMany(() => Forum, (entity) => entity.updatedBy)
updatedForums: Forum[];
 
// forum_replies
@OneToMany(() => ForumReply, (entity) => entity.createdBy)
createdForumReplies: ForumReply[];
 
@OneToMany(() => ForumReply, (entity) => entity.updatedBy)
updatedForumReplies: ForumReply[];
 
// function_lookup
@OneToMany(() => Function, (entity) => entity.createdBy)
createdFunctionLookups: Function[];
 
@OneToMany(() => Function, (entity) => entity.updatedBy)
updatedFunctionLookups: Function[];
 
// knowledge_test_attempt_details
@OneToMany(() => KnowledgeTestAttemptDetails, (entity) => entity.createdBy)
createdKnowledgeTestAttempts: KnowledgeTestAttemptDetails[];
 

 
// notification
@OneToMany(() => Notification, (entity) => entity.createdBy)
createdNotifications: Notification[];
 
@OneToMany(() => Notification, (entity) => entity.updatedBy)
updatedNotifications: Notification[];
 
// question_options
@OneToMany(() => Options, (entity) => entity.createdBy)
createdQuestionOptions: Options[];
 
@OneToMany(() => Options, (entity) => entity.updatedBy)
updatedQuestionOptions: Options[];
 
// question_type_lookup
@OneToMany(() => QuestionType, (entity) => entity.createdBy)
createdQuestionTypeLookups: QuestionType[];
 
@OneToMany(() => QuestionType, (entity) => entity.updatedBy)
updatedQuestionTypeLookups: QuestionType[];
 
// question_type_mapping
@OneToMany(() => QuestionTypeMapping, (entity) => entity.createdBy)
createdQuestionTypeMappings: QuestionTypeMapping[];
 
@OneToMany(() => QuestionTypeMapping, (entity) => entity.updatedBy)
updatedQuestionTypeMappings: QuestionTypeMapping[];
 
// questions
@OneToMany(() => Question, (entity) => entity.createdByUser)
createdQuestions: Question[];
 
@OneToMany(() => Question, (entity) => entity.updatedByUser)
updatedQuestions: Question[];
 
// quiz_attempt_details
@OneToMany(() => QuizAttempt, (entity) => entity.createdBy)
createdQuizAttempts: QuizAttempt[];
 
// reference_materials
@OneToMany(() => ReferenceMaterial, (entity) => entity.createdBy)
createdReferenceMaterials: ReferenceMaterial[];
 
@OneToMany(() => ReferenceMaterial, (entity) => entity.updatedBy)
updatedReferenceMaterials: ReferenceMaterial[];
 
// request_status_lookup
@OneToMany(() => RequestStatusLookup, (entity) => entity.createdBy)
createdRequestStatusLookups: RequestStatusLookup[];
 
@OneToMany(() => RequestStatusLookup, (entity) => entity.updatedBy)
updatedRequestStatusLookups: RequestStatusLookup[];
 
// role_function_mapping
@OneToMany(() => RoleFunction, (entity) => entity.createdBy)
createdRoleFunctionMappings: RoleFunction[];
 
@OneToMany(() => RoleFunction, (entity) => entity.updatedBy)
updatedRoleFunctionMappings: RoleFunction[];
 
// roles_lookup
@OneToMany(() => RolesLookup, (entity) => entity.createdBy)
createdRolesLookups: RolesLookup[];
 
@OneToMany(() => RolesLookup, (entity) => entity.updatedBy)
updatedRolesLookups: RolesLookup[];
 
// subtopic_lookup
@OneToMany(() => Subtopic, (entity) => entity.createdBy)
createdSubtopicLookups: Subtopic[];
 
@OneToMany(() => Subtopic, (entity) => entity.updatedBy)
updatedSubtopicLookups: Subtopic[];
 
// topic_course_mapping
@OneToMany(() => TopicCourseMapping, (entity) => entity.createdBy)
createdTopicCourseMappings: TopicCourseMapping[];
 
// topics_lookup
@OneToMany(() => TopicLookup, (entity) => entity.createdBy)
createdTopicsLookups: TopicLookup[];
 
@OneToMany(() => TopicLookup, (entity) => entity.updatedBy)
updatedTopicsLookups: TopicLookup[];
 
// user_course_mapping
@OneToMany(() => UserCourseMapping, (entity) => entity.createdBy)
createdUserCourseMappings: UserCourseMapping[];
 
@OneToMany(() => UserCourseMapping, (entity) => entity.updatedBy)
updatedUserCourseMappings: UserCourseMapping[];
 
// user_details
@OneToMany(() => UserDetails, (entity) => entity.createdBy)
createdUsers: UserDetails[];
 
@OneToMany(() => UserDetails, (entity) => entity.updatedBy)
updatedUsers: UserDetails[];
 
// user_flashcard_details
@OneToMany(() => UserFlashcardDetails, (entity) => entity.createdBy)
createdUserFlashcards: UserFlashcardDetails[];
 
@OneToMany(() => UserFlashcardDetails, (entity) => entity.updatedBy)
updatedUserFlashcards: UserFlashcardDetails[];
 
// user_request_mapping
 
@OneToMany(() => UserRequestMapping, (entity) => entity.updatedBy)
updatedUserRequestMappings: UserRequestMapping[];
 
// user_role_mapping
@OneToMany(() => UserRoleMapping, (entity) => entity.createdBy)
createdUserRoleMappings: UserRoleMapping[];
 
@OneToMany(() => UserRoleMapping, (entity) => entity.updatedBy)
updatedUserRoleMappings: UserRoleMapping[];
 
// user_subtopic_mapping
@OneToMany(() => UserSubtopicMapping, (entity) => entity.createdBy)
createdUserSubtopicMappings: UserSubtopicMapping[];
 
@OneToMany(() => UserSubtopicMapping, (entity) => entity.updatedBy)
updatedUserSubtopicMappings: UserSubtopicMapping[];
 
// user_topic_mapping
@OneToMany(() => UserTopicMapping, (entity) => entity.createdBy)
createdUserTopicMappings: UserTopicMapping[];
 
@OneToMany(() => UserTopicMapping, (entity) => entity.updatedBy)
updatedUserTopicMappings: UserTopicMapping[];

@ManyToOne(() => UserDetails)
@JoinColumn({ name: 'created_by' })
createdBy: UserDetails;
 
@ManyToOne(() => UserDetails)
@JoinColumn({ name: 'updated_by' })
updatedBy: UserDetails;
  role: any;
}
