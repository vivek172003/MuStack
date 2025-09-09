import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { CoursesLookup } from "../../courses-lookup/entity/courses.entity"
import { TopicLookup } from "../../topics-lookup/entity/topics.entity"
import { Subtopic } from "../../subtopics-lookup/entity/subtopics.entity"
import { TopicCourseMapping } from "../../topic_course_mapping/entity/topic_course_mapping.entity";
import { CreateCourseDto, UpdateCourseDto } from "./course.dto"
import { CourseResponse, StandardResponse } from "./course.interfaces";

export interface CreateTopicDto {
  topic_name: string;
  comments?: string;
  is_active: boolean;
  created_by: number;
}

export interface CreateSubtopicDto {
  subtopic_name: string;
  comments?: string;
  is_active: boolean;
  created_by: number;
  topic_id: number;
  subtopic_content: any;
}

@Injectable()
export class DataStorageService {
  private readonly statusMessages = {
    200: 'Success',
    201: 'Created',
    417: 'Expectation Failed',
    500: 'Internal Server Error',
    400: 'Bad Request'
  };

  constructor(
    @InjectRepository(CoursesLookup)
    private readonly courseRepository: Repository<CoursesLookup>,
    @InjectRepository(TopicLookup)
    private readonly topicRepository: Repository<TopicLookup>,
    @InjectRepository(Subtopic)
    private readonly subtopicRepository: Repository<Subtopic>,
    private readonly dataSource: DataSource,
  ) {}

  private createResponse<T>(statusCode: number, data: T): StandardResponse<T> {
    return {
      statusCode,
      statusMessage: this.statusMessages[statusCode] || 'Unknown Status',
      responseBody: data
    };
  }

  async createCourse(createCourseDto: CreateCourseDto): Promise<StandardResponse<CourseResponse>> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
   
