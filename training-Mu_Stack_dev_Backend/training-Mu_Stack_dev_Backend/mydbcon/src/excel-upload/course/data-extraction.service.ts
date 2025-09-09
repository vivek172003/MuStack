import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { TopicCourseMapping } from "../../topic_course_mapping/entity/topic_course_mapping.entity";
import { ExcelData, StandardResponse, ContentSection, DurationData } from "./course.interfaces"

interface ParsedLine {
  type: 'heading' | 'content' | 'code' | 'language' | 'regular';
  value: string;
}

interface ExtractedCodeResult {
  extractedContent: string;
  extractedCode: string;
}

@Injectable()
export class DataExtractionService {
  private readonly statusMessages: Record<number, string> = {
    200: 'Success',
    201: 'Created',
    400: 'Bad Request',
    417: 'Expectation Failed',
    500: 'Internal Server Error'
  };

  private readonly fieldMappings: Record<string, string[]> = {
    Title: ['Title'],
    Description: ['Description'],
    Duration: ['Duration'],
    'Duration Type': ['Duration Type'],
    Prerequisites: ['Prerequisites'],
    Course_Overview: ['Course_Overview'],
    Learning_Reasons: ['Learning_Reasons'],
    Learning_Outcomes: ['Learning_Outcomes'],
    Comments: ['Comments'],
    Topic: ['Topic'],
    Course: ['Course'],
    Subtopic: ['Subtopic Name'],
    Content: ['Subtopic Content'],
    Heading: ['Heading'],
    CodeSnippet: ['CodeSnippet'],
    Language: ['Language']
  };

  private readonly coreCourseFields: string[] = [
    'Title', 
    'Description', 
    'Duration', 
    'Duration Type',
    'Prerequisites', 
    'Comments'
  ];

  private readonly courseIntroHeadingMappings: Record<string, string> = {
    'Course_Overview': 'Course Overview',
    'Learning_Reasons': 'Why to learn this course',
    'Learning_Outcomes': 'What you will learn in this course'
  };

  private readonly durationTypeToMetrics: Record<string, string> = {
    'Days': 'days',
    'Weeks': 'days',
    'Months': 'days',
    'Years': 'days'
  };

  private readonly conversionFactors: Record<string, number> = {
    'Days': 1,
    'Weeks': 7,
    'Months': 30,
    'Years': 365
  };

  createResponse<T>(statusCode: number, data: T): StandardResponse<T> {
    return {
      statusCode,
      statusMessage: this.statusMessages[statusCode] || 'Unknown Status',
      responseBody: data
    };
  }

  normalizeExcelData(data: any): ExcelData {
    const normalized: ExcelData = {};
    this.mapStandardFields(data, normalized);
    this.mapRemainingFields(data, normalized);
    return normalized;
  }

  private mapStandardFields(data: any, normalized: ExcelData): void {
    for (const [stdKey, aliases] of Object.entries(this.fieldMappings)) {
      for (const alias of aliases) {
        if (data[alias] !== undefined) {
          normalized[stdKey] = data[alias];
          break;
        }
      }
    }
  }

  private mapRemainingFields(data: any, normalized: ExcelData): void {
    for (const [key, value] of Object.entries(data)) {
      if (!Object.values(this.fieldMappings).flat().includes(key) && !Object.keys(normalized).includes(key)) {
        normalized[key] = value;
      }
    }
  }

  processDuration(courseData: ExcelData): DurationData {
    const durationValue = this.getFieldValue(courseData, 'Duration');
    const durationType = this.getFieldValue(courseData, 'Duration Type') || 'Days';
    
    const result: DurationData = {
      metrics: 'days',
      duration: 0
    };
    
    const numDuration = Number(durationValue) || 0;
    
    const validDurationType = Object.keys(this.conversionFactors).includes(durationType) ? 
      durationType : 'Days';
    
    result.duration = numDuration * this.conversionFactors[validDurationType];
    
    return result;
  }

  getFieldValue(item: ExcelData, fieldType: string): string {
    const value = this.checkStandardField(item, fieldType) ||
                  this.checkAliases(item, fieldType) ||
                  this.checkDirectKey(item, fieldType) ||
                  '';
    return value.trim();
  }

  private checkStandardField(item: ExcelData, fieldType: string): string | null {
    return item[fieldType] !== undefined ? item[fieldType].toString() : null;
  }

  private checkAliases(item: ExcelData, fieldType: string): string | null {
    const keys = this.fieldMappings[fieldType] || [];
    for (const key of keys) {
      if (item[key] !== undefined) {
        return item[key].toString();
      }
    }
    return null;
  }

  private checkDirectKey(item: ExcelData, fieldType: string): string | null {
    for (const key in item) {
      if (key === fieldType) {
        return item[key].toString();
      }
    }
    return null;
  }

  extractCourseIntro(courseData: ExcelData): Array<{ heading: string; content: string[] }> {
    return Object.entries(courseData)
      .filter(([key, value]) => value && !this.isCoreCourseField(key))
      .map(([key, value]) => ({
        heading: this.getStandardizedHeading(key),
        content: this.parseContentValue(value)
      }))
      .filter(section => section.content.length > 0);
  }

  private parseContentValue(value: any): string[] {
    if (typeof value !== 'string' || !value.includes('\n')) {
      return [value.toString().trim()];
    }
    return value.split('\n').map(line => line.trim()).filter(Boolean);
  }

  isCoreCourseField(fieldName: string): boolean {
    return this.coreCourseFields.includes(fieldName);
  }

  getStandardizedHeading(fieldName: string): string {
    return this.courseIntroHeadingMappings[fieldName] || fieldName.replace(/_/g, ' ');
  }

  extractCodeFromContent(content: string): ExtractedCodeResult {
    const codeRegex = /(?:code Snippet|codSnippet|code)[:\-'\s]+(.*)/i;
    const codeMatch = codeRegex.exec(content);
    if (!codeMatch) {
      return { extractedContent: content, extractedCode: '' };
    }
    const extractedCode = codeMatch[1].trim().replace(/^[:\s]*/, '').replace(/^Snippet[\s-]*/, '');
    const extractedContent = content.substring(0, content.indexOf(codeMatch[0])).trim();
    return { extractedContent, extractedCode };
  }

  parseContentLine(line: string): ParsedLine {
    if (!line.trim()) {
      return { type: 'regular', value: '' };
    }
    return this.parsePrefixedLine(line) || this.parseEmbeddedCode(line) || { type: 'regular', value: line };
  }

  private parsePrefixedLine(line: string): ParsedLine | null {
    const prefixRegex = /^(heading|title|section|content|code|Snippet|language)\s*[-:'\s]\s*(.*)/i;
    const prefixMatch = prefixRegex.exec(line);
    if (!prefixMatch) {
      return null;
    }
    const type = prefixMatch[1].toLowerCase();
    const value = prefixMatch[2].trim();
    return this.createParsedLine(type, value);
  }

  private createParsedLine(type: string, value: string): ParsedLine {
    if (type === 'heading' || type === 'title' || type === 'section') {
      return { type: 'heading', value };
    }
    if (type === 'content') {
      return { type: 'content', value };
    }
    if (type === 'code' || type === 'Snippet') {
      const cleanCode = value.replace(/^[:\s]*/, '').replace(/^Snippet[\s-]*/, '');
      return { type: 'code', value: cleanCode };
    }
    if (type === 'language') {
      return { type: 'language', value };
    }
    return { type: 'regular', value };
  }

  private parseEmbeddedCode(line: string): ParsedLine | null {
    const { extractedContent, extractedCode } = this.extractCodeFromContent(line);
    if (extractedCode) {
      return { type: 'code', value: extractedCode };
    }
    if (extractedContent) {
      return { type: 'content', value: extractedContent };
    }
    return null;
  }

  parseMultilineContent(content: string): ContentSection[] {
    if (!content) {
      return [];
    }
    if (!content.includes('\n')) {
      return this.parseSingleLineContent(content);
    }
    return this.processContentLines(content.split('\n').map(line => line.trim()).filter(Boolean));
  }

  private parseSingleLineContent(content: string): ContentSection[] {
    const { extractedContent, extractedCode } = this.extractCodeFromContent(content);
    if (!extractedContent && !extractedCode) {
      return [];
    }
    return [{
      heading: 'Content',
      content: extractedContent ? [extractedContent] : [],
      codeSnippet: extractedCode ? [extractedCode] : [],
      language: ''
    }];
  }

  private processContentLines(lines: string[]): ContentSection[] {
    const sections: ContentSection[] = [];
    let currentSection = this.createEmptySection();

    for (const line of lines) {
      const parsedLine = this.parseContentLine(line);
      if (parsedLine.type === 'heading') {
        this.addSectionIfNotEmpty(sections, currentSection);
        currentSection = { heading: parsedLine.value, content: [], codeSnippet: [], language: '' };
      } else {
        this.updateSectionWithParsedLine(currentSection, parsedLine);
      }
    }
    this.addSectionIfNotEmpty(sections, currentSection);
    return sections;
  }

  private createEmptySection(): ContentSection {
    return { heading: 'Content', content: [], codeSnippet: [], language: '' };
  }

  private addSectionIfNotEmpty(sections: ContentSection[], section: ContentSection): void {
    if (this.isNonEmptySection(section)) {
      sections.push({ ...section });
    }
  }

  private updateSectionWithParsedLine(section: ContentSection, parsedLine: ParsedLine): void {
    if (!parsedLine.value) {
      return;
    }
    if (parsedLine.type === 'content' || parsedLine.type === 'regular') {
      section.content.push(parsedLine.value);
    } else if (parsedLine.type === 'code') {
      section.codeSnippet.push(parsedLine.value);
    } else if (parsedLine.type === 'language') {
      section.language = parsedLine.value;
    }
  }

  isNonEmptySection(section: ContentSection): boolean {
    return section.content.length > 0 || section.codeSnippet.length > 0;
  }

  parseSubtopicContent(subtopicItem: ExcelData): ContentSection[] {
    const heading = this.getFieldValue(subtopicItem, 'Heading') || 'Content';
    const content = this.getFieldValue(subtopicItem, 'Content');
    const codeSnippet = this.getFieldValue(subtopicItem, 'CodeSnippet');
    const language = this.getFieldValue(subtopicItem, 'Language');

    if (this.hasComplexContent(content)) {
      return this.processComplexContent(content, heading, language);
    }
    return this.processSimpleContent(heading, content, codeSnippet, language);
  }

  private hasComplexContent(content: string): boolean {
    return !!content && (content.includes('\n') || /code\s*Snippet|codeSnippet/i.test(content));
  }

  private processComplexContent(content: string, defaultHeading: string, defaultLanguage: string): ContentSection[] {
    return this.parseMultilineContent(content)
      .map(section => ({
        heading: section.heading || defaultHeading,
        content: section.content,
        language: defaultLanguage || section.language,
        codeSnippet: section.codeSnippet
      }))
      .filter(section => this.isNonEmptySection(section));
  }

  private processSimpleContent(heading: string, content: string, codeSnippet: string, language: string): ContentSection[] {
    const section: ContentSection = { heading, content: [], language, codeSnippet: [] };
    this.addContentToSection(section, content);
    this.addCodeSnippetToSection(section, codeSnippet);
    return this.isNonEmptySection(section) ? [section] : [];
  }

  private addContentToSection(section: ContentSection, content: string): void {
    if (!content) {
      return;
    }
    const { extractedContent, extractedCode } = this.extractCodeFromContent(content);
    if (extractedContent) {
      section.content.push(extractedContent);
    }
    if (extractedCode) {
      section.codeSnippet.push(extractedCode);
    }
  }

  private addCodeSnippetToSection(section: ContentSection, codeSnippet: string): void {
    if (!codeSnippet) {
      return;
    }
    const cleanCode = codeSnippet.replace(/^[:\s]*/, '').replace(/^Snippet[\s-]*/, '');
    if (cleanCode) {
      section.codeSnippet.push(cleanCode);
    }
  }

  async createTopicCourseMapping(
    manager: EntityManager, 
    topicId: number, 
    courseId: number
  ): Promise<void> {
    const mappingRepository = manager.getRepository(TopicCourseMapping);
    const existingMapping = await mappingRepository.findOne({
      where: { fk_topic_id: topicId, fk_course_id: courseId }
    });
    if (existingMapping) {
      return;
    }
    await this.saveNewMapping(mappingRepository, topicId, courseId);
  }

  private async saveNewMapping(
    mappingRepository: any,
    topicId: number,
    courseId: number
  ): Promise<void> {
    const newMapping = new TopicCourseMapping();
    newMapping.fk_topic_id = topicId;
    newMapping.fk_course_id = courseId;
    newMapping.created_by = 1;
    await mappingRepository.save(newMapping);
    console.log(`Created mapping between topic ID ${topicId} and course ID ${courseId}`);
  }

  processSubtopicSheet(
    normalizedSubtopicData: ExcelData[],
    subtopicsByTopic: Map<string, Map<string, ExcelData[]>>
  ): void {
    for (const subtopic of normalizedSubtopicData) {
      this.processSingleSubtopic(subtopic, subtopicsByTopic);
    }
  }

  private processSingleSubtopic(
    subtopic: ExcelData,
    subtopicsByTopic: Map<string, Map<string, ExcelData[]>>
  ): void {
    const subtopicName = this.getFieldValue(subtopic, 'Subtopic');
    const topicName = this.getFieldValue(subtopic, 'Topic');
    if (!subtopicName || !topicName || !subtopicsByTopic.has(topicName)) {
      return;
    }
    this.addSubtopicToMap(subtopicsByTopic, topicName, subtopicName, subtopic);
  }

  private addSubtopicToMap(
    subtopicsByTopic: Map<string, Map<string, ExcelData[]>>,
    topicName: string,
    subtopicName: string,
    subtopicData: ExcelData
  ): void {
    const topicSubtopics = subtopicsByTopic.get(topicName);
    if (!topicSubtopics) {
      return;
    }
    if (!topicSubtopics.has(subtopicName)) {
      topicSubtopics.set(subtopicName, []);
    }
    const subtopicArray = topicSubtopics.get(subtopicName);
    if (subtopicArray) {
      subtopicArray.push(subtopicData);
    }
  }

  processTopicSheetSubtopics(
    normalizedTopicData: ExcelData[],
    topicsByCourse: Map<string, Map<string, ExcelData>>,
    subtopicsByTopic: Map<string, Map<string, ExcelData[]>>
  ): void {
    for (const row of normalizedTopicData) {
      this.processSingleTopicRow(row, topicsByCourse, subtopicsByTopic);
    }
  }

  private processSingleTopicRow(
    row: ExcelData,
    topicsByCourse: Map<string, Map<string, ExcelData>>,
    subtopicsByTopic: Map<string, Map<string, ExcelData[]>>
  ): void {
    const subtopicName = this.getFieldValue(row, 'Subtopic');
    const topicName = this.getFieldValue(row, 'Topic');
    const courseTitle = this.getFieldValue(row, 'Course');
    if (!subtopicName || !topicName || !courseTitle) {
      return;
    }
    this.ensureCourseAndTopicExist(topicsByCourse, courseTitle, topicName);
    this.ensureSubtopicExists(subtopicsByTopic, topicName, subtopicName, row);
  }

  private ensureCourseAndTopicExist(
    topicsByCourse: Map<string, Map<string, ExcelData>>,
    courseTitle: string,
    topicName: string
  ): void {
    if (!topicsByCourse.has(courseTitle)) {
      topicsByCourse.set(courseTitle, new Map<string, ExcelData>());
    }
    const courseTopics = topicsByCourse.get(courseTitle);
    if (courseTopics && !courseTopics.has(topicName)) {
      courseTopics.set(topicName, { Topic: topicName, Course: courseTitle });
    }
  }

  private ensureSubtopicExists(
    subtopicsByTopic: Map<string, Map<string, ExcelData[]>>,
    topicName: string,
    subtopicName: string,
    rowData: ExcelData
  ): void {
    if (!subtopicsByTopic.has(topicName)) {
      subtopicsByTopic.set(topicName, new Map<string, ExcelData[]>());
    }
    const topicSubtopics = subtopicsByTopic.get(topicName);
    if (topicSubtopics) {
      if (!topicSubtopics.has(subtopicName)) {
        topicSubtopics.set(subtopicName, []);
      }
      const subtopicArray = topicSubtopics.get(subtopicName);
      if (subtopicArray) {
        subtopicArray.push(rowData);
      }
    }
  }

  findSheet(workbook: any, pattern: string): string | undefined {
    return workbook.SheetNames.find((name: string) => 
      name.toLowerCase().includes(pattern.toLowerCase())
    );
  }
}