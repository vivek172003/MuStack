import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { downloadExcelTemplate, uploadCoursesFromExcel } from './AddCourseByExcelAPIcalls';
import axios from 'axios';
import * as XLSX from 'xlsx';

// Mock dependencies
vi.mock('axios');
vi.mock('xlsx', () => {
  return {
    utils: {
      book_new: vi.fn(() => ({})),
      aoa_to_sheet: vi.fn(() => ({ 
        '!cols': [],
        '!rows': [],
        '!ref': 'A1:Z1'
      })),
      sheet_add_aoa: vi.fn(),
      book_append_sheet: vi.fn(),
      decode_range: vi.fn(() => ({ s: { c: 0 }, e: { c: 5 } })),
      encode_cell: vi.fn(() => 'A1')
    },
    write: vi.fn(() => new Uint8Array(10))
  };
});

describe('Excel API Functions', () => {
  // Setup for environment variables and global mocks
  const originalEnv = process.env;
  
  beforeEach(() => {
    // Mock the environment variable
    vi.stubEnv('VITE_API_COURSES', 'https://api.example.com/courses');
    
    // Mock Blob
    global.Blob = vi.fn(() => ({
      size: 10,
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    }));
    
    // Mock window URL and document operations
    global.URL = {
      createObjectURL: vi.fn(() => 'mock-url'),
      revokeObjectURL: vi.fn()
    };
    
    // Mock document elements and functions
    const mockLink = {
      href: '',
      setAttribute: vi.fn(),
      click: vi.fn()
    };
    global.document = {
      createElement: vi.fn(() => mockLink),
      body: {
        appendChild: vi.fn(),
        removeChild: vi.fn()
      }
    };
    
    // Mock setTimeout
    global.setTimeout = vi.fn(fn => fn());
  });

  afterEach(() => {
    // Restore original environment and clear mocks
    process.env = originalEnv;
    vi.unstubAllEnvs();
    vi.resetAllMocks();
  });

  describe('downloadExcelTemplate', () => {
    it('should create and download an Excel template with default headers', () => {
      // Act
      const result = downloadExcelTemplate();
      
      // Assert
      expect(result).toBe(true);
      expect(XLSX.utils.book_new).toHaveBeenCalledTimes(1);
      expect(XLSX.utils.aoa_to_sheet).toHaveBeenCalledTimes(3); // Once for each sheet
      expect(XLSX.utils.book_append_sheet).toHaveBeenCalledTimes(3); // For Courses, Topics, and Subtopics
      expect(XLSX.write).toHaveBeenCalledTimes(1);
      expect(document.createElement).toHaveBeenCalledWith('a');
      expect(document.body.appendChild).toHaveBeenCalled();
      expect(document.body.removeChild).toHaveBeenCalled();
      expect(global.URL.createObjectURL).toHaveBeenCalled();
      expect(global.URL.revokeObjectURL).toHaveBeenCalled();
    });

    it('should create templates with custom headers when provided', () => {
      // Arrange
      const customOptions = {
        courseHeaders: ['Custom1', 'Custom2'],
        topicHeaders: ['TopicCustom1', 'TopicCustom2'],
        subtopicHeaders: ['SubCustom1', 'SubCustom2'],
        validDurationTypes: ['hours', 'minutes']
      };
      
      // Act
      downloadExcelTemplate(customOptions);
      
      // Assert
      // Check if the first call to aoa_to_sheet used the custom course headers
      expect(XLSX.utils.aoa_to_sheet.mock.calls[0][0]).toEqual([customOptions.courseHeaders]);
      // Second call should use topic headers
      expect(XLSX.utils.aoa_to_sheet.mock.calls[1][0]).toEqual([customOptions.topicHeaders]);
      // Third call should use subtopic headers
      expect(XLSX.utils.aoa_to_sheet.mock.calls[2][0]).toEqual([customOptions.subtopicHeaders]);
    });
    
    it('should handle errors during template creation', () => {
      // Arrange
      XLSX.utils.book_new.mockImplementationOnce(() => {
        throw new Error('Test error');
      });
      
      // Act & Assert
      expect(() => downloadExcelTemplate()).toThrow('Failed to create template: Test error');
    });
  });

  describe('uploadCoursesFromExcel', () => {
    const mockFile = new File(['dummy content'], 'test.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const accessToken = 'test-token';
    
    beforeEach(() => {
      // Reset FormData mock for each test
      global.FormData = class FormData {
        constructor() {
          this.data = {};
        }
        append(key, value) {
          this.data[key] = value;
        }
        get(key) {
          return this.data[key];
        }
      };
    });
    
    it('should upload a single file successfully', async () => {
      // Arrange
      const mockResponse = {
        data: {
          statusCode: 201,
          statusMessage: 'Created',
          responseBody: {
            courses: [{ id: '1', title: 'Test Course' }],
            failed: [],
            message: 'Successfully imported 1 course'
          }
        }
      };
      axios.post.mockResolvedValueOnce(mockResponse);
      
      // Act
      const result = await uploadCoursesFromExcel([mockFile], accessToken);
      
      // Assert
      expect(axios.post).toHaveBeenCalledTimes(1);
      expect(axios.post).toHaveBeenCalledWith(
        'https://api.example.com/courses/upload',
        expect.any(FormData),
        {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${accessToken}`
          }
        }
      );
      expect(result).toEqual({ fileName: 'test.xlsx', ...mockResponse.data });
    });
    
    it('should handle uploading multiple files', async () => {
      // Arrange
      const mockFile2 = new File(['content 2'], 'test2.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      
      const mockResponse1 = {
        data: {
          statusCode: 201,
          responseBody: {
            courses: [{ id: '1', title: 'Course 1' }],
            failed: [],
            message: 'Imported 1 course'
          }
        }
      };
      
      const mockResponse2 = {
        data: {
          statusCode: 201,
          responseBody: {
            courses: [{ id: '2', title: 'Course 2' }],
            failed: [{ title: 'Failed Course', error: 'Invalid data' }],
            message: 'Imported 1 course, failed 1'
          }
        }
      };
      
      axios.post.mockResolvedValueOnce(mockResponse1);
      axios.post.mockResolvedValueOnce(mockResponse2);
      
      // Act
      const result = await uploadCoursesFromExcel([mockFile, mockFile2], accessToken);
      
      // Assert
      expect(axios.post).toHaveBeenCalledTimes(2);
      expect(result.responseBody.courses.length).toBe(2);
      expect(result.responseBody.failed.length).toBe(1);
      expect(result.responseBody.message).toContain('Successfully imported 2 courses');
      expect(result.responseBody.message).toContain('Failed to import 1 courses');
    });
    
    it('should throw error when no files are provided', async () => {
      // Act & Assert
      await expect(uploadCoursesFromExcel([], accessToken)).rejects.toThrow('No files provided');
    });
    
    it('should throw error when files array is undefined', async () => {
      // Act & Assert
      await expect(uploadCoursesFromExcel(undefined, accessToken)).rejects.toThrow('No files provided');
    });
    
    it('should throw error when no access token is provided', async () => {
      // Act & Assert
      await expect(uploadCoursesFromExcel([mockFile], '')).rejects.toThrow('Authentication required');
    });
    
    it('should handle API errors correctly', async () => {
      // Arrange
      const errorResponse = {
        response: {
          data: {
            error: 'Invalid file format'
          },
          status: 400
        }
      };
      axios.post.mockRejectedValueOnce(errorResponse);
      
      // Act & Assert
      await expect(uploadCoursesFromExcel([mockFile], accessToken)).rejects.toEqual(errorResponse);
    });
    
    it('should handle network errors correctly', async () => {
      // Arrange
      const networkError = new Error('Network error');
      axios.post.mockRejectedValueOnce(networkError);
      
      // Act & Assert
      await expect(uploadCoursesFromExcel([mockFile], accessToken)).rejects.toEqual(networkError);
    });
  });
});