    try {
      const course = new CoursesLookup();
      Object.assign(course, {
        ...createCourseDto,
        prerequisite: createCourseDto.prerequisite || '',
        comments: createCourseDto.comments || ''
      });

      const savedCourse = await queryRunner.manager.save(course);
      await this.validateCourseTopics(queryRunner.manager, savedCourse.pk_course_id);
      await queryRunner.commitTransaction();
     
      return this.createResponse(201, {
        courseID: savedCourse.pk_course_id,
        courseName: savedCourse.course_title
      });
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw new BadRequestException(`Failed to create course: ${error.message}`);
    } finally {
      await queryRunner.release();
    }
  }

  private async validateCourseTopics(entityManager: EntityManager, courseId: number): Promise<void> {
    const topicsExist = await entityManager
      .getRepository(TopicCourseMapping)
      .findOne({ where: { fk_course_id: courseId } });
   
    if (!topicsExist) {
      throw new BadRequestException('Course must have at least one topic.');
    }
  }

  async createCourseWithTransaction(
    entityManager: EntityManager,
    createCourseDto: CreateCourseDto
  ): Promise<CoursesLookup> {
    const courseRepository = entityManager.getRepository(CoursesLookup);
    const existingCourse = await courseRepository.findOne({
      where: { course_title: createCourseDto.course_title }
    });

    if (existingCourse) return existingCourse;

    const newCourse = this.createCourseEntity(createCourseDto);
    return await courseRepository.save(newCourse);
  }

  private createCourseEntity(dto: CreateCourseDto): CoursesLookup {
    const course = new CoursesLookup();
    
    course.course_title = dto.course_title;
    course.course_description = typeof dto.course_description === 'string'
      ? dto.course_description
      : JSON.stringify(dto.course_description);
    
    if (typeof dto.course_duration === 'string') {
      try {
        course.course_duration = JSON.parse(dto.course_duration);
      } catch (e) {
        course.course_duration = { duration: 30, metrics: 'days' };
      }
    } else if (typeof dto.course_duration === 'object') {
      course.course_duration = dto.course_duration;
    } else {
      course.course_duration = { duration: 30, metrics: 'days' };
    }
    
    course.prerequisite = dto.prerequisite || '';
    course.is_active = dto.is_active ?? true;
    course.comments = dto.comments || '';
    
    course.created_by = typeof dto.created_by === 'string' 
      ? parseInt(dto.created_by, 10) 
      : dto.created_by;
    
    if (typeof dto.course_intro === 'string') {
      try {
        course.course_intro = JSON.parse(dto.course_intro);
      } catch (e) {
        course.course_intro = [];
      }
    } else if (Array.isArray(dto.course_intro)) {
      course.course_intro = dto.course_intro;
    } else {
      course.course_intro = [];
    }
    
    return course;
  }

  async createTopicWithTransaction(
    entityManager: EntityManager,
    createTopicDto: CreateTopicDto
  ): Promise<TopicLookup> {
    const topicRepository = entityManager.getRepository(TopicLookup);
    const existingTopic = await topicRepository.findOne({
      where: { topic_name: createTopicDto.topic_name }
    });

    if (existingTopic) return existingTopic;

    const topic = new TopicLookup();
    topic.topic_name = createTopicDto.topic_name;
    topic.comments = createTopicDto.comments || '';
    topic.is_active = createTopicDto.is_active;
    topic.created_by = createTopicDto.created_by;

    return await topicRepository.save(topic);
  }

  async createSubtopicWithTransaction(
    entityManager: EntityManager,
    createSubtopicDto: CreateSubtopicDto
  ): Promise<Subtopic> {
    const subtopicRepository = entityManager.getRepository(Subtopic);
    const existingSubtopic = await subtopicRepository.findOne({
      where: { subtopic_name: createSubtopicDto.subtopic_name, fk_topic_id: createSubtopicDto.topic_id }
    });

    if (existingSubtopic) return existingSubtopic;

    const subtopic = new Subtopic();
    subtopic.subtopic_name = createSubtopicDto.subtopic_name;
    subtopic.comments = createSubtopicDto.comments || '';
    subtopic.is_active = createSubtopicDto.is_active;
    subtopic.created_by = createSubtopicDto.created_by;
    subtopic.fk_topic_id = createSubtopicDto.topic_id;
    subtopic.subtopic_content = createSubtopicDto.subtopic_content;

    return await subtopicRepository.save(subtopic);
  }

  async findAllCourses(): Promise<StandardResponse<any>> {
    try {
      const coursesWithTopicsAndSubtopics = await this.dataSource.query(`
        SELECT 
          c.pk_course_id, 
          c.course_title, 
          c.course_description, 
          c.course_duration,
          t.pk_topic_id, 
          t.topic_name,
          s.pk_subtopic_id, 
          s.subtopic_name, 
          s.subtopic_content
        FROM 
          courses_lookup c
        LEFT JOIN 
          topic_course_mapping tcm ON c.pk_course_id = tcm.fk_course_id
        LEFT JOIN 
          topics_lookup t ON tcm.fk_topic_id = t.pk_topic_id
        LEFT JOIN 
          subtopics_lookup s ON t.pk_topic_id = s.fk_topic_id
        ORDER BY 
          c.course_title, t.topic_name, s.subtopic_name
      `);
      
      if (coursesWithTopicsAndSubtopics.length === 0) {
        return this.createResponse(200, []);
      }

      const organizedData = this.organizeCoursesTopicsSubtopics(coursesWithTopicsAndSubtopics);
      
      return this.createResponse(200, organizedData);
    } catch (error) {
      throw new BadRequestException(`Failed to fetch courses: ${error.message}`);
    }
  }

  private organizeCoursesTopicsSubtopics(flatData: any[]): any[] {
    const coursesMap = new Map<number, any>();
    
    flatData.forEach(row => {
      const courseId = row.pk_course_id;
      const topicId = row.pk_topic_id;
      const subtopicId = row.pk_subtopic_id;
      
      if (!coursesMap.has(courseId)) {
        coursesMap.set(courseId, {
          courseID: courseId,
          courseName: row.course_title,
          courseDescription: row.course_description,
          courseDuration: row.course_duration,
          topics: []
        });
      }
      
      const course = coursesMap.get(courseId);
      
      if (topicId === null) return;
      
      let topic = course.topics.find((t: any) => t.topicID === topicId);
      if (!topic) {
        topic = {
          topicID: topicId,
          topicName: row.topic_name,
          subtopics: []
        };
        course.topics.push(topic);
      }
      
      if (subtopicId !== null) {
        const subtopicExists = topic.subtopics.some((s: any) => s.subtopicID === subtopicId);
        if (!subtopicExists) {
          topic.subtopics.push({
            subtopicID: subtopicId,
            subtopicName: row.subtopic_name,
            subtopicContent: row.subtopic_content
          });
        }
      }
    });
    
    return Array.from(coursesMap.values());
  }

  async findAllCoursesForDropdown(): Promise<StandardResponse<CourseResponse[]>> {
    const sqlQuery = `
      SELECT cl.pk_course_id, cl.course_title
      FROM courses_lookup cl
      WHERE cl.is_active = true
      ORDER BY cl.course_title;
    `;

    const courses = await this.dataSource.query(sqlQuery);

    if (!courses || courses.length === 0) {
      throw new NotFoundException('No courses found');
    }

    const formattedCourses = courses.map(course => ({
      courseID: course.pk_course_id,
      courseName: course.course_title,
    }));

    return this.createResponse(200, formattedCourses);
  }

  async findCourseById(courseID: number): Promise<StandardResponse<any>> {
    try {
      const courseDetailsQuery = `
        SELECT 
          c.pk_course_id, 
          c.course_title, 
          c.course_description,
          c.course_duration, 
          c.course_intro, 
          c.prerequisite,
          c.comments, 
          c.is_active,
          t.pk_topic_id, 
          t.topic_name,
          s.pk_subtopic_id, 
          s.subtopic_name, 
          s.subtopic_content
        FROM 
          courses_lookup c
        LEFT JOIN 
          topic_course_mapping tcm ON c.pk_course_id = tcm.fk_course_id
        LEFT JOIN 
          topics_lookup t ON tcm.fk_topic_id = t.pk_topic_id
        LEFT JOIN 
          subtopics_lookup s ON t.pk_topic_id = s.fk_topic_id
        WHERE 
          c.pk_course_id = $1
        ORDER BY 
          t.topic_name, s.subtopic_name
      `;
      
      const courseDetails = await this.dataSource.query(courseDetailsQuery, [courseID]);
      
      if (!courseDetails || courseDetails.length === 0) {
        throw new NotFoundException(`Course with ID ${courseID} not found`);
      }
      
      const courseData = this.organizeSingleCourseData(courseDetails);
      
      return this.createResponse(200, courseData);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(`Failed to fetch course details: ${error.message}`);
    }
  }

  private organizeSingleCourseData(courseDetails: any[]): any {
    const firstRow = courseDetails[0];
    const courseData = {
      courseID: firstRow.pk_course_id,
      courseName: firstRow.course_title,
      courseIntro: firstRow.course_intro,
      courseDuration: firstRow.course_duration,
      prerequisite: firstRow.prerequisite,
      courseDescription: firstRow.course_description,
      comments: firstRow.comments,
      isActive: firstRow.is_active,
      topics: []
    };
    
    const topicsMap = new Map<number, any>();
    
    courseDetails.forEach(row => {
      const topicId = row.pk_topic_id;
      
      if (topicId === null) return;
      
      if (!topicsMap.has(topicId)) {
        topicsMap.set(topicId, {
          topicID: topicId,
          topicName: row.topic_name,
          subtopics: []
        });
      }
      
      const topic = topicsMap.get(topicId);
      
      if (row.pk_subtopic_id !== null) {
        const subtopicExists = topic.subtopics.some(
          (s: any) => s.subtopicID === row.pk_subtopic_id
        );
        
        if (!subtopicExists) {
          topic.subtopics.push({
            subtopicID: row.pk_subtopic_id,
            subtopicName: row.subtopic_name,
            subtopicContent: row.subtopic_content
          });
        }
      }
    });
    
    courseData.topics = Array.from(topicsMap.values());
    
    return courseData;
  }

  async updateCourse(id: number, updateCourseDto: UpdateCourseDto): Promise<StandardResponse<CourseResponse>> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
   
    try {
      const updatedCourse = await this.updateCourseEntity(queryRunner.manager, id, updateCourseDto);
      await this.validateCourseTopics(queryRunner.manager, updatedCourse.pk_course_id);
      await this.validateTopicsHaveSubtopics(queryRunner.manager, updatedCourse.pk_course_id);
      
      await queryRunner.commitTransaction();
     
      return this.createResponse(200, {
        courseID: updatedCourse.pk_course_id,
        courseName: updatedCourse.course_title
      });
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(`Failed to update course: ${error.message}`);
    } finally {
      await queryRunner.release();
    }
  }

  private async updateCourseEntity(
    entityManager: EntityManager, 
    id: number, 
    updateCourseDto: UpdateCourseDto
  ): Promise<CoursesLookup> {
    const courseRepository = entityManager.getRepository(CoursesLookup);
    const course = await courseRepository.findOne({ where: { pk_course_id: id } });

    if (!course) {
      throw new NotFoundException(`Course with ID ${id} not found`);
    }
    
    this.applyUpdatesToCourse(course, updateCourseDto);
    course.updated_date = new Date();
    
    return await courseRepository.save(course);
  }

  private applyUpdatesToCourse(course: CoursesLookup, updateDto: UpdateCourseDto): void {
    Object.keys(updateDto).forEach(key => {
      if (updateDto[key] !== undefined) {
        if (key === 'course_description' && typeof updateDto[key] !== 'string') {
          course[key] = JSON.stringify(updateDto[key]);
        } else {
          course[key] = updateDto[key];
        }
      }
    });
  }

  private async validateTopicsHaveSubtopics(entityManager: EntityManager, courseId: number): Promise<void> {
    const topicMappings = await entityManager
      .getRepository(TopicCourseMapping)
      .find({ where: { fk_course_id: courseId } });
      
    for (const mapping of topicMappings) {
      const subtopicsCount = await entityManager.query(
        `SELECT COUNT(*) as count FROM subtopics_lookup WHERE fk_topic_id = $1`,
        [mapping.fk_topic_id]
      );
      
      if (!subtopicsCount[0].count || parseInt(subtopicsCount[0].count) === 0) {
        throw new BadRequestException(`Topic with ID ${mapping.fk_topic_id} must have at least one subtopic.`);
      }
    }
  }

  async removeCourse(id: number): Promise<StandardResponse<any>> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await this.deleteCourse(queryRunner.manager, id);
      await queryRunner.commitTransaction();
     
      return this.createResponse(200, {
        message: `Course deleted successfully`,
        courseID: id
      });
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(`Failed to remove course: ${error.message}`);
    } finally {
      await queryRunner.release();
    }
  }

  private async deleteCourse(entityManager: EntityManager, id: number): Promise<void> {
    const courseRepository = entityManager.getRepository(CoursesLookup);
    const course = await courseRepository.findOne({ where: { pk_course_id: id } });
    
    if (!course) {
      throw new NotFoundException(`Course with ID ${id} not found`);
    }
    
    await entityManager
      .getRepository(TopicCourseMapping)
      .delete({ fk_course_id: id });
    
    await courseRepository.remove(course);
  }

  async findCourseByTitle(title: string): Promise<CoursesLookup | null> {
    return await this.courseRepository.findOne({ where: { course_title: title } });
  }
}