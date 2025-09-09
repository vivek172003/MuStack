import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import IntroTemplateAPIcalls from './IntroTemplateAPIcalls';

// Mock axios module
vi.mock('axios');

describe('IntroTemplateAPIcalls', () => {
  const mockCourseID = '123';
  const mockSessionID = 'test-session-id';
  
  beforeEach(() => {
    // Clear all mocks before each test
    vi.clearAllMocks();
    
    // Set environment variables for testing
    import.meta.env = {
      VITE_API_COURSE_DETAILS: 'http://localhost:3000/course_details',
      VITE_API_OPTED_COURSE: 'http://localhost:3000/enrolled-courses'
    };
  });
  
  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('fetchCourseData', () => {
    it('should fetch course data successfully', async () => {
      // Mock successful response
      const mockResponse = {
        data: {
          responseBody: {
            id: mockCourseID,
            title: 'Test Course',
            description: 'A test course'
          }
        }
      };
      
      axios.get.mockResolvedValueOnce(mockResponse);
      
      const result = await IntroTemplateAPIcalls.fetchCourseData(mockCourseID, mockSessionID);
      
      expect(axios.get).toHaveBeenCalledWith(
        'http://localhost:3000/course_details',
        {
          params: { courseID: mockCourseID },
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${mockSessionID}`
          }
        }
      );
      
      expect(result).toEqual({
        success: true,
        courseData: mockResponse.data.responseBody
      });
    });
    
    it('should return error when courseID is missing', async () => {
      const result = await IntroTemplateAPIcalls.fetchCourseData(null, mockSessionID);
      
      expect(result).toEqual({
        success: false,
        error: 'Missing courseID or sessionID'
      });
      
      expect(axios.get).not.toHaveBeenCalled();
    });
    
    it('should return error when sessionID is missing', async () => {
      const result = await IntroTemplateAPIcalls.fetchCourseData(mockCourseID, null);
      
      expect(result).toEqual({
        success: false,
        error: 'Missing courseID or sessionID'
      });
      
      expect(axios.get).not.toHaveBeenCalled();
    });
    
    it('should handle API error with response message', async () => {
      // Mock error response
      const errorMessage = 'Course not found';
      const error = {
        response: {
          data: {
            message: errorMessage
          }
        }
      };
      
      axios.get.mockRejectedValueOnce(error);
      
      const result = await IntroTemplateAPIcalls.fetchCourseData(mockCourseID, mockSessionID);
      
      expect(result).toEqual({
        success: false,
        error: errorMessage
      });
    });
    
    it('should handle API error with generic error message', async () => {
      // Mock error without response
      const errorMessage = 'Network error';
      const error = new Error(errorMessage);
      
      axios.get.mockRejectedValueOnce(error);
      
      const result = await IntroTemplateAPIcalls.fetchCourseData(mockCourseID, mockSessionID);
      
      expect(result).toEqual({
        success: false,
        error: errorMessage
      });
    });
    
    it('should handle API error with no specific message', async () => {
      // Mock error without message
      const error = {};
      
      axios.get.mockRejectedValueOnce(error);
      
      const result = await IntroTemplateAPIcalls.fetchCourseData(mockCourseID, mockSessionID);
      
      expect(result).toEqual({
        success: false,
        error: 'An error occurred while fetching course data'
      });
    });
  });

  describe('enrollInCourse', () => {
    it('should enroll in course successfully when message contains "enrolled"', async () => {
      // Mock successful response
      const mockResponse = {
        data: {
          message: 'Successfully enrolled in course',
          responseBody: {
            enrollmentId: '456',
            courseId: mockCourseID
          }
        },
        status: 200
      };
      
      axios.post.mockResolvedValueOnce(mockResponse);
      
      const result = await IntroTemplateAPIcalls.enrollInCourse(mockCourseID, mockSessionID);
      
      expect(axios.post).toHaveBeenCalledWith(
        'http://localhost:3000/enrolled-courses',
        {
          courseID: parseInt(mockCourseID, 10)
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${mockSessionID}`
          }
        }
      );
      
      expect(result).toEqual({
        success: true,
        courseID: mockCourseID,
        data: mockResponse.data.responseBody
      });
    });
    
    it('should enroll in course successfully when status is 200 but no "enrolled" message', async () => {
      // Mock successful response with status 200 but different message
      const mockResponse = {
        data: {
          message: 'Operation completed',
          responseBody: {
            enrollmentId: '456',
            courseId: mockCourseID
          }
        },
        status: 200
      };
      
      axios.post.mockResolvedValueOnce(mockResponse);
      
      const result = await IntroTemplateAPIcalls.enrollInCourse(mockCourseID, mockSessionID);
      
      expect(result).toEqual({
        success: true,
        courseID: mockCourseID,
        data: mockResponse.data.responseBody
      });
    });
    
    it('should handle successful enrollment with no responseBody', async () => {
      // Mock successful response without responseBody
      const mockResponse = {
        data: {
          message: 'Successfully enrolled in course'
        },
        status: 200
      };
      
      axios.post.mockResolvedValueOnce(mockResponse);
      
      const result = await IntroTemplateAPIcalls.enrollInCourse(mockCourseID, mockSessionID);
      
      expect(result).toEqual({
        success: true,
        courseID: mockCourseID,
        data: mockResponse.data
      });
    });
    
    it('should return error when courseID is missing', async () => {
      const result = await IntroTemplateAPIcalls.enrollInCourse(null, mockSessionID);
      
      expect(result).toEqual({
        success: false,
        error: 'Missing courseID or sessionID'
      });
      
      expect(axios.post).not.toHaveBeenCalled();
    });
    
    it('should return error when sessionID is missing', async () => {
      const result = await IntroTemplateAPIcalls.enrollInCourse(mockCourseID, null);
      
      expect(result).toEqual({
        success: false,
        error: 'Missing courseID or sessionID'
      });
      
      expect(axios.post).not.toHaveBeenCalled();
    });
    
    it('should handle enrollment failure with API error message', async () => {
      // Mock failed response
      const mockResponse = {
        data: {
          message: 'Enrollment failed - course is full',
        },
        status: 400
      };
      
      axios.post.mockResolvedValueOnce(mockResponse);
      
      const result = await IntroTemplateAPIcalls.enrollInCourse(mockCourseID, mockSessionID);
      
      expect(result).toEqual({
        success: false,
        error: 'Enrollment failed - course is full'
      });
    });
    
    it('should handle enrollment failure with no specific message', async () => {
      // Mock failed response without message
      const mockResponse = {
        data: {},
        status: 400
      };
      
      axios.post.mockResolvedValueOnce(mockResponse);
      
      const result = await IntroTemplateAPIcalls.enrollInCourse(mockCourseID, mockSessionID);
      
      expect(result).toEqual({
        success: false,
        error: 'Enrollment failed'
      });
    });
    
    it('should handle API error with response message', async () => {
      // Mock error response
      const errorMessage = 'Server error';
      const error = {
        response: {
          data: {
            message: errorMessage
          }
        }
      };
      
      axios.post.mockRejectedValueOnce(error);
      
      const result = await IntroTemplateAPIcalls.enrollInCourse(mockCourseID, mockSessionID);
      
      expect(result).toEqual({
        success: false,
        error: errorMessage
      });
    });
    
    it('should handle API error with generic error message', async () => {
      // Mock error without response
      const errorMessage = 'Network error';
      const error = new Error(errorMessage);
      
      axios.post.mockRejectedValueOnce(error);
      
      const result = await IntroTemplateAPIcalls.enrollInCourse(mockCourseID, mockSessionID);
      
      expect(result).toEqual({
        success: false,
        error: errorMessage
      });
    });
    
    it('should handle API error with no specific message', async () => {
      // Mock error without message
      const error = {};
      
      axios.post.mockRejectedValueOnce(error);
      
      const result = await IntroTemplateAPIcalls.enrollInCourse(mockCourseID, mockSessionID);
      
      expect(result).toEqual({
        success: false,
        error: 'An error occurred while enrolling in the course'
      });
    });
  });
});