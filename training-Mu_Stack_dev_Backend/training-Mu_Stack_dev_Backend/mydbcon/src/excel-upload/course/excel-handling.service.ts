import { Injectable, BadRequestException, Inject, forwardRef } from '@nestjs/common';
import * as XLSX from 'xlsx';
import { existsSync } from 'fs';
import { Logger } from '@nestjs/common';
import { ExcelData, StandardResponse } from './course.interfaces';
import { DataProcessingService } from './data-processing.service';
import { DataExtractionService } from './data-extraction.service';

/**
 * Interface defining the structure of validated course data.
 */
interface ValidatedCourseData {
  course: ExcelData;
  topics: Array<ExcelData & { subtopics: ExcelData[] }>;
}

/**
 * Service responsible for handling Excel file parsing, validation, and processing.
 * Ensures that courses have topics and subtopics before database operations.
 */
@Injectable()
export class ExcelHandlingService {
  private readonly logger = new Logger(ExcelHandlingService.name);

  constructor(
    @Inject(forwardRef(() => DataProcessingService))
    private readonly dataProcessingService: DataProcessingService,
    private readonly dataExtractionService: DataExtractionService,
  ) {}

  /**
   * Parses an Excel file, validates its data, and processes valid courses.
   * @param filePath Path to the Excel file.
   * @returns StandardResponse with processing results.
   * @throws BadRequestException if file or required sheets are missing, or validation fails.
   */
  async parseExcel(filePath: string): Promise<StandardResponse<any>> {
    this.logger.log(`Starting Excel parsing for file: ${filePath}`);

    // Validate file existence
    if (!existsSync(filePath)) {
      this.logger.error(`File not found: ${filePath}`);
      throw new BadRequestException(`File not found at path: ${filePath}`);
    }

    try {
      // Read Excel file
      const workbook = XLSX.readFile(filePath);
      this.logger.debug(`Excel file read successfully: ${filePath}`);

      // Find required sheets
      const courseSheetName = this.dataExtractionService.findSheet(workbook, 'Courses');
      const topicsSheetName = this.dataExtractionService.findSheet(workbook, 'Topics');
      const subtopicsSheetName = this.dataExtractionService.findSheet(workbook, 'Subtopics');

      // Validate required sheets
      if (!courseSheetName) {
        this.logger.error('Course sheet not found in Excel file');
        throw new BadRequestException('Course sheet not found in Excel file');
      }
      if (!topicsSheetName) {
        this.logger.error('Topics sheet not found in Excel file');
        throw new BadRequestException('Topics sheet not found in Excel file');
      }
      if (!subtopicsSheetName) {
        this.logger.error('Subtopics sheet not found in Excel file');
        throw new BadRequestException('Subtopics sheet not found in Excel file');
      }

      // Process the Excel data
      return await this.processExcelData(
        workbook,
        courseSheetName,
        topicsSheetName,
        subtopicsSheetName,
      );
    } catch (error) {
      this.logger.error(`Excel parsing error for file ${filePath}: ${error.message}`, error.stack);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(`Error parsing Excel file: ${error.message}`);
    }
  }

  /**
   * Processes Excel data by extracting, filtering, normalizing, and validating it.
   * @param workbook The Excel workbook.
   * @param courseSheetName Name of the course sheet.
   * @param topicsSheetName Name of the topics sheet.
   * @param subtopicsSheetName Name of the subtopics sheet.
   * @returns StandardResponse with processing results.
   */
  private async processExcelData(
    workbook: XLSX.WorkBook,
    courseSheetName: string,
    topicsSheetName: string,
    subtopicsSheetName: string,
  ): Promise<StandardResponse<any>> {
    this.logger.debug(`Processing Excel sheets: ${courseSheetName}, ${topicsSheetName}, ${subtopicsSheetName}`);

    // Extract raw data from sheets
    const rawCourseData = this.extractSheetData(workbook, 'Courses');
    const rawTopicData = this.extractSheetData(workbook, 'Topics');
    const rawSubtopicData = this.extractSheetData(workbook, 'Subtopics');

    // Filter out invalid rows
    const filteredCourseData = this.filterValidRows(rawCourseData, ['Title']);
    const filteredTopicData = this.filterValidRows(rawTopicData, ['Topic', 'Course']);
    const filteredSubtopicData = this.filterValidSubtopicRows(rawSubtopicData);

    // Log data counts for debugging
    this.logger.log(
      `Found ${filteredCourseData.length} valid courses, ` +
      `${filteredTopicData.length} valid topics, ` +
      `${filteredSubtopicData.length} valid subtopics`,
    );

    // Validate sheet data
    if (filteredCourseData.length === 0) {
      this.logger.error('No valid courses found in course sheet');
      throw new BadRequestException('Course sheet is empty or contains no valid data');
    }
    if (filteredTopicData.length === 0) {
      this.logger.error('No valid topics found in topic sheet');
      throw new BadRequestException('Topics sheet is empty or contains no valid data');
    }
    if (filteredSubtopicData.length === 0) {
      this.logger.warn('No valid subtopics found in subtopic sheet');
    }

    // Normalize data
    const normalizedCourseData = this.normalizeData(filteredCourseData);
    const normalizedTopicData = this.normalizeData(filteredTopicData);
    const normalizedSubtopicData = this.normalizeData(filteredSubtopicData);

    // Validate course-topic-subtopic relationships
    const validatedData = this.validateCourseData(
      normalizedCourseData,
      normalizedTopicData,
      normalizedSubtopicData,
    );

    // Process validated data
    return await this.processValidatedData(
      validatedData,
      normalizedTopicData,
      normalizedSubtopicData,
    );
  }

