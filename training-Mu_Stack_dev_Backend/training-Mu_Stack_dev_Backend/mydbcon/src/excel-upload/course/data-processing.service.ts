import { Injectable, Inject, forwardRef, Logger } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { CoursesLookup } from "../../courses-lookup/entity/courses.entity"
import { ExcelData, StandardResponse, TopicWithSubtopicsResponse } from "./course.interfaces"
import { ExcelHandlingService } from "./excel-handling.service"
import { DataExtractionService } from "./data-extraction.service"
import { DataStorageService } from "./data-storage.service"

@Injectable()
export class DataProcessingService {
  private readonly logger = new Logger(DataProcessingService.name);

  constructor(
    private readonly dataSource: DataSource,
    @Inject(forwardRef(() => ExcelHandlingService))
    private readonly excelHandlingService: ExcelHandlingService,
    private readonly dataExtractionService: DataExtractionService,
    private readonly dataStorageService: DataStorageService
  ) {}

  async processExcelData(
    normalizedCourseData: ExcelData[],
    normalizedTopicData: ExcelData[],
    normalizedSubtopicData: ExcelData[],
    subtopicsSheetName?: string
  ): Promise<StandardResponse<any>> {
    // Prepare data structures for processing
    const courseMap = new Map<string, ExcelData>();
    const topicsByCourse = new Map<string, Map<string, ExcelData>>();
    const subtopicsByTopic = new Map<string, Map<string, ExcelData[]>>();

    // Organize and map data relationships
    this.processCoursesData(normalizedCourseData, courseMap, topicsByCourse);
    this.processTopicsData(normalizedTopicData, topicsByCourse, subtopicsByTopic);
    this.processSubtopicsData(normalizedSubtopicData, subtopicsSheetName, topicsByCourse, subtopicsByTopic, normalizedTopicData);

    // Log data structure contents for debugging
    this.logDataStructures(courseMap, topicsByCourse, subtopicsByTopic);

    // Process each course within its own transaction
    return this.processCourses(courseMap, topicsByCourse, subtopicsByTopic);
  }

  private logDataStructures(
    courseMap: Map<string, ExcelData>,
    topicsByCourse: Map<string, Map<string, ExcelData>>,
    subtopicsByTopic: Map<string, Map<string, ExcelData[]>>
  ): void {
    // Log course information
    this.logger.debug(`Course map contains ${courseMap.size} courses`);
    
    // Log topic information
    for (const [courseTitle, topicsMap] of topicsByCourse.entries()) {
      this.logger.debug(`Course "${courseTitle}" has ${topicsMap.size} topics`);
      for (const topicName of topicsMap.keys()) {
        this.logger.debug(`- Topic: ${topicName}`);
      }
    }
    
    // Log subtopic information
    for (const [topicName, subtopicsMap] of subtopicsByTopic.entries()) {
      this.logger.debug(`Topic "${topicName}" has ${subtopicsMap.size} subtopic entries`);
      for (const [subtopicName, subtopicItems] of subtopicsMap.entries()) {
        this.logger.debug(`- Subtopic "${subtopicName}" has ${subtopicItems.length} content items`);
      }
    }
  }

  private processCoursesData(
    normalizedCourseData: ExcelData[],
    courseMap: Map<string, ExcelData>,
    topicsByCourse: Map<string, Map<string, ExcelData>>
  ): void {
    for (const course of normalizedCourseData) {
      const courseTitle = this.dataExtractionService.getFieldValue(course, 'Title');
      if (courseTitle) {
        courseMap.set(courseTitle, course);
        topicsByCourse.set(courseTitle, new Map<string, ExcelData>());
      }
    }
    this.logger.log(`Processed ${courseMap.size} course entries`);
  }

  private processTopicsData(
    normalizedTopicData: ExcelData[],
    topicsByCourse: Map<string, Map<string, ExcelData>>,
    subtopicsByTopic: Map<string, Map<string, ExcelData[]>>
  ): void {
    for (const topic of normalizedTopicData) {
      const topicName = this.dataExtractionService.getFieldValue(topic, 'Topic');
      const courseTitle = this.dataExtractionService.getFieldValue(topic, 'Course');
      
      if (!topicName || !courseTitle) {
        this.logger.warn(`Skipping topic with missing name or course reference: ${JSON.stringify(topic)}`);
        continue;
      }
      
      this.initializeCourseTopics(topicsByCourse, courseTitle);
      topicsByCourse.get(courseTitle).set(topicName, topic);
      this.initializeSubtopics(subtopicsByTopic, topicName);
    }
    this.logger.log(`Mapped topics to ${topicsByCourse.size} courses`);
  }

