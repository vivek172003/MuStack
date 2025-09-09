import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { UserCourseMapping } from './entity/employee-course.entity';
import { CreateUserCourseMappingDto } from './dto/create-employee-course.dto';
import { UpdateEmployeeCourseDto } from './dto/update-employee-course.dto';
import { UserDetails } from '../user-details/entity/employee.entity';
import { CoursesLookup } from '../courses-lookup/entity/courses.entity';
import { TopicCourseMapping } from '../topic_course_mapping/entity/topic_course_mapping.entity';
import { Subtopic } from '../subtopics-lookup/entity/subtopics.entity';
import { UserSubtopicMapping } from '../user-subtopic-mapping/entity/user-subtopic-mapping.entity';
import { UserTopicMapping } from '../user-topic-mapping/entity/employee-topic-map.entity';
import { UserNotificationService } from '../user-notification-mapping/user-notification.service';

@Injectable()
export class EmployeeCourseService {
  constructor(
    @InjectRepository(UserCourseMapping)
    private readonly employeeCourseRepository: Repository<UserCourseMapping>,
    @InjectRepository(CoursesLookup)
    private readonly courseRepository: Repository<CoursesLookup>,
    private readonly userNotificationService: UserNotificationService,
    private readonly dataSource: DataSource,
  ) {}

  private getStatusMessage(statusCode: number): string {
    const statusMessages = {
      200: 'Success',
      201: 'Created',
      417: 'Expectation Failed',
      500: 'Internal Server Error',
    };
    return statusMessages[statusCode] || 'Unknown Status';
  }

  private async isCourseEnrolled(userID: number, courseID:number,queryRunner:any){
    try{
      const employeeCourse = await queryRunner.manager.find(UserCourseMapping, {
        where: {
          fk_user_id: userID,
          fk_course_id: courseID,
        },
      });
      if (employeeCourse.length > 0) {
        throw new BadRequestException('You are already enrolled in this course');
      }
    }catch(error){
      console.error(error)
      return error;
    }
  }

  private async isValidCourse(courseID:number,queryRunner:any){
    try{
      const course = await queryRunner.manager.findOne(CoursesLookup, {
        where: { pk_course_id: courseID },
      });
      if (!course) {
        throw new NotFoundException('Course not found');
      }
      return course;
    }
    catch(error){
      console.error(error)
      return error;
    }
  }

  async create(userID: number, createUserCourseMappingDto: CreateUserCourseMappingDto) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Check if user is already enrolled in the course
      await this.isCourseEnrolled(userID,createUserCourseMappingDto.courseID,queryRunner)

      // Find the course
      const course= await this.isValidCourse(createUserCourseMappingDto.courseID,queryRunner)
      

      // Calculate due date based on course duration
      const enrolledDate = new Date();
      const courseDuration = course.course_duration;
      const dueDate = new Date(enrolledDate);

      if (courseDuration?.metrics === 'days') {
        dueDate.setDate(enrolledDate.getDate() + courseDuration.duration);
      } else if (courseDuration?.metrics === 'hours') {
        dueDate.setHours(enrolledDate.getHours() + courseDuration.duration);
      } else if (courseDuration?.metrics === 'weeks') {
        dueDate.setDate(enrolledDate.getDate() + (courseDuration.duration * 7));
      } else if (courseDuration?.metrics === 'months') {
        dueDate.setMonth(enrolledDate.getMonth() + courseDuration.duration);
      } else if (courseDuration?.metrics === 'years') {
        dueDate.setFullYear(enrolledDate.getFullYear() + courseDuration.duration);
      } else {
        throw new BadRequestException('Invalid course duration metrics');
      }

      // Create user_course_mapping
      const newCourseMapping = queryRunner.manager.create(UserCourseMapping, {
        fk_user_id: userID,
        fk_course_id: createUserCourseMappingDto.courseID,
        due_date: dueDate,
        created_by: userID,
        start_date: enrolledDate,
        comments: createUserCourseMappingDto.comments,
      });
      await queryRunner.manager.save(newCourseMapping);

