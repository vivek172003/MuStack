import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { CoursesLookup } from './entity/courses.entity';
import { CreateCourseDto } from './dto/create-courses.dto';
import { UpdateCourseDto } from './dto/update-courses.dto';
import { UserCourseMapping } from 'src/user-course-mapping/entity/employee-course.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { TopicLookup } from 'src/topics-lookup/entity/topics.entity';
import { Subtopic } from 'src/subtopics-lookup/entity/subtopics.entity';
import { TopicCourseMapping } from 'src/topic_course_mapping/entity/topic_course_mapping.entity';
import { UserNotificationService } from 'src/user-notification-mapping/user-notification.service';
import { ValidationService } from 'src/validations/validation.service';
@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(CoursesLookup)
    private readonly courseRepository: Repository<CoursesLookup>,

    @InjectRepository(UserCourseMapping)
    private readonly userCourseMappingRepository: Repository<UserCourseMapping>,

    @InjectRepository(UserDetails)
    private readonly employeeRepository: Repository<UserDetails>,
    @InjectRepository(TopicLookup)
    private readonly topicRepository: Repository<TopicLookup>,
    @InjectRepository(TopicCourseMapping)
    private readonly topicCourseRepository: Repository<TopicCourseMapping>,
    @InjectRepository(Subtopic)
    private readonly subtopicRepository: Repository<Subtopic>,
    private readonly userNotificationService: UserNotificationService,

    private readonly validationService: ValidationService,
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

  private async validateAndGetUser(createCourseDto: CreateCourseDto, request: any) {
    const errors = this.validationService.validateCourseObject(createCourseDto);
    if (errors.length > 0) {
      throw new BadRequestException(errors[0]);
    }
  
    const user = await this.employeeRepository.findOne({
      where: { pk_user_id: request.user.userID, is_active: true },
    });
  
    if (!user) {
      throw new NotFoundException('User not found');
    }
  
    return user;
  }

  private async createOrUpdateCourse(createCourseDto: CreateCourseDto, request: any, queryRunner: any) {
    if (!createCourseDto.courseID) {
      const course = this.courseRepository.create({
        course_title: createCourseDto.courseTitle,
        course_description: createCourseDto.courseDescription,
        course_duration: createCourseDto.courseDuration,
        prerequisite: createCourseDto.prerequisite,
        is_active: createCourseDto.isActive,
        created_by: request.user.userID,
        course_intro: createCourseDto.courseIntro,
      });
      return await queryRunner.manager.save(course);
    } else {
      const course = await this.courseRepository.findOne({
        where: { pk_course_id: createCourseDto.courseID },
      });
  
      if (!course) {
        throw new NotFoundException('Course Not Found');
      }
  
      Object.assign(course, {
        ...(createCourseDto.courseTitle && { course_title: createCourseDto.courseTitle }),
        ...(createCourseDto.courseDescription && { course_description: createCourseDto.courseDescription }),
        ...(createCourseDto.courseDuration && { course_duration: createCourseDto.courseDuration }),
        ...(createCourseDto.courseIntro && { course_intro: createCourseDto.courseIntro }),
        ...(createCourseDto.prerequisite && { prerequisite: createCourseDto.prerequisite }),
        ...(typeof(createCourseDto.isActive)=="boolean" && { is_active: createCourseDto.isActive }),
        updated_date: new Date(),
      });
  
      return await queryRunner.manager.save(course);
    }
  }

  private async validateTopic(topicID: number){
    try{
      const existingTopic = await this.topicRepository.findOne({
        where: { pk_topic_id: topicID },
      });
      if (!existingTopic) {
        throw new BadRequestException('Topic Not Found');
      }
      return existingTopic;
    }
    catch(error){
      console.error(error)
      return error
    }
  }

  private async handleTopics(
    topics: any[],
    courseID: number,
    request: any,
    queryRunner: any,
  ) {
    for (const topic of topics) {
      let topicID = topic.topicID;
  
      if (!topicID) {
        const newTopic = this.topicRepository.create({
          topic_name: topic.topicName,
          created_by: request.user.userID,
          comments: topic.comments,
          is_active: typeof topic.isActive === 'boolean' ? topic.isActive : undefined,
        });
  
        const savedTopic = await queryRunner.manager.save(newTopic);
        topicID = savedTopic.pk_topic_id;
      } else {
        const existingTopic=await this.validateTopic(topicID)
        Object.assign(existingTopic, {
          ...(topic.topicName && { topic_name: topic.topicName }),
          ...(typeof topic.isActive === 'boolean' && { is_active: topic.isActive }),
          ...(topic.comments && { comments: topic.comments }),
          updated_by: request.user.userID,
        });
  
        await queryRunner.manager.save(existingTopic);
      }
  
      const mappingExists = await this.topicCourseRepository.findOne({
        where: { fk_course_id: courseID, fk_topic_id: topicID },
      });
  
      if (!mappingExists) {
        const newMapping = this.topicCourseRepository.create({
          fk_course_id: courseID,
          fk_topic_id: topicID,
          created_by: request.user.userID,
        });
        await queryRunner.manager.save(newMapping);
      }
  
      if (topic.subtopics?.length) {
        await this.handleSubtopics(topic.subtopics, topicID, request, queryRunner);
      }
    }
  }

  private async handleSubtopics(
    subtopics: any[],
    topicID: number,
    request: any,
    queryRunner: any,
  ) {
    for (const item of subtopics) {
      if (!item.subtopicID) {
        const newSubtopic = this.subtopicRepository.create({
          fk_topic_id: topicID,
          subtopic_name: item.subtopicName,
          subtopic_content: item.subtopicContent,
          created_by: request.user.userID,
          is_active: item.isActive,
        });
  
        await queryRunner.manager.save(newSubtopic);
      } else {
        const existingSubtopic = await this.subtopicRepository.findOne({
          where: { pk_subtopic_id: item.subtopicID },
        });
  
        if (!existingSubtopic) {
          throw new NotFoundException(
            `Subtopic with ID ${item.subtopicID} not found`,
          );
        }
  
        Object.assign(existingSubtopic, {
          ...(item.subtopicName && { subtopic_name: item.subtopicName }),
          ...(item.subtopicContent && { subtopic_content: item.subtopicContent }),
          ...(typeof item.isActive === 'boolean' && { is_active: item.isActive }),
          fk_topic_id: topicID,
          updated_by: request.user.userID,
          updated_date: new Date(),
        });
  
        await queryRunner.manager.save(existingSubtopic);
      }
    }
  }

  async findAllCourses(userID: number) {
    try {
      const sqlQuery = `
        SELECT
          cl.pk_course_id,
          cl.course_title,
          cl.course_description::TEXT,
          cl.course_duration,
          cl.created_by,
          u.employee_name AS created_by_name,
          cl.created_date,
          cl.is_active,
          COALESCE(AVG(ucm.ratings), 0) AS average_rating
        FROM mustack.courses_lookup cl
        LEFT JOIN mustack.user_course_mapping ucm
          ON ucm.fk_course_id = cl.pk_course_id
        LEFT JOIN mustack.user_details u
          ON u.pk_user_id = cl.created_by
        GROUP BY cl.pk_course_id, cl.course_title, cl.course_description::TEXT,
                 cl.course_duration, cl.created_by, u.employee_name,
                 cl.created_date, cl.is_active
        ORDER BY average_rating DESC;
      `;

      const courses = await this.dataSource.query(sqlQuery);

      const responseBody = await Promise.all(
        courses.map(async (course) => {
          let isEnrolled = false;
          const course_enrolled =
            await this.userCourseMappingRepository.findOne({
              where: {
                fk_course_id: course.pk_course_id,
                fk_user_id: userID,
              },
            });

          if (course_enrolled) {
            isEnrolled = true;
          }

          return {
            courseID: course.pk_course_id,
            courseName: course.course_title,
            courseDescription: course.course_description,
            courseDuration: {
              duration: course.course_duration.duration,
              metrics: course.course_duration.metrics,
            },
            isActive: course.is_active,
            isEnrolled: isEnrolled,
            avgCourseRating: parseFloat(
              Number(course.average_rating).toFixed(2),
            ),
            ratingScale: 5,
            createdBy: course.created_by,
            createdByName: course.created_by_name,
            createdDate: course.created_date.toLocaleDateString(),
          };
        }),
      );

      return { responseBody };
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async filterCourses(userID: number, topRated = false, onlyActive = false) {
    try {
      const whereClauses: string[] = [];

      if (topRated) {
        whereClauses.push(`cl.is_active=true and ucm.ratings IS NOT NULL`);
      }

      if (onlyActive) {
        whereClauses.push(`cl.is_active = true`);
      }

      const whereSQL =
        whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

      const sqlQuery = `
      SELECT
        cl.pk_course_id,
        cl.course_title,
        cl.course_description::TEXT,
        cl.course_duration,
        cl.created_by,
        u.employee_name AS created_by_name,
        cl.created_date,
        cl.is_active,
        COALESCE(AVG(ucm.ratings), 0) AS average_rating
      FROM mustack.courses_lookup cl
      LEFT JOIN mustack.user_course_mapping ucm
        ON ucm.fk_course_id = cl.pk_course_id
      LEFT JOIN mustack.user_details u
        ON u.pk_user_id = cl.created_by
      ${whereSQL}
      GROUP BY cl.pk_course_id, cl.course_title, cl.course_description::TEXT,
               cl.course_duration, cl.created_by, u.employee_name,
               cl.created_date, cl.is_active
      ORDER BY average_rating DESC
      ${topRated ? 'LIMIT 10' : ''};
    `;

      const courses = await this.dataSource.query(sqlQuery);
      console.log(courses);

      const responseBody = await Promise.all(
        courses.map(async (course) => {
          const course_enrolled =
            await this.userCourseMappingRepository.findOne({
              where: {
                fk_course_id: course.pk_course_id,
                fk_user_id: userID,
              },
            });


          return {
            courseID: course.pk_course_id,
            courseName: course.course_title,
            courseDescription: course.course_description,
            courseDuration: {
              duration: course.course_duration.duration,
              metric: course.course_duration.metrics,
            },
            isEnrolled: !!course_enrolled,
            avgCourseRating: parseFloat(
              Number(course.average_rating).toFixed(2),
            ),
            ratingScale: 5,
            createdBy: course.created_by,
            createdByName: course.created_by_name,
            createdDate: course.created_date.toLocaleDateString(),
          };
        }),
      );

      if (topRated) {
        return {
          statusMessage: 'Success',
          responseBody: responseBody.filter(
            (item) => item.avgCourseRating >= 3,
          ),
        };
      }
      return {
        statusMessage: 'Success',
        responseBody,
      };
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async getFullCourseDetails(userID: number, courseID: number) {
    try {
      console.log(userID, courseID);
      // Validate user exists
      const user = await this.dataSource.query(
        `SELECT 1 FROM mustack.user_details WHERE pk_user_id = $1 LIMIT 1`,
        [userID],
      );
      if (!user.length) throw new NotFoundException('User not found');

      // Course basic info & enrollment check
      const isEnrolled =
        (await this.userCourseMappingRepository.findOne({
          where: { fk_course_id: courseID, fk_user_id: userID },
        })) !== null;

      const courseInfo = await this.dataSource.query(
        `
        SELECT
          cl.pk_course_id,
          cl.course_title,
          cl.course_description::TEXT,
          cl.course_duration,
          cl.course_intro,
          cl.prerequisite,
          cl.comments,
          cl.is_active,
          cl.created_by,
          cl.created_date,
          ucm.start_date,
          COALESCE(AVG(ucm.ratings), 0) AS average_rating
        FROM mustack.courses_lookup cl
        LEFT JOIN mustack.user_course_mapping ucm ON ucm.fk_course_id = cl.pk_course_id
        WHERE cl.pk_course_id=$1
        GROUP BY cl.pk_course_id, cl.course_title, cl.course_description::TEXT, cl.course_intro, cl.course_duration, cl.prerequisite, ucm.start_date
        ORDER BY average_rating DESC
        LIMIT 1;
      `,
        [courseID],
      );

      console.log('courseinfo', courseInfo);

      if (!courseInfo || courseInfo.length === 0) {
        throw new NotFoundException('Course not found');
      }

      const [subtopicsTotal, subtopicsCovered] = await Promise.all([
        this.dataSource.query(
          `
          SELECT COUNT(st.pk_subtopic_id) AS total
          FROM mustack.topic_course_mapping t
          LEFT JOIN mustack.subtopic_lookup st ON t.fk_topic_id = st.fk_topic_id
          WHERE t.fk_course_id = $1
        `,
          [courseID],
        ),
        this.dataSource.query(
          `
          SELECT COUNT(st.pk_subtopic_id) AS total
          FROM mustack.topic_course_mapping t
          LEFT JOIN mustack.subtopic_lookup st ON t.fk_topic_id = st.fk_topic_id
          JOIN mustack.user_subtopic_mapping usm ON usm.fk_subtopic_id = st.pk_subtopic_id
          WHERE t.fk_course_id = $1 AND usm.fk_user_id = $2
        `,
          [courseID, userID],
        ),
      ]);

      const courseProgress = subtopicsTotal[0]?.total
        ? (subtopicsCovered[0]?.total / subtopicsTotal[0]?.total) * 100
        : 0;

      const topics = await this.dataSource.query(
        `
        SELECT tcm.fk_topic_id, tl.topic_name , tl.is_active, tl.comments
        FROM mustack.topic_course_mapping tcm
        JOIN mustack.topics_lookup tl ON tcm.fk_topic_id = tl.pk_topic_id
        WHERE tcm.fk_course_id = $1;
      `,
        [courseID],
      );

      const enrichedTopics = await Promise.all(
        topics.map(async (topic) => {
          const subtopics = await this.dataSource.query(
            `
          SELECT
            sl.pk_subtopic_id,
            sl.subtopic_name,
            sl.is_active,
            COALESCE(usm.is_completed, false) as isCompleted
          FROM mustack.subtopic_lookup sl
          LEFT JOIN mustack.user_subtopic_mapping usm
            ON sl.pk_subtopic_id = usm.fk_subtopic_id AND usm.fk_user_id = $2
          WHERE sl.fk_topic_id = $1 ;
        `,
            [topic.fk_topic_id, userID],
          );

          return {
            topicID: topic.fk_topic_id,
            topicName: topic.topic_name,
            isActive: topic.is_active,
            comments: topic.comments,
            subtopics: subtopics.map((st) => ({
              subtopicID: st.pk_subtopic_id,
              subtopicName: st.subtopic_name,
              isActive: st.is_active,
            })),
          };
        }),
      );

      return {
        statusMessage: this.getStatusMessage(200),
        responseBody: {
          courseID: courseInfo[0].pk_course_id,
          courseName: courseInfo[0].course_title,
          courseDescription: courseInfo[0].course_description,
          courseDuration: {
            duration: courseInfo[0].course_duration.duration,
            metrics: courseInfo[0].course_duration.metrics,
          },
          // coursePrerequisite: courseInfo[0].prerequisite,
          isActive: courseInfo[0].is_active,
          isEnrolled,
          comments: courseInfo[0].comments,
          courseOverview:
            typeof courseInfo[0].course_intro === 'string'
              ? JSON.parse(courseInfo[0].course_intro)
              : courseInfo[0].course_intro,
          topics: enrichedTopics,
          createdBy: courseInfo[0].created_by,
          createdDate: courseInfo[0].created_date,
          startDate: courseInfo[0].start_date,
          subtopicsTotal: Number(subtopicsTotal[0]?.total || 0),
          subtopicsCovered: Number(subtopicsCovered[0]?.total || 0),
          courseProgress: Number(courseProgress.toFixed(2)),
        },
      };
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async getSubtopicDetails(userID: number, courseID: number, topicID: number) {
    try {
      // Check if user exists
      const user = await this.dataSource.query(
        `SELECT 1 FROM mustack.user_details WHERE pk_user_id = $1 LIMIT 1`,
        [userID],
      );
      if (!user.length) throw new NotFoundException('User not found');

      const topic = await this.topicRepository.findOne({
        where: { pk_topic_id: topicID },
      });
      if (!topic) {
        throw new NotFoundException('Topic Not Found');
      }

      // Fetch all subtopics under this topic with completion status
      const subtopics = await this.dataSource.query(
        `
        SELECT
          sl.pk_subtopic_id AS subtopicID,
          sl.subtopic_name AS subtopicName,
          sl.is_active AS isActive,
          sl.subtopic_content AS subtopicContent,
          COALESCE(usm.is_completed, false) AS isCompleted
        FROM mustack.subtopic_lookup sl
        LEFT JOIN mustack.user_subtopic_mapping usm
          ON sl.pk_subtopic_id = usm.fk_subtopic_id AND usm.fk_user_id = $1
        WHERE sl.fk_topic_id = $2
        ORDER BY sl.pk_subtopic_id
      `,
        [userID, topicID],
      );
      console.log(subtopics);

      return {
        statusMessage: this.getStatusMessage(200),
        responseBody: {
          topicID: topicID,
          topicName: topic.topic_name,
          isActive: topic.is_active,
          comments: topic.comments,
          subtopics: subtopics.map((item) => ({
            subtopicID: item.subtopicid,
            subtopicName: item.subtopicname,
            subtopicContent: item.subtopiccontent,
            isActive: item.isactive,
            isCompleted: item.iscompleted,
          })),
        },
      };
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async getFormattedTopics() {
    try {
      // Query to fetch all courses and their associated topics
      const sqlQuery = `
        SELECT
          cl.pk_course_id AS "courseID",
          cl.course_title AS "courseName",
          tcm.pk_topic_course_mapping_id AS "topicCourseMappingID",
          tl.pk_topic_id AS "topicID",
          tl.topic_name AS "topicName"
        FROM mustack.courses_lookup cl
        LEFT JOIN mustack.topic_course_mapping tcm ON cl.pk_course_id = tcm.fk_course_id
        LEFT JOIN mustack.topics_lookup tl ON tcm.fk_topic_id = tl.pk_topic_id
        ORDER BY cl.course_title, tl.topic_name;
      `;
      const results = await this.dataSource.query(sqlQuery);

      // Group the results by courseID
      const courseMap = new Map();

      results.forEach((row) => {
        const courseID = row.courseID;

        // If this is the first topic for this course, initialize the course entry
        if (!courseMap.has(courseID)) {
          courseMap.set(courseID, {
            courseID: courseID,
            courseName: row.courseName,
            topics: [],
          });
        }

        // Add the topic to the course's topics array if it exists
        if (row.topicID) {
          courseMap.get(courseID).topics.push({
            topicID: row.topicID,
            topicName: row.topicName,
          });
        }
      });

      // Convert map to array for response
      const formattedTopics = Array.from(courseMap.values());

      return {
        statusCode: 200,
        statusMessage: this.getStatusMessage(200),
        responseBody: formattedTopics,
      };
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async update(courseID: number, updateCourseDto: UpdateCourseDto) {
    try {
      const course = await this.courseRepository.findOne({
        where: { pk_course_id: courseID },
      });

      if (!course) {
        return { message: 'Course Not Found' };
      }

      let updatedCourse = {};
      if (updateCourseDto.courseTitle)
        updatedCourse = {
          ...updatedCourse,
          course_title: updateCourseDto.courseTitle,
        };
      if (updateCourseDto.courseDescription)
        updatedCourse = {
          ...updatedCourse,
          course_description: updateCourseDto.courseDescription,
        };
      if (updateCourseDto.courseDuration)
        updatedCourse = {
          ...updatedCourse,
          course_duration: updateCourseDto.courseDuration,
        };
      if (updateCourseDto.courseIntro)
        updatedCourse = {
          ...updatedCourse,
          course_intro: updateCourseDto.courseIntro,
        };

      Object.assign(course, updatedCourse);
      course.updated_date = new Date();
      await this.courseRepository.save(course);

      return {
        statusMessage: this.getStatusMessage(200),
        responseBody: {
          courseID: course.pk_course_id,
          courseName: course.course_title,
          courseDuration: {
            duration: course.course_duration.duration,
            metric: course.course_duration.metrics,
          },
          courseOverview: course.course_intro,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async remove(courseID: number) {
    try {
      const result = await this.courseRepository.findOne({
        where: { pk_course_id: courseID },
      });
      if (!result) {
        throw new NotFoundException('Course Not Found');
      }
      const toggledResult = await this.courseRepository.update(
        { pk_course_id: courseID },
        { is_active: !result.is_active },
      );
      if (toggledResult.affected && toggledResult.affected > 0) {
        if (result.is_active)
          return { message: 'Your course is successfully Deactivated' };
        else return { message: 'Your course is successfully Activated' };
      }
      return { message: 'Course Not Found' };
    } catch (error) {
      console.error(error)
      throw error;
    }
  }

  async createCourse(createCourseDto: CreateCourseDto, request: any) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
  
    try {
      await this.validateAndGetUser(createCourseDto, request);
      const savedCourse = await this.createOrUpdateCourse(createCourseDto, request, queryRunner);
      const courseID = savedCourse.pk_course_id;
  
      if (createCourseDto.topics?.length) {
        await this.handleTopics(createCourseDto.topics, courseID, request, queryRunner);
      }
  
      const result = await this.userNotificationService.sendCourseAssignedNotification(
        request.user.userID,
        savedCourse.course_title,
      );

      const notificationId = result.responseBody.notificationId

     
      await queryRunner.commitTransaction();
  
      return {
        statusMessage: this.getStatusMessage(201),
        responseBody: {
          courseID: savedCourse.pk_course_id,
          courseName: savedCourse.course_title,
          courseDescription: savedCourse.course_description,
          courseDuration: savedCourse.course_duration,
          isActive: savedCourse.is_active,
          createdBy: savedCourse.created_by,
          createdDate: savedCourse.created_date,
          notificationId : notificationId
        },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.log(error)
      throw error
    } finally {
      await queryRunner.release();
    }
  }
  
}