  private initializeCourseTopics(topicsByCourse: Map<string, Map<string, ExcelData>>, courseTitle: string): void {
    if (!topicsByCourse.has(courseTitle)) {
      topicsByCourse.set(courseTitle, new Map<string, ExcelData>());
    }
  }

  private initializeSubtopics(subtopicsByTopic: Map<string, Map<string, ExcelData[]>>, topicName: string): void {
    if (!subtopicsByTopic.has(topicName)) {
      subtopicsByTopic.set(topicName, new Map<string, ExcelData[]>());
    }
  }

  private processSubtopicsData(
    normalizedSubtopicData: ExcelData[],
    subtopicsSheetName: string | undefined,
    topicsByCourse: Map<string, Map<string, ExcelData>>,
    subtopicsByTopic: Map<string, Map<string, ExcelData[]>>,
    normalizedTopicData: ExcelData[]
  ): void {
    // Log subtopic data for debugging
    this.logger.debug(`Processing ${normalizedSubtopicData.length} subtopic entries`);
    
    if (normalizedSubtopicData.length > 0) {
      // Log sample subtopic data for debugging
      if (normalizedSubtopicData.length > 0) {
        const sample = normalizedSubtopicData[0];
        this.logger.debug(`Sample subtopic data: ${JSON.stringify(sample)}`);
        this.logger.debug(`Available keys: ${Object.keys(sample).join(', ')}`);
      }
      
      // Process from subtopics sheet
      this.dataExtractionService.processSubtopicSheet(normalizedSubtopicData, subtopicsByTopic);
      this.logger.log(`Processed ${normalizedSubtopicData.length} subtopics from subtopics sheet`);
    } else {
      // Process subtopics from topics sheet
      this.dataExtractionService.processTopicSheetSubtopics(normalizedTopicData, topicsByCourse, subtopicsByTopic);
      this.logger.log(`Processed subtopics from topics sheet`);
    }
    
    this.logger.log(`Mapped subtopics to ${subtopicsByTopic.size} topics`);
  }

  /************* TRANSACTION FLOW STARTS HERE *************/
  
  /**
   * Process all courses with their associated topics and subtopics
   * Each course is processed within its own transaction
   */
  private async processCourses(
    courseMap: Map<string, ExcelData>,
    topicsByCourse: Map<string, Map<string, ExcelData>>,
    subtopicsByTopic: Map<string, Map<string, ExcelData[]>>
  ): Promise<StandardResponse<any>> {
    const successResults: { course: { courseID: number; courseName: string }; topics: TopicWithSubtopicsResponse[] }[] = [];
    const failedResults: { courseTitle: string; reason: string }[] = [];

    // Process each course in its own transaction
    for (const [courseTitle, courseData] of courseMap.entries()) {
      await this.processSingleCourse(courseTitle, courseData, topicsByCourse, subtopicsByTopic, successResults, failedResults);
    }

    return this.createProcessResponse(successResults, failedResults);
  }

