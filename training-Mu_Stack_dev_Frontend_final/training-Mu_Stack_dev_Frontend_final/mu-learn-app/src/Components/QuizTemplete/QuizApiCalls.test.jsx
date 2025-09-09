import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import { fetchQuizData, submitQuizData } from '././QuizApiCalls'; // Update path as needed

// Mock axios
vi.mock('axios');

// Mock import.meta.env
vi.mock('import.meta.env', () => ({
  env: {
    VITE_API_FINAL_QUIZ: 'http://localhost:3000/quiz'
  }
}));

// Mock console methods to prevent them from cluttering test output
console.log = vi.fn();
console.error = vi.fn();

// Mock sessionStorage
const mockSessionStorage = (() => {
  let store = {};
  return {
    getItem: vi.fn((key) => store[key] || null),
    setItem: vi.fn((key, value) => {
      store[key] = value.toString();
    }),
    clear: vi.fn(() => {
      store = {};
    }),
    removeItem: vi.fn((key) => {
      delete store[key];
    }),
  };
})();

Object.defineProperty(window, 'sessionStorage', {
  value: mockSessionStorage
});

describe('Quiz Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSessionStorage.clear();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('fetchQuizData', () => {
    it('should fetch quiz data successfully', async () => {
      // Arrange
      const mockResponse = {
        data: {
          quiz: {
            id: '1',
            title: 'Test Quiz',
            questions: []
          }
        }
      };
      axios.get.mockResolvedValueOnce(mockResponse);

      const courseID = 'course123';
      const sessionID = 'session456';

      // Act
      const result = await fetchQuizData(courseID, sessionID);

      // Assert
      expect(axios.get).toHaveBeenCalledWith('http://localhost:3000/quiz', {
        params: { courseID },
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionID}`
        }
      });
      expect(result).toEqual(mockResponse.data);
      expect(console.log).toHaveBeenCalledWith('Quiz data fetched:', mockResponse.data);
    });

    it('should throw error when courseID is missing', async () => {
      // Arrange
      const courseID = null;
      const sessionID = 'session456';

      // Act & Assert
      await expect(fetchQuizData(courseID, sessionID)).rejects.toThrow('Missing courseID or sessionID');
    });

    it('should throw error when sessionID is missing', async () => {
      // Arrange
      const courseID = 'course123';
      const sessionID = null;

      // Act & Assert
      await expect(fetchQuizData(courseID, sessionID)).rejects.toThrow('Missing courseID or sessionID');
    });

    it('should throw error when API request fails with response data', async () => {
      // Arrange
      const mockError = {
        response: {
          data: {
            message: 'Authentication failed'
          }
        }
      };
      axios.get.mockRejectedValueOnce(mockError);

      const courseID = 'course123';
      const sessionID = 'session456';

      // Act & Assert
      await expect(fetchQuizData(courseID, sessionID)).rejects.toEqual('Authentication failed');
      expect(console.error).toHaveBeenCalledWith('Error fetching quiz:', mockError);
    });

    it('should throw original error when API request fails without response data message', async () => {
      // Arrange
      const mockError = new Error('Network error');
      axios.get.mockRejectedValueOnce(mockError);

      const courseID = 'course123';
      const sessionID = 'session456';

      // Act & Assert
      await expect(fetchQuizData(courseID, sessionID)).rejects.toEqual(mockError);
      expect(console.error).toHaveBeenCalledWith('Error fetching quiz:', mockError);
    });

    it('should throw error when API request fails with response but no data', async () => {
      // Arrange
      const mockError = {
        response: {}
      };
      axios.get.mockRejectedValueOnce(mockError);

      const courseID = 'course123';
      const sessionID = 'session456';

      // Act & Assert
      await expect(fetchQuizData(courseID, sessionID)).rejects.toEqual(mockError);
      expect(console.error).toHaveBeenCalledWith('Error fetching quiz:', mockError);
    });
  });

  describe('submitQuizData', () => {
    it('should submit quiz data successfully', async () => {
      // Arrange
      const mockResponse = {
        data: {
          success: true,
          responseBody: {
            marksObtained: 85
          }
        }
      };
      axios.post.mockResolvedValueOnce(mockResponse);

      const sessionID = 'session456';
      const courseID = 'course123';
      const answers = [
        { questionID: 'q1', selectedOptionID: 'opt1' },
        { questionID: 'q2', selectedOptionID: 'opt3' }
      ];

      // Act
      const result = await submitQuizData(sessionID, courseID, answers);

      // Assert
      expect(axios.post).toHaveBeenCalledWith(
        'http://localhost:3000/quiz',
        {
          courseID,
          attemptSnapshot: [
            { questionID: 'q1', selectedOptionID: 'opt1' },
            { questionID: 'q2', selectedOptionID: 'opt3' }
          ]
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${sessionID}`
          },
          withCredentials: true
        }
      );
      expect(result).toEqual(mockResponse.data);
      expect(console.log).toHaveBeenCalledWith('Quiz submitted successfully:', mockResponse.data);
      expect(mockSessionStorage.setItem).toHaveBeenCalledWith('finalScore', 85);
    });

    it('should submit quiz data successfully without marksObtained', async () => {
      // Arrange
      const mockResponse = {
        data: {
          success: true,
          responseBody: {}
        }
      };
      axios.post.mockResolvedValueOnce(mockResponse);

      const sessionID = 'session456';
      const courseID = 'course123';
      const answers = [
        { questionID: 'q1', selectedOptionID: 'opt1' },
        { questionID: 'q2', selectedOptionID: 'opt3' }
      ];

      // Act
      const result = await submitQuizData(sessionID, courseID, answers);

      // Assert
      expect(result).toEqual(mockResponse.data);
      expect(mockSessionStorage.setItem).not.toHaveBeenCalled();
    });

    it('should throw error when sessionID is missing', async () => {
      // Arrange
      const sessionID = null;
      const courseID = 'course123';
      const answers = [
        { questionID: 'q1', selectedOptionID: 'opt1' }
      ];

      // Act & Assert
      await expect(submitQuizData(sessionID, courseID, answers)).rejects.toThrow(
        'Missing sessionID, courseID, or invalid answers format'
      );
    });

    it('should throw error when courseID is missing', async () => {
      // Arrange
      const sessionID = 'session456';
      const courseID = null;
      const answers = [
        { questionID: 'q1', selectedOptionID: 'opt1' }
      ];

      // Act & Assert
      await expect(submitQuizData(sessionID, courseID, answers)).rejects.toThrow(
        'Missing sessionID, courseID, or invalid answers format'
      );
    });

    it('should throw error when answers is not an array', async () => {
      // Arrange
      const sessionID = 'session456';
      const courseID = 'course123';
      const answers = 'not an array';

      // Act & Assert
      await expect(submitQuizData(sessionID, courseID, answers)).rejects.toThrow(
        'Missing sessionID, courseID, or invalid answers format'
      );
    });

    it('should throw error with response data message when API request fails', async () => {
      // Arrange
      const mockError = {
        response: {
          data: {
            message: 'Invalid quiz answers'
          }
        }
      };
      axios.post.mockRejectedValueOnce(mockError);

      const sessionID = 'session456';
      const courseID = 'course123';
      const answers = [
        { questionID: 'q1', selectedOptionID: 'opt1' }
      ];

      // Act & Assert
      await expect(submitQuizData(sessionID, courseID, answers)).rejects.toThrow('Invalid quiz answers');
      expect(console.error).toHaveBeenCalledWith('Error submitting quiz:', mockError);
    });

    it('should throw error with response data error when API request fails with error field', async () => {
      // Arrange
      const mockError = {
        response: {
          data: {
            error: 'Server error'
          }
        }
      };
      axios.post.mockRejectedValueOnce(mockError);

      const sessionID = 'session456';
      const courseID = 'course123';
      const answers = [
        { questionID: 'q1', selectedOptionID: 'opt1' }
      ];

      // Act & Assert
      await expect(submitQuizData(sessionID, courseID, answers)).rejects.toThrow('Server error');
      expect(console.error).toHaveBeenCalledWith('Error submitting quiz:', mockError);
    });

    it('should throw error with error message when API request fails with no response data', async () => {
      // Arrange
      const mockError = new Error('Network error');
      axios.post.mockRejectedValueOnce(mockError);

      const sessionID = 'session456';
      const courseID = 'course123';
      const answers = [
        { questionID: 'q1', selectedOptionID: 'opt1' }
      ];

      // Act & Assert
      await expect(submitQuizData(sessionID, courseID, answers)).rejects.toThrow('Network error');
      expect(console.error).toHaveBeenCalledWith('Error submitting quiz:', mockError);
    });

    it('should throw default error message when API request fails with no error details', async () => {
      // Arrange
      const mockError = {};
      axios.post.mockRejectedValueOnce(mockError);

      const sessionID = 'session456';
      const courseID = 'course123';
      const answers = [
        { questionID: 'q1', selectedOptionID: 'opt1' }
      ];

      // Act & Assert
      await expect(submitQuizData(sessionID, courseID, answers)).rejects.toThrow(
        'An error occurred while submitting the quiz'
      );
      expect(console.error).toHaveBeenCalledWith('Error submitting quiz:', mockError);
    });

    it('should log the submission payload correctly', async () => {
      // Arrange
      const mockResponse = { data: { success: true } };
      axios.post.mockResolvedValueOnce(mockResponse);

      const sessionID = 'session456';
      const courseID = 'course123';
      const answers = [
        { questionID: 'q1', selectedOptionID: 'opt1' },
        { questionID: 'q2', selectedOptionID: 'opt2' }
      ];

      const expectedPayload = {
        courseID,
        attemptSnapshot: answers.map(answer => ({
          questionID: answer.questionID,
          selectedOptionID: answer.selectedOptionID
        }))
      };

      // Act
      await submitQuizData(sessionID, courseID, answers);

      // Assert
      expect(console.log).toHaveBeenCalledWith(
        'Submission payload:',
        JSON.stringify(expectedPayload)
      );
    });
  });
});