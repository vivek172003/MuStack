import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import knowledgeTestReducer, {
  fetchKnowledgeTestQuestions,
  submitKnowledgeTest,
  resetTest,
  loadQuestionsForTopic,
  clearCourseQuestions,
  clearAllCachedData,
  clearActiveTest,
  clearKnowledgeTestQuestions
} from '../knowledgeTestSlice'; // Adjust the import path as needed
import axios from 'axios';
import { configureStore } from '@reduxjs/toolkit';

// Mock axios
vi.mock('axios');

// Mock environment variable
vi.stubGlobal('import.meta', { 
  env: { 
    VITE_API_KNOWLEDGE_TEST: 'https://api.example.com/knowledge-test' 
  } 
});

describe('Knowledge Test Slice', () => {
  let store;
  const mockSessionID = 'test-session-123';
  const mockCourseID = 'course-123';
  const mockTopicID = 'topic-456';
  const mockQuestions = [
    { id: 'q1', text: 'Question 1', options: [] },
    { id: 'q2', text: 'Question 2', options: [] }
  ];
  const mockAttemptSnapshot = [
    { questionId: 'q1', selectedOption: 'opt1' },
    { questionId: 'q2', selectedOption: 'opt2' }
  ];

  beforeEach(() => {
    // Create a fresh store before each test
    store = configureStore({
      reducer: {
        knowledgeTest: knowledgeTestReducer
      }
    });

    // Clear all mocks before each test
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('Initial State', () => {
    it('should have the correct initial state', () => {
      const state = store.getState().knowledgeTest;
      
      expect(state).toEqual({
        questions: [],
        loading: false,
        error: null,
        submissionResult: null,
        score: 0,
        attemptSnapshot: [],
        currentCourseID: null,
        currentTopicID: null,
        questionsByCourseAndTopic: {}
      });
    });
  });

  describe('Async Thunks', () => {
    describe('fetchKnowledgeTestQuestions', () => {
      it('should fetch questions successfully', async () => {
        // Setup axios mock
        axios.get.mockResolvedValueOnce({
          data: {
            questions: mockQuestions
          }
        });

        // Dispatch the action
        await store.dispatch(fetchKnowledgeTestQuestions({
          courseID: mockCourseID,
          topicID: mockTopicID,
          sessionID: mockSessionID
        }));

        // Check if axios was called with correct parameters
        expect(axios.get).toHaveBeenCalledWith(
          'https://api.example.com/knowledge-test',
          {
            params: { courseID: mockCourseID, topicID: mockTopicID },
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${mockSessionID}`
            }
          }
        );

        // Check state after successful fetch
        const state = store.getState().knowledgeTest;
        expect(state.loading).toBe(false);
        expect(state.questions).toEqual(mockQuestions);
        expect(state.questionsByCourseAndTopic[mockCourseID][mockTopicID]).toEqual(mockQuestions);
        expect(state.currentCourseID).toBe(mockCourseID);
        expect(state.currentTopicID).toBe(mockTopicID);
        expect(state.error).toBeNull();
      });

      it('should handle fetch error properly', async () => {
        // Setup axios mock to reject
        const errorMessage = 'Network error';
        axios.get.mockRejectedValueOnce(new Error(errorMessage));

        // Dispatch the action
        await store.dispatch(fetchKnowledgeTestQuestions({
          courseID: mockCourseID,
          topicID: mockTopicID,
          sessionID: mockSessionID
        }));

        // Check state after error
        const state = store.getState().knowledgeTest;
        expect(state.loading).toBe(false);
        expect(state.error).toBe(errorMessage);
      });

      it('should handle API response error message', async () => {
        // Setup axios mock to reject with API error format
        const errorMessage = 'Invalid course ID';
        axios.get.mockRejectedValueOnce({
          response: {
            data: {
              message: errorMessage
            }
          }
        });

        // Dispatch the action
        await store.dispatch(fetchKnowledgeTestQuestions({
          courseID: mockCourseID,
          topicID: mockTopicID,
          sessionID: mockSessionID
        }));

        // Check state after error
        const state = store.getState().knowledgeTest;
        expect(state.loading).toBe(false);
        expect(state.error).toBe(errorMessage);
      });

      it('should handle missing required parameters', async () => {
        // Dispatch with missing parameters
        await store.dispatch(fetchKnowledgeTestQuestions({
          courseID: mockCourseID,
          // topicID missing
          sessionID: mockSessionID
        }));

        // Check state after error
        const state = store.getState().knowledgeTest;
        expect(state.loading).toBe(false);
        expect(state.error).toBe('Missing required parameters');
      });

      it('should handle invalid response format', async () => {
        // Setup axios mock with invalid response format
        axios.get.mockResolvedValueOnce({
          data: {
            // questions field missing
          }
        });

        // Dispatch the action
        await store.dispatch(fetchKnowledgeTestQuestions({
          courseID: mockCourseID,
          topicID: mockTopicID,
          sessionID: mockSessionID
        }));

        // Check state after error
        const state = store.getState().knowledgeTest;
        expect(state.loading).toBe(false);
        expect(state.error).toBe('Invalid response format: Missing questions data');
      });

      it('should skip API call when questions are already cached', async () => {
        // First, populate the cache
        store = configureStore({
          reducer: {
            knowledgeTest: knowledgeTestReducer
          },
          preloadedState: {
            knowledgeTest: {
              questions: [],
              loading: false,
              error: null,
              submissionResult: null,
              score: 0,
              attemptSnapshot: [],
              currentCourseID: null,
              currentTopicID: null,
              questionsByCourseAndTopic: {
                [mockCourseID]: {
                  [mockTopicID]: mockQuestions
                }
              }
            }
          }
        });

        // Setup axios mock
        axios.get.mockResolvedValueOnce({
          data: {
            questions: mockQuestions
          }
        });

        // Dispatch the action
        await store.dispatch(fetchKnowledgeTestQuestions({
          courseID: mockCourseID,
          topicID: mockTopicID,
          sessionID: mockSessionID
        }));

        // Axios should not be called
        expect(axios.get).not.toHaveBeenCalled();
      });

      it('should force fetch questions when force=true even if cached', async () => {
        // First, populate the cache
        store = configureStore({
          reducer: {
            knowledgeTest: knowledgeTestReducer
          },
          preloadedState: {
            knowledgeTest: {
              questions: [],
              loading: false,
              error: null,
              submissionResult: null,
              score: 0,
              attemptSnapshot: [],
              currentCourseID: null,
              currentTopicID: null,
              questionsByCourseAndTopic: {
                [mockCourseID]: {
                  [mockTopicID]: mockQuestions
                }
              }
            }
          }
        });

        // Setup axios mock
        axios.get.mockResolvedValueOnce({
          data: {
            questions: mockQuestions
          }
        });

        // Dispatch with force=true
        await store.dispatch(fetchKnowledgeTestQuestions({
          courseID: mockCourseID,
          topicID: mockTopicID,
          sessionID: mockSessionID,
          force: true
        }));

        // Axios should be called despite having cached data
        expect(axios.get).toHaveBeenCalled();
      });
    });

    describe('submitKnowledgeTest', () => {
      it('should submit test successfully', async () => {
        const mockResult = {
          marksObtained: 75,
          attemptSnapshot: mockAttemptSnapshot,
          passed: true
        };

        // Setup axios mock
        axios.post.mockResolvedValueOnce({
          data: mockResult
        });

        // Dispatch the action
        await store.dispatch(submitKnowledgeTest({
          courseID: mockCourseID,
          topicID: mockTopicID,
          attemptSnapshot: mockAttemptSnapshot,
          sessionID: mockSessionID
        }));

        // Check if axios was called with correct parameters
        expect(axios.post).toHaveBeenCalledWith(
          'https://api.example.com/knowledge-test',
          {
            courseID: mockCourseID,
            topicID: mockTopicID,
            attemptSnapshot: mockAttemptSnapshot
          },
          {
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${mockSessionID}`
            }
          }
        );

        // Check state after successful submission
        const state = store.getState().knowledgeTest;
        expect(state.loading).toBe(false);
        expect(state.score).toBe(75);
        expect(state.attemptSnapshot).toEqual(mockAttemptSnapshot);
        expect(state.submissionResult.passed).toBe(true);
      });

      it('should handle submission error properly', async () => {
        // Setup axios mock to reject
        const errorMessage = 'Submission failed';
        axios.post.mockRejectedValueOnce(new Error(errorMessage));

        // Dispatch the action
        await store.dispatch(submitKnowledgeTest({
          courseID: mockCourseID,
          topicID: mockTopicID,
          attemptSnapshot: mockAttemptSnapshot,
          sessionID: mockSessionID
        }));

        // Check state after error
        const state = store.getState().knowledgeTest;
        expect(state.loading).toBe(false);
        expect(state.error).toBe(errorMessage);
      });

      it('should handle missing required parameters for submission', async () => {
        // Dispatch with missing parameters
        await store.dispatch(submitKnowledgeTest({
          courseID: mockCourseID,
          topicID: mockTopicID,
          // attemptSnapshot missing
          sessionID: mockSessionID
        }));

        // Check state after error
        const state = store.getState().knowledgeTest;
        expect(state.loading).toBe(false);
        expect(state.error).toBe('Missing required parameters for submission');
      });

      it('should handle invalid response format for submission', async () => {
        // Setup axios mock with null response data
        axios.post.mockResolvedValueOnce({
          data: null
        });

        // Dispatch the action
        await store.dispatch(submitKnowledgeTest({
          courseID: mockCourseID,
          topicID: mockTopicID,
          attemptSnapshot: mockAttemptSnapshot,
          sessionID: mockSessionID
        }));

        // Check state after error
        const state = store.getState().knowledgeTest;
        expect(state.loading).toBe(false);
        expect(state.error).toBe('Invalid response format: Missing response data');
      });
    });
  });

  describe('Synchronous Actions', () => {
    it('should reset test correctly', () => {
      // Setup initial state with data
      store = configureStore({
        reducer: {
          knowledgeTest: knowledgeTestReducer
        },
        preloadedState: {
          knowledgeTest: {
            questions: mockQuestions,
            loading: false,
            error: 'Previous error',
            submissionResult: { passed: true },
            score: 80,
            attemptSnapshot: mockAttemptSnapshot,
            currentCourseID: mockCourseID,
            currentTopicID: mockTopicID,
            questionsByCourseAndTopic: {
              [mockCourseID]: {
                [mockTopicID]: mockQuestions
              }
            }
          }
        }
      });

      // Dispatch reset action
      store.dispatch(resetTest());

      // Check state after reset
      const state = store.getState().knowledgeTest;
      expect(state.submissionResult).toBeNull();
      expect(state.error).toBeNull();
      expect(state.score).toBe(0);
      expect(state.attemptSnapshot).toEqual([]);
      expect(state.questions).toEqual(mockQuestions); // Should keep cached questions
      expect(state.currentCourseID).toBe(mockCourseID);
      expect(state.currentTopicID).toBe(mockTopicID);
    });

    it('should load questions for topic from cache correctly', () => {
      // Setup initial state with cached questions
      store = configureStore({
        reducer: {
          knowledgeTest: knowledgeTestReducer
        },
        preloadedState: {
          knowledgeTest: {
            questions: [],
            loading: false,
            error: 'Previous error',
            submissionResult: { passed: true },
            score: 80,
            attemptSnapshot: mockAttemptSnapshot,
            currentCourseID: 'old-course',
            currentTopicID: 'old-topic',
            questionsByCourseAndTopic: {
              [mockCourseID]: {
                [mockTopicID]: mockQuestions
              }
            }
          }
        }
      });

      // Dispatch load action
      store.dispatch(loadQuestionsForTopic({
        courseID: mockCourseID,
        topicID: mockTopicID
      }));

      // Check state after loading
      const state = store.getState().knowledgeTest;
      expect(state.questions).toEqual(mockQuestions);
      expect(state.currentCourseID).toBe(mockCourseID);
      expect(state.currentTopicID).toBe(mockTopicID);
      expect(state.error).toBeNull();
      expect(state.submissionResult).toBeNull();
      expect(state.score).toBe(0);
      expect(state.attemptSnapshot).toEqual([]);
    });

    it('should handle loadQuestionsForTopic when no cached questions exist', () => {
      // Setup initial state with no cached questions for the requested topic
      store = configureStore({
        reducer: {
          knowledgeTest: knowledgeTestReducer
        },
        preloadedState: {
          knowledgeTest: {
            questions: [],
            currentCourseID: 'old-course',
            currentTopicID: 'old-topic',
            questionsByCourseAndTopic: {
              'different-course': {
                'different-topic': mockQuestions
              }
            }
          }
        }
      });

      const initialState = store.getState().knowledgeTest;

      // Dispatch load action for non-existent cache
      store.dispatch(loadQuestionsForTopic({
        courseID: mockCourseID,
        topicID: mockTopicID
      }));

      // State should remain unchanged
      const state = store.getState().knowledgeTest;
      expect(state).toEqual(initialState);
    });

    it('should clear questions for a specific course', () => {
      // Setup initial state with multiple courses
      const otherCourseID = 'other-course';
      store = configureStore({
        reducer: {
          knowledgeTest: knowledgeTestReducer
        },
        preloadedState: {
          knowledgeTest: {
            questions: mockQuestions,
            currentCourseID: mockCourseID,
            currentTopicID: mockTopicID,
            submissionResult: { passed: true },
            score: 75,
            attemptSnapshot: mockAttemptSnapshot,
            questionsByCourseAndTopic: {
              [mockCourseID]: {
                [mockTopicID]: mockQuestions
              },
              [otherCourseID]: {
                'topic-1': mockQuestions
              }
            }
          }
        }
      });

      // Dispatch clear course action
      store.dispatch(clearCourseQuestions({
        courseID: mockCourseID
      }));

      // Check state after clearing
      const state = store.getState().knowledgeTest;
      expect(state.questionsByCourseAndTopic[mockCourseID]).toBeUndefined();
      expect(state.questionsByCourseAndTopic[otherCourseID]).toBeDefined();
      expect(state.questions).toEqual([]);
      expect(state.currentCourseID).toBeNull();
      expect(state.currentTopicID).toBeNull();
      expect(state.submissionResult).toBeNull();
      expect(state.score).toBe(0);
      expect(state.attemptSnapshot).toEqual([]);
    });

    it('should clear course questions for a non-active course without affecting active state', () => {
      // Setup initial state with multiple courses, but active course is different
      const otherCourseID = 'other-course';
      store = configureStore({
        reducer: {
          knowledgeTest: knowledgeTestReducer
        },
        preloadedState: {
          knowledgeTest: {
            questions: mockQuestions,
            currentCourseID: otherCourseID,
            currentTopicID: 'topic-1',
            submissionResult: { passed: true },
            score: 75,
            attemptSnapshot: mockAttemptSnapshot,
            questionsByCourseAndTopic: {
              [mockCourseID]: {
                [mockTopicID]: mockQuestions
              },
              [otherCourseID]: {
                'topic-1': mockQuestions
              }
            }
          }
        }
      });

      // Dispatch clear course action for a non-active course
      store.dispatch(clearCourseQuestions({
        courseID: mockCourseID
      }));

      // Check state after clearing
      const state = store.getState().knowledgeTest;
      expect(state.questionsByCourseAndTopic[mockCourseID]).toBeUndefined();
      expect(state.questionsByCourseAndTopic[otherCourseID]).toBeDefined();
      expect(state.questions).toEqual(mockQuestions); // Should remain unchanged
      expect(state.currentCourseID).toBe(otherCourseID); // Should remain unchanged
      expect(state.currentTopicID).toBe('topic-1'); // Should remain unchanged
      expect(state.submissionResult).toEqual({ passed: true }); // Should remain unchanged
    });

    it('should clear all cached data', () => {
      // Setup initial state with data
      store = configureStore({
        reducer: {
          knowledgeTest: knowledgeTestReducer
        },
        preloadedState: {
          knowledgeTest: {
            questions: mockQuestions,
            loading: false,
            error: 'Previous error',
            submissionResult: { passed: true },
            score: 80,
            attemptSnapshot: mockAttemptSnapshot,
            currentCourseID: mockCourseID,
            currentTopicID: mockTopicID,
            questionsByCourseAndTopic: {
              [mockCourseID]: {
                [mockTopicID]: mockQuestions
              }
            }
          }
        }
      });

      // Dispatch clear all action
      store.dispatch(clearAllCachedData());

      // Check state after clearing all
      const state = store.getState().knowledgeTest;
      expect(state.questionsByCourseAndTopic).toEqual({});
      expect(state.questions).toEqual([]);
      expect(state.currentCourseID).toBeNull();
      expect(state.currentTopicID).toBeNull();
      expect(state.submissionResult).toBeNull();
      expect(state.score).toBe(0);
      expect(state.attemptSnapshot).toEqual([]);
      expect(state.error).toBeNull();
    });

    it('should clear active test without affecting cached data', () => {
      // Setup initial state with data
      store = configureStore({
        reducer: {
          knowledgeTest: knowledgeTestReducer
        },
        preloadedState: {
          knowledgeTest: {
            questions: mockQuestions,
            loading: false,
            error: 'Previous error',
            submissionResult: { passed: true },
            score: 80,
            attemptSnapshot: mockAttemptSnapshot,
            currentCourseID: mockCourseID,
            currentTopicID: mockTopicID,
            questionsByCourseAndTopic: {
              [mockCourseID]: {
                [mockTopicID]: mockQuestions
              }
            }
          }
        }
      });

      // Dispatch clear active test action
      store.dispatch(clearActiveTest());

      // Check state after clearing active test
      const state = store.getState().knowledgeTest;
      expect(state.questionsByCourseAndTopic).toEqual({
        [mockCourseID]: {
          [mockTopicID]: mockQuestions
        }
      });
      expect(state.questions).toEqual(mockQuestions); // Should remain unchanged
      expect(state.currentCourseID).toBe(mockCourseID); // Should remain unchanged
      expect(state.currentTopicID).toBe(mockTopicID); // Should remain unchanged
      expect(state.submissionResult).toBeNull();
      expect(state.score).toBe(0);
      expect(state.attemptSnapshot).toEqual([]);
      expect(state.error).toBeNull();
    });

    it('should clear knowledge test questions', () => {
      // Setup initial state with questions
      store = configureStore({
        reducer: {
          knowledgeTest: knowledgeTestReducer
        },
        preloadedState: {
          knowledgeTest: {
            questions: mockQuestions,
            loading: true,
            error: 'Previous error',
            questionsByCourseAndTopic: {
              [mockCourseID]: {
                [mockTopicID]: mockQuestions
              }
            }
          }
        }
      });

      // Dispatch clear knowledge test questions action
      store.dispatch(clearKnowledgeTestQuestions());

      // Check state after clearing questions
      const state = store.getState().knowledgeTest;
      expect(state.questions).toEqual([]);
      expect(state.loading).toBe(false);
      expect(state.error).toBeNull();
      // Should not affect cached questions
      expect(state.questionsByCourseAndTopic).toEqual({
        [mockCourseID]: {
          [mockTopicID]: mockQuestions
        }
      });
    });
  });
});