  /**
   * Process a single course with its topics and subtopics within a transaction
   */
  private async processSingleCourse(
    courseTitle: string,
    courseData: ExcelData,
    topicsByCourse: Map<string, Map<string, ExcelData>>,
    subtopicsByTopic: Map<string, Map<string, ExcelData[]>>,
    successResults: { course: { courseID: number; courseName: string }; topics: TopicWithSubtopicsResponse[] }[],
    failedResults: { courseTitle: string; reason: string }[]
  ): Promise<void> {
    this.logger.log(`Processing course: ${courseTitle}`);
    
    // 1. TRANSACTION INITIALIZATION
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 2. PERFORM DATABASE OPERATIONS WITHIN TRANSACTION
      // Create course entity
      const courseEntity = await this.createCourseEntity(queryRunner.manager, courseTitle, courseData);
      const courseId = courseEntity.pk_course_id;
      const courseTopics = topicsByCourse.get(courseTitle) || new Map<string, ExcelData>();

      // Validate course has topics
      if (courseTopics.size === 0) {
        await this.handleTransactionFailure(queryRunner, failedResults, courseTitle, 'No topics found for this course');
        return;
      }

      // Process topics and their subtopics
      const savedTopics = await this.processCourseTopics(queryRunner.manager, courseTopics, courseId, subtopicsByTopic);
      
      // 3. DECIDE ON TRANSACTION OUTCOME (COMMIT OR ROLLBACK)
      await this.handleTransactionResult(queryRunner, savedTopics, courseId, courseTitle, successResults, failedResults);
    } catch (error) {
      // 4. HANDLE EXCEPTIONS WITHIN TRANSACTION
      this.logger.error(`Error processing course ${courseTitle}: ${error.message}`, error.stack);
      await this.handleTransactionFailure(queryRunner, failedResults, courseTitle, `Error: ${error.message}`);
    } finally {
      // 5. ENSURE TRANSACTION CLEANUP
      await this.cleanupTransaction(queryRunner);
    }
  }

  /**
   * Handle transaction commitment on success
   */
  private async handleTransactionResult(
    queryRunner: any,
    savedTopics: TopicWithSubtopicsResponse[],
    courseId: number,
    courseTitle: string,
    successResults: { course: { courseID: number; courseName: string }; topics: TopicWithSubtopicsResponse[] }[],
    failedResults: { courseTitle: string; reason: string }[]
  ): Promise<void> {
    if (savedTopics.length > 0) {
      // Transaction succeeded - COMMIT
      await queryRunner.commitTransaction();
      successResults.push({
        course: { courseID: courseId, courseName: courseTitle },
        topics: savedTopics
      });
      this.logger.log(`Successfully imported course: ${courseTitle} with ${savedTopics.length} topics`);
    } else {
      // No valid topics with subtopics - ROLLBACK
      await this.handleTransactionFailure(queryRunner, failedResults, courseTitle, 'No valid topics with subtopics found');
    }
  }

  /**
   * Handle transaction rollback on failure
   */
  private async handleTransactionFailure(
    queryRunner: any,
    failedResults: { courseTitle: string; reason: string }[],
    courseTitle: string,
    reason: string
  ): Promise<void> {
    await queryRunner.rollbackTransaction();
    failedResults.push({ courseTitle, reason });
    this.logger.warn(`Failed to import course: ${courseTitle} - ${reason}`);
  }

  /**
   * Ensure transaction cleanup regardless of outcome
   */
  private async cleanupTransaction(queryRunner: any): Promise<void> {
    if (queryRunner.isTransactionActive) {
      await queryRunner.rollbackTransaction();
    }
    await queryRunner.release();
  }

  /************* TRANSACTION FLOW ENDS HERE *************/

  private async createCourseEntity(
    entityManager: EntityManager,
    courseTitle: string,
    courseData: ExcelData
  ): Promise<CoursesLookup> {
    // Extract course intro and convert it to a JSON string
    const courseIntroData = this.dataExtractionService.extractCourseIntro(courseData);
    const courseIntroString = JSON.stringify(courseIntroData);

    const createCourseDto = {
      course_title: courseTitle,
      course_description: this.dataExtractionService.getFieldValue(courseData, 'Description') || '',
      course_duration: this.dataExtractionService.processDuration(courseData),
      prerequisite: this.dataExtractionService.getFieldValue(courseData, 'Prerequisites') || '',
      comments: this.dataExtractionService.getFieldValue(courseData, 'Comments') || '',
      is_active: true,
      created_by: '1', // Changed from number to string
      course_intro: courseIntroString // Store complex object as a JSON string
    };
    return await this.dataStorageService.createCourseWithTransaction(entityManager, createCourseDto);
  }

  private async processCourseTopics(
    entityManager: EntityManager,
    courseTopics: Map<string, ExcelData>,
    courseId: number,
    subtopicsByTopic: Map<string, Map<string, ExcelData[]>>
  ): Promise<TopicWithSubtopicsResponse[]> {
    const savedTopics: TopicWithSubtopicsResponse[] = [];

    for (const [topicName, topic] of courseTopics.entries()) {
      this.logger.debug(`Processing topic: ${topicName} for course ID: ${courseId}`);
      
      // Get subtopics for this topic
      const topicSubtopics = subtopicsByTopic.get(topicName);
      
      // Skip topics with no subtopics
      if (!topicSubtopics || topicSubtopics.size === 0) {
        this.logger.warn(`Skipping topic ${topicName} for course ID ${courseId} because it has no subtopics`);
        continue;
      }
      
      // Log available subtopics for debugging
      this.logger.debug(`Topic ${topicName} has ${topicSubtopics.size} subtopic entries`);
      for (const [subtopicName, items] of topicSubtopics.entries()) {
        this.logger.debug(`- Subtopic ${subtopicName} has ${items.length} content items`);
      }

      const savedTopic = await this.processTopic(entityManager, topicName, topic, courseId, topicSubtopics);
      if (savedTopic.subtopics.length > 0) {
        savedTopics.push(savedTopic);
      } else {
        this.logger.warn(`Topic ${topicName} was saved but has no valid subtopics`);
      }
    }

    return savedTopics;
  }

  async processTopic(
    manager: EntityManager,
    topicName: string,
    topic: ExcelData,
    courseId: number,
    topicSubtopics: Map<string, ExcelData[]>
  ): Promise<TopicWithSubtopicsResponse> {
    this.logger.debug(`Creating topic: ${topicName}`);
    const topicResult = await this.createTopic(manager, topicName, topic);
    const topicId = topicResult.pk_topic_id;
    
    this.logger.debug(`Creating mapping between topic ID ${topicId} and course ID ${courseId}`);
    await this.dataExtractionService.createTopicCourseMapping(manager, topicId, courseId);
    
    const savedTopic: TopicWithSubtopicsResponse = {
      topicID: topicId,
      topicName: topicResult.topic_name,
      subtopics: []
    };
    
    this.logger.debug(`Processing subtopics for topic: ${topicName} (ID: ${topicId})`);
    const subtopicResults = await this.processSubtopics(manager, topicName, topicId, topicSubtopics);
    savedTopic.subtopics = subtopicResults;
    
    if (savedTopic.subtopics.length === 0) {
      this.logger.warn(`Topic ${topicName} (ID: ${topicId}) has no valid subtopics, removing mapping`);
      await this.removeTopicCourseMapping(manager, topicId, courseId, topicName);
    } else {
      this.logger.debug(`Topic ${topicName} (ID: ${topicId}) has ${savedTopic.subtopics.length} valid subtopics`);
    }
    
    return savedTopic;
  }

  private async createTopic(
    manager: EntityManager, 
    topicName: string, 
    topic: ExcelData
  ) {
    const comments = topic.Comments?.toString().trim() || '';
    
    return await this.dataStorageService.createTopicWithTransaction(
      manager,
      {
        topic_name: topicName,
        comments: comments,
        is_active: true,
        created_by: 1
      }
    );
  }

  private async processSubtopics(
    manager: EntityManager,
    topicName: string,
    topicId: number,
    topicSubtopics: Map<string, ExcelData[]>
  ) {
    const results = [];
    
    if (!topicSubtopics || topicSubtopics.size === 0) {
      this.logger.warn(`No subtopics found for topic ${topicName} (ID: ${topicId})`);
      return results;
    }
    
    for (const [subtopicName, subtopicItems] of topicSubtopics.entries()) {
      this.logger.debug(`Processing subtopic ${subtopicName} with ${subtopicItems.length} content items`); 
      
      // Skip empty subtopic items
      if (!subtopicItems || subtopicItems.length === 0) {
        this.logger.warn(`Subtopic ${subtopicName} has no content items, skipping`);
        continue;
      }
      
      const subtopicResults = await this.processSubtopicItems(
        manager, 
        topicName,
        topicId, 
        subtopicName, 
        subtopicItems
      );
      
      if (subtopicResults.length > 0) {
        this.logger.debug(`Successfully processed ${subtopicResults.length} content items for subtopic ${subtopicName}`);
        results.push(...subtopicResults);
      } else {
        this.logger.warn(`Failed to process any content items for subtopic ${subtopicName}`);
      }
    }
    
    return results;
  }

  private async processSubtopicItems(
    manager: EntityManager,
    topicName: string,
    topicId: number,
    subtopicName: string,
    subtopicItems: ExcelData[]
  ) {
    const results = [];
    
    for (const subtopicItem of subtopicItems) {
      try {
        // Log the subtopicItem for debugging
        this.logger.debug(`Processing subtopic item for ${subtopicName}: ${JSON.stringify(subtopicItem)}`);
        this.logger.debug(`Available fields: ${Object.keys(subtopicItem).join(', ')}`);
        
        const result = await this.processSubtopicItem(
          manager, 
          topicName,
          topicId, 
          subtopicName, 
          subtopicItem
        );
        
        if (result) {
          results.push(result);
          this.logger.debug(`Added subtopic item ${result.subtopicID} to results`);
        } else {
          this.logger.warn(`Subtopic item for ${subtopicName} returned null, skipping`);
        }
      } catch (error) {
        this.logger.error(`Failed to create subtopic ${subtopicName}: ${error.message}`, error.stack);
      }
    }
    
    return results;
  }

  private async processSubtopicItem(
    manager: EntityManager,
    topicName: string,
    topicId: number,
    subtopicName: string,
    subtopicItem: ExcelData
  ) {
    // Log original item for debugging
    this.logger.debug(`Processing subtopic item content for "${subtopicName}"`);
    
    // Extract content with comprehensive field checking
    const subtopicContent = this.extractSubtopicContent(subtopicItem);
    
    if (!subtopicContent || subtopicContent.length === 0) {
      this.logger.warn(`Skipping subtopic ${subtopicName} because it has no valid content`);
      return null;
    }
    
    const comments = subtopicItem.Comments?.toString().trim() || '';
    
    // Create subtopic
    const subtopicResult = await this.dataStorageService.createSubtopicWithTransaction(
      manager,
      {
        subtopic_name: subtopicName,
        comments: comments,
        is_active: true,
        created_by: 1,
        topic_id: topicId,
        subtopic_content: subtopicContent
      }
    );
    
    this.logger.log(`Created subtopic "${subtopicName}" (ID: ${subtopicResult.pk_subtopic_id}) under topic "${topicName}"`);
    
    return {
      subtopicID: subtopicResult.pk_subtopic_id,
      subtopicName: subtopicResult.subtopic_name,
      subtopicContent: subtopicContent
    };
  }

  /**
   * Improved extraction of subtopic content with better field handling
   */
  private extractSubtopicContent(subtopicItem: ExcelData): any[] {
    try {
      // Try to use the built-in service first
      const content = this.dataExtractionService.parseSubtopicContent(subtopicItem);
      
      // If we got content, return it
      if (content && content.length > 0) {
        return content;
      }
      
      // If no content found, try fallback extraction from common field names
      this.logger.debug(`Standard content extraction failed, trying fallback extraction`);
      
      // Get all available fields for logging
      const availableFields = Object.keys(subtopicItem);
      this.logger.debug(`Available fields: ${availableFields.join(', ')}`);
      
      // Try common field names
      const contentFieldNames = [
        'Content', 'content', 'Subtopic Content', 'subtopic_content', 
        'Description', 'description', 'Text', 'text'
      ];
      
      const codeFieldNames = [
        'CodeSnippet', 'code_snippet', 'Code', 'code', 'Code Snippet', 'Script'
      ];
      
      // Try to find content in common field names
      let contentText = null;
      let codeSnippet = null;
      
      // Find first non-empty content field
      for (const fieldName of contentFieldNames) {
        if (subtopicItem[fieldName] && subtopicItem[fieldName].toString().trim() !== '') {
          contentText = subtopicItem[fieldName].toString().trim();
          this.logger.debug(`Found content in field "${fieldName}"`);
          break;
        }
      }
      
      // Find first non-empty code field
      for (const fieldName of codeFieldNames) {
        if (subtopicItem[fieldName] && subtopicItem[fieldName].toString().trim() !== '') {
          codeSnippet = subtopicItem[fieldName].toString().trim();
          this.logger.debug(`Found code in field "${fieldName}"`);
          break;
        }
      }
      
      // If we found any content, create the content section
      if (contentText || codeSnippet) {
        const result = [];
        
        if (contentText) {
          result.push({
            heading: 'Content',
            content: contentText,
            type: 'text'
          });
        }
        
        if (codeSnippet) {
          result.push({
            heading: 'Code',
            content: codeSnippet,
            type: 'code',
            language: subtopicItem['Language'] || 'javascript'
          });
        }
        
        return result;
      }
      
      // If all extraction methods fail, return empty array
      this.logger.warn(`Could not extract any content from subtopic item`);
      return [];
      
    } catch (error) {
      this.logger.error(`Error extracting subtopic content: ${error.message}`, error.stack);
      return [];
    }
  }

  private async removeTopicCourseMapping(
    manager: EntityManager,
    topicId: number,
    courseId: number,
    topicName: string
  ) {
    const topicCourseMapping = manager.getRepository('TopicCourseMapping');
    await topicCourseMapping.delete({
      fk_topic_id: topicId,
      fk_course_id: courseId
    });
    this.logger.log(`Deleted topic-course mapping for topic "${topicName}" as it has no valid subtopics`);
  }

  private createProcessResponse(
    successResults: { course: { courseID: number; courseName: string }; topics: TopicWithSubtopicsResponse[] }[],
    failedResults: { courseTitle: string; reason: string }[]
  ): StandardResponse<any> {
    if (successResults.length === 0) {
      return this.excelHandlingService.createResponse(400, {
        message: 'No courses were imported. Each course must have at least one topic with at least one subtopic.',
        failed: failedResults
      });
    }

    return this.excelHandlingService.createResponse(201, {
      courses: successResults.map(item => ({
        courseID: item.course.courseID,
        courseName: item.course.courseName,
        topics: item.topics
      })),
      failed: failedResults.length > 0 ? failedResults : undefined,
      message: `Successfully imported ${successResults.length} courses with their respective topics and subtopics` +
               (failedResults.length > 0 ? `. Failed to import ${failedResults.length} courses.` : '')
    });
  }
}