      // Find topics associated with the course
      const topicMappings = await queryRunner.manager.find(TopicCourseMapping, {
        where: { fk_course_id: createUserCourseMappingDto.courseID },
      });

      // Create user_topic_mapping entries
      for (const topicMapping of topicMappings) {
        const newTopicMapping = queryRunner.manager.create(UserTopicMapping, {
          fk_user_id: userID,
          fk_topic_id: topicMapping.fk_topic_id,
          created_by: userID,
          comments: createUserCourseMappingDto.comments,
        });
        await queryRunner.manager.save(newTopicMapping);

        // Find subtopics associated with the topic
        const subtopics = await queryRunner.manager.find(Subtopic, {
          where: { fk_topic_id: topicMapping.fk_topic_id },
        });

        // Create user_subtopic_mapping entries
        for (const subtopic of subtopics) {
          const newSubtopicMapping = queryRunner.manager.create(UserSubtopicMapping, {
            fk_user_id: userID,
            fk_subtopic_id: subtopic.pk_subtopic_id,
            is_completed: false,
            created_by: userID,
            comments: createUserCourseMappingDto.comments,
          });
          await queryRunner.manager.save(newSubtopicMapping);
        }
      }

      // Trigger the UserNotificationService to create the notification
      const user = await queryRunner.manager.findOne(UserDetails, {
        where: { pk_user_id: userID },
      });
      let notificationId : number | undefined;
      if (user && course) {
          const result = await this.userNotificationService.sendCourseEnrollmentNotification(
          userID,
          course.course_title,
          course.pk_course_id,
        );
        notificationId = result.responseBody.notificationId
      }



      // Fetch total and completed subtopics
      const total_subtopics_result = await queryRunner.manager.query(
        `SELECT COUNT(st.pk_subtopic_id) AS total_subtopics
         FROM mustack.topic_course_mapping t
         LEFT JOIN mustack.subtopic_lookup st ON t.fk_topic_id = st.fk_topic_id
         WHERE t.fk_course_id = $1`,
        [createUserCourseMappingDto.courseID],
      );

      const completed_subtopics_result = await queryRunner.manager.query(
        `SELECT COUNT(st.pk_subtopic_id) AS total_subtopics
         FROM mustack.topic_course_mapping t
         LEFT JOIN mustack.subtopic_lookup st ON t.fk_topic_id = st.fk_topic_id
         INNER JOIN mustack.user_subtopic_mapping usm ON usm.fk_subtopic_id = st.pk_subtopic_id
         WHERE t.fk_course_id = $1 AND usm.fk_user_id = $2 AND usm.is_completed = true`,
        [createUserCourseMappingDto.courseID, userID],
      );

      const totalSubtopics = parseInt(total_subtopics_result[0]?.total_subtopics || 0, 10);
      const completedSubtopics = parseInt(completed_subtopics_result[0]?.total_subtopics || 0, 10);
      const progress = totalSubtopics > 0 ? (completedSubtopics * 100) / totalSubtopics : 0;

      await queryRunner.commitTransaction();