  /**
   * Extracts data from an Excel sheet as JSON.
   * @param workbook The Excel workbook.
   * @param sheetName Name of the sheet to extract.
   * @returns Array of raw data rows.
   */
  private extractSheetData(workbook: XLSX.WorkBook, sheetName: string): any[] {
    this.logger.debug(`Extracting data from sheet: ${sheetName}`);
    return XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: null });
  }

  /**
   * Filters rows that have all required fields with non-empty values.
   * @param data Array of raw data rows.
   * @param requiredFields Fields that must be present and non-empty.
   * @returns Filtered array of valid rows.
   */
  private filterValidRows(data: any[], requiredFields: string[]): any[] {
    const isValidRow = (row: any): boolean => {
      return requiredFields.every(
        field => row[field] && row[field].toString().trim() !== '',
      );
    };
    return data.filter(isValidRow);
  }

  /**
   * Filters subtopic rows that have at least a Subtopic name and a Topic reference.
   * Optionally validates Content if required.
   * @param data Array of raw subtopic data rows.
   * @returns Filtered array of valid subtopic rows.
   */
  private filterValidSubtopicRows(data: any[]): any[] {
    const isValidSubtopicRow = (row: any): boolean => {
      const hasSubtopic = (row['Subtopic Name'] || row['Subtopic']) && 
        (row['Subtopic Name'] || row['Subtopic']).toString().trim() !== '';
      const hasTopic = row['Topic'] && row['Topic'].toString().trim() !== '';
      const hasValidContent = row['Content'] ? row['Content'].toString().trim() !== '' : true;
      if (!hasValidContent) {
        this.logger.warn(`Invalid content for subtopic: ${row['Subtopic Name'] || row['Subtopic']}`);
      }
      return hasSubtopic && hasTopic && hasValidContent;
    };
    return data.filter(isValidSubtopicRow);
  }

  /**
   * Normalizes raw data using DataExtractionService.
   * @param data Array of raw data rows.
   * @returns Array of normalized ExcelData.
   */
  private normalizeData(data: any[]): ExcelData[] {
    return data.map(item => {
      const normalized = this.dataExtractionService.normalizeExcelData(item);
      this.logger.debug(`Normalized data: ${JSON.stringify(normalized)}`);
      return normalized;
    });
  }

  /**
   * Validates that each course has topics, and each topic has subtopics.
   * @param courses Normalized course data.
   * @param topics Normalized topic data.
   * @param subtopics Normalized subtopic data.
   * @returns Array of validated course data with associated topics and subtopics.
   */
  private validateCourseData(
    courses: ExcelData[],
    topics: ExcelData[],
    subtopics: ExcelData[],
  ): ValidatedCourseData[] {
    this.logger.debug('Validating course-topic-subtopic relationships');

    const validatedData: ValidatedCourseData[] = [];
    const failedCourses: { courseTitle: string; reason: string }[] = [];

    for (const course of courses) {
      const courseTitle = this.getNormalizedFieldValue(course, 'Title');
      if (!courseTitle) {
        failedCourses.push({ courseTitle: 'Unknown', reason: 'Missing course title' });
        continue;
      }

      // Find topics for this course
      const courseTopics = topics.filter(topic => {
        const topicCourseTitle = this.getNormalizedFieldValue(topic, 'Course');
        return topicCourseTitle.toLowerCase() === courseTitle.toLowerCase();
      });

      if (courseTopics.length === 0) {
        failedCourses.push({
          courseTitle,
          reason: `No topics found for course ${courseTitle}`,
        });
        continue;
      }

      const topicsWithSubtopics: Array<ExcelData & { subtopics: ExcelData[] }> = [];

      for (const topic of courseTopics) {
        const topicName = this.getNormalizedFieldValue(topic, 'Topic');
        if (!topicName) {
          this.logger.warn(`Topic with missing name for course ${courseTitle}`);
          continue;
        }

        // Find subtopics for this topic
        const topicSubtopics = subtopics.filter(subtopic => {
          const subtopicTopicName = this.getNormalizedFieldValue(subtopic, 'Topic');
          return subtopicTopicName.toLowerCase() === topicName.toLowerCase();
        });

        // Log for debugging
        this.logger.debug(`Found ${topicSubtopics.length} subtopics for topic ${topicName}`);
        topicSubtopics.forEach(sub => {
          this.logger.debug(`Subtopic: ${sub.Subtopic || sub['Subtopic Name']}`);
        });

        if (topicSubtopics.length > 0) {
          topicsWithSubtopics.push({ ...topic, subtopics: topicSubtopics });
        } else {
          this.logger.warn(`No subtopics found for topic ${topicName} in course ${courseTitle}`);
        }
      }

      if (topicsWithSubtopics.length === 0) {
        failedCourses.push({
          courseTitle,
          reason: `No topics with valid subtopics found for course ${courseTitle}`,
        });
        continue;
      }

      validatedData.push({ course, topics: topicsWithSubtopics });
    }

    if (validatedData.length === 0) {
      this.logger.error('No valid courses with topics and subtopics found');
      throw new BadRequestException({
        message: 'No valid courses found. Each course must have at least one topic with at least one subtopic.',
        failed: failedCourses,
      });
    }

    if (failedCourses.length > 0) {
      this.logger.warn(`Some courses failed validation: ${JSON.stringify(failedCourses)}`);
    }

    this.logger.log(`Validated ${validatedData.length} courses with topics and subtopics`);
    return validatedData;
  }

  /**
   * Processes validated course data by passing it to DataProcessingService.
   * @param validatedData Array of validated course data.
   * @param allTopics All normalized topic data.
   * @param allSubtopics All normalized subtopic data.
   * @returns StandardResponse with processing results.
   */
  private async processValidatedData(
    validatedData: ValidatedCourseData[],
    allTopics: ExcelData[],
    allSubtopics: ExcelData[],
  ): Promise<StandardResponse<any>> {
    this.logger.debug('Processing validated course data');

    try {
      // Extract validated courses and their associated topics and subtopics
      const courses = validatedData.map(data => data.course);

      // Structure the topics and subtopics for processing
      const structuredData = validatedData.map(data => ({
        course: data.course,
        topics: data.topics.map(topic => ({
          topic,
          subtopics: topic.subtopics,
        })),
      }));

      // Log structured data for debugging
      structuredData.forEach(data => {
        this.logger.debug(`Course: ${data.course.Title}, Topics: ${data.topics.length}`);
        data.topics.forEach(t => {
          this.logger.debug(`Topic: ${t.topic.Topic}, Subtopics: ${t.subtopics.length}`);
          t.subtopics.forEach(s => this.logger.debug(`Subtopic: ${s.Subtopic || s['Subtopic Name']}`));
        });
      });

      this.logger.debug(`Prepared ${structuredData.length} structured course entries for processing`);

      // Pass validated data to DataProcessingService
      const result = await this.dataProcessingService.processExcelData(
        courses,
        allTopics,
        allSubtopics,
      );

      // Check for processing errors - Using type assertion to access potential error properties
      if (result.statusCode >= 400) {
        // Using type assertion for safe access to properties that might exist in the result
        const resultObj = result as any;
        const errorMessage = typeof resultObj === 'object' ? 
          (resultObj.message || resultObj.error || 'Unknown error') : 
          'Unknown error';
          
        this.logger.warn(`Processing failed: ${JSON.stringify(result)}`);
        throw new BadRequestException(`Processing failed: ${errorMessage}`);
      }

      this.logger.log(`Completed processing with status: ${result.statusCode}`);
      return result;
    } catch (error) {
      this.logger.error(`Error processing validated data: ${error.message}`, error.stack);
      return this.createResponse(500, { message: `Error processing data: ${error.message}` });
    }
  }

  /**
   * Retrieves a field value from normalized Excel data with case-insensitive and trimmed output.
   * @param item Normalized Excel data.
   * @param fieldType Field to retrieve.
   * @returns The field value as a string.
   */
  private getNormalizedFieldValue(item: ExcelData, fieldType: string): string {
    const value = this.dataExtractionService.getFieldValue(item, fieldType);
    return value ? value.trim() : '';
  }

  /**
   * Creates a standardized response.
   * @param statusCode HTTP status code.
   * @param data Response data.
   * @returns StandardResponse object.
   */
  createResponse<T>(statusCode: number, data: T): StandardResponse<T> {
    return this.dataExtractionService.createResponse(statusCode, data);
  }
}