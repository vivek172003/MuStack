// course.interfaces.ts

export interface CourseResponse {
    courseID: number;
    courseName: string;
}
  
export interface StandardResponse<T> {
    statusCode: number;
    statusMessage: string;
    responseBody: T;
}
  
export interface TopicResponse {
    topicID: number;
    topicName: string;
}
  
export interface TopicWithSubtopicsResponse {
    topicID: number;
    topicName: string;
    subtopics: {
      subtopicID: number;
      subtopicName: string;
      subtopicContent?: ContentSection[];
    }[];
}
  
// Excel data interfaces
export interface ExcelData {
    [key: string]: any;
}
  
export interface ContentSection {
    heading: string;
    content: string[];
    language: string;
    codeSnippet: string[];
}
  
export interface SubtopicContent {
    sections: ContentSection[];
}

// Add the missing DurationData interface
export interface DurationData {
    metrics: string;
    duration: number;
}