      return {
        message: `You are enrolled in new Course with ID ${createUserCourseMappingDto.courseID}`,
        courseID: course.pk_course_id,
        courseName: course.course_title,
        courseDescription: course.course_description,
        subtopicsTotal: totalSubtopics,
        subtopicsCovered: completedSubtopics,
        courseProgress: Number(progress.toFixed(2)),
        notificationId : notificationId
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error; // Rethrow specific exceptions
      }
      throw new InternalServerErrorException(error.message);
    } finally {
      await queryRunner.release();
    }
  }


  async findByEmployeeID(pk_employee_id: number) {
    try {
      let Enrolled_Courses = await this.employeeCourseRepository.find({
        where: { fk_user_id: pk_employee_id },
        relations: ['course'],
      });
      if (Enrolled_Courses.length >= 1) {
        let total_subtopics = await this.dataSource.query(
          `SELECT cl.pk_course_id as fk_course_id, COUNT(st.pk_subtopic_id) AS total_subtopics
        FROM mustack.courses_lookup cl
        LEFT JOIN mustack.user_course_mapping ucm on ucm.fk_course_id=cl.pk_course_id
        LEFT JOIN mustack.topic_course_mapping t ON cl.pk_course_id = t.fk_course_id
        LEFT JOIN mustack.subtopic_lookup st ON t.fk_topic_id = st.fk_topic_id
        where ucm.fk_user_id=$1
        GROUP BY cl.pk_course_id;`,
          [pk_employee_id],
        );

        let completed_subtopics = await this.dataSource.query(
          `SELECT cl.pk_course_id as fk_course_id, COUNT(st.pk_subtopic_id) AS total_subtopics
        FROM mustack.courses_lookup cl
        LEFT JOIN mustack.user_course_mapping ucm on ucm.fk_course_id=cl.pk_course_id
        LEFT JOIN mustack.topic_course_mapping t ON cl.pk_course_id = t.fk_course_id
        LEFT JOIN mustack.subtopic_lookup st ON t.fk_topic_id = st.fk_topic_id
        INNER JOIN mustack.user_subtopic_mapping usm on usm.fk_subtopic_id=st.pk_subtopic_id
        where ucm.fk_user_id=$1 and usm.fk_user_id=$1 and usm.is_completed=true
        GROUP BY cl.pk_course_id;`,
          [pk_employee_id],
        );

        let creatorNames = await this.dataSource.query(`
          SELECT ud.pk_user_id as user_id, ud.employee_name as name
          FROM mustack.user_details ud
          WHERE ud.pk_user_id IN (
            SELECT cl.created_by
            FROM mustack.courses_lookup cl
            WHERE cl.pk_course_id IN (
              SELECT fk_course_id FROM mustack.user_course_mapping WHERE fk_user_id = $1
            )
          );
        `, [pk_employee_id]);

        let enrolledCourses = Enrolled_Courses.map(emp_course => {
          let subtopicTotal = total_subtopics.find(subtopic => emp_course.fk_course_id === subtopic.fk_course_id)?.total_subtopics || 0;
          let subtopicCovered = completed_subtopics.find(subtopic => emp_course.fk_course_id === subtopic.fk_course_id)?.total_subtopics || 0;
          let progress = subtopicTotal > 0 ? (subtopicCovered * 100) / subtopicTotal : 0;

          let created_by_name = creatorNames.find(creator => creator.user_id === emp_course.course.created_by)?.name || "Unknown";

          if (emp_course.course.is_active) {
            return {
              courseID: emp_course.fk_course_id,
              courseName: emp_course.course.course_title,
              courseDescription: emp_course.course.course_description,
              subtopicsCovered: parseInt(subtopicCovered, 10),
              subtopicsTotal: parseInt(subtopicTotal, 10),
              courseProgress: Number(progress.toFixed(2)),
              createdBy: created_by_name,
              enrolledOn: emp_course.created_date ? emp_course.created_date.toLocaleDateString() : 'Unknown',
            };
          }
        });

        enrolledCourses = enrolledCourses.filter((item) => (item != null));
        return {
          message: this.getStatusMessage(200),
          responseBody: enrolledCourses,
        };
      } else {
        return {
          message: "Enroll into any courses",
          responseBody: [],
        };
      }
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async updateFeedback(userID: number, updateEmployeeCourseDto: UpdateEmployeeCourseDto) {
    try {
      let { courseID, ratings, feedback } = updateEmployeeCourseDto;
      const course = await this.courseRepository.findOne({
        where: { pk_course_id: courseID },
      });
      if (!course) {
        throw new NotFoundException("Invalid CourseID!!");
      }
      const employeeCourse = await this.employeeCourseRepository.findOne({
        where: { fk_user_id: userID, fk_course_id: courseID },
      });
      if (!employeeCourse) {
        throw new NotFoundException(`You are not enrolled in this course`);
      }
      Object.assign(employeeCourse, {
        ratings: ratings,
        feedback_description: feedback,
      });
      employeeCourse.updated_date = new Date();
      await this.employeeCourseRepository.save(employeeCourse);
      return {
        message: 'Feedback Submitted',
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error; // Rethrow NotFoundException
      }
      throw new InternalServerErrorException(error.message);
    }
  }
}