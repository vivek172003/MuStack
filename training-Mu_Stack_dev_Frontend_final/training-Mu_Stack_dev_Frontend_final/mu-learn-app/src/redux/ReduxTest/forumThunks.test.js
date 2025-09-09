import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import { toast } from 'react-toastify';
import * as inputValidation from '../../inputvalidation';
import * as forumSlice from '../forumSlice';
import {
    processApiResponse,
    flattenReplies,
    standardizeForumData,
    shouldFetchData,
    fetchForums,
    fetchUserQueries,
    fetchUserReplies,
    fetchCourses,
    addQuery,
    deleteQuery,
    editQuery,
    addReply,
    editReply,
    deleteReply,
    likeReply
} from '../forumThunks';

// Mock dependencies
vi.mock('axios');
vi.mock('react-toastify');
vi.mock('../forumSlice', () => ({
    optimisticDeleteQuery: vi.fn(),
    optimisticEditQuery: vi.fn(),
    optimisticEditReply: vi.fn(),
    optimisticDeleteReply: vi.fn(),
}));
vi.mock('./courseSlice', () => ({
    fetchCourses: vi.fn(),
}));

// Setup environment variables
vi.stubEnv('VITE_API_FORUM_BASE_URL', 'http://api.example.com/forum');
vi.stubEnv('VITE_API_REPLIES', 'http://api.example.com/forum/replies');
vi.stubEnv('VITE_API_REPLY_LIKES', 'http://api.example.com/forum/replylikes');

// Declare mock functions *outside* beforeEach
let mockValidateForumText1;
let mockValidateForumTextDescription;

describe('Forum Thunks', () => {
    beforeEach(() => {
        vi.resetAllMocks();

        // Default sessionStorage mock
        const mockSessionStorage = {
            getItem: vi.fn().mockReturnValue(JSON.stringify({
                functions: [{ functionID: 41 }]
            })),
            setItem: vi.fn(),
            removeItem: vi.fn()
        };

        Object.defineProperty(window, 'sessionStorage', {
            value: mockSessionStorage,
            writable: true
        });

        // Assign mock functions *inside* beforeEach
        mockValidateForumText1 = vi.fn().mockReturnValue({ valid: true, normalizedText: 'Test Title' });
        mockValidateForumTextDescription = vi.fn().mockReturnValue({ valid: true, normalizedText: 'Test Description' });

        // Define the mock for inputValidation using the variables
        vi.mock('../../inputvalidation', () => {
          return {
            validateForumText1: mockValidateForumText1,
            validateForumTextDescription: mockValidateForumTextDescription,
            // ... other functions
          };
        });

        // You can also re-assign to the imported module if needed for assertions
        inputValidation.validateForumText1 = mockValidateForumText1;
        inputValidation.validateForumTextDescription = mockValidateForumTextDescription;

        toast.success = vi.fn();
        toast.error = vi.fn();
    });

    afterEach(() => {
        vi.resetAllMocks();
    });

  // Helper functions tests
  describe('Helper Functions', () => {
    describe('processApiResponse', () => {
      it('should process response with courseDetails structure', () => {
        const mockResponse = {
          courseDetails: [
            {
              courseID: 1,
              courseName: 'Course One',
              userDetails: [
                {
                  userID: 101,
                  userName: 'User One',
                  forumDetails: [
                    {
                      forumID: 1001,
                      forumTitle: 'Forum One',
                      forumText: 'Text One',
                      createdBy: 101,
                      replies: []
                    }
                  ]
                }
              ]
            }
          ],
          meta: { totalPages: 5 }
        };

        const result = processApiResponse(mockResponse);
        expect(result.forums).toHaveLength(1);
        expect(result.forums[0].title).toBe('Forum One');
        expect(result.forums[0].userName).toBe('User One');
        expect(result.forums[0].courseID).toBe(1);
        expect(result.meta).toEqual({ totalPages: 5 });
      });

      it('should process response with userDetails structure', () => {
        const mockResponse = {
          userDetails: [
            {
              userID: 101,
              userName: 'User One',
              courseDetails: [
                {
                  courseID: 1,
                  courseName: 'Course One',
                  forumDetails: [
                    {
                      forumID: 1001,
                      forumTitle: 'Forum One',
                      forumText: 'Text One',
                      createdBy: 101,
                      replies: []
                    }
                  ]
                }
              ]
            }
          ],
          meta: { totalPages: 5 }
        };

        const result = processApiResponse(mockResponse);
        expect(result.forums).toHaveLength(1);
        expect(result.forums[0].title).toBe('Forum One');
        expect(result.forums[0].userName).toBeDefined();
        expect(result.forums[0].courseID).toBe(1);
      });

      it('should handle array responses', () => {
        const mockResponse = [
          {
            forumID: 1001,
            forumTitle: 'Forum One',
            forumText: 'Text One',
            createdBy: 101,
            courseID: 1,
            courseName: 'Course One',
            replies: []
          }
        ];

        const result = processApiResponse(mockResponse);
        expect(result.forums).toHaveLength(1);
        expect(result.forums[0].title).toBe('Forum One');
      });

      it('should handle forums object in response', () => {
        const mockResponse = {
          forums: [
            {
              forumID: 1001,
              forumTitle: 'Forum One',
              forumText: 'Text One',
              createdBy: 101,
              courseID: 1,
              courseName: 'Course One',
              replies: []
            }
          ],
          meta: { totalPages: 5 }
        };

        const result = processApiResponse(mockResponse);
        expect(result.forums).toHaveLength(1);
        expect(result.forums[0].title).toBe('Forum One');
      });

      it('should handle empty or invalid response', () => {
        expect(processApiResponse(null)).toEqual({ forums: [], meta: {} });
        expect(processApiResponse(undefined)).toEqual({ forums: [], meta: {} });
        expect(processApiResponse({})).toEqual({ forums: [], meta: {} });
      });
    });

    describe('flattenReplies', () => {
      it('should flatten user-grouped replies', () => {
        const groupedReplies = [
          {
            userID: 101,
            userName: 'User One',
            repliesDetails: [
              {
                forumReplyID: 1,
                forumReplyText: 'Reply One',
                likesCounter: 5,
                createdDate: '2023-01-01'
              },
              {
                forumReplyID: 2,
                forumReplyText: 'Reply Two',
                likesCounter: 10,
                createdDate: '2023-01-02'
              }
            ]
          },
          {
            userID: 102,
            userName: 'User Two',
            repliesDetails: [
              {
                forumReplyID: 3,
                forumReplyText: 'Reply Three',
                likesCounter: 2,
                createdDate: '2023-01-03'
              }
            ]
          }
        ];

        const result = flattenReplies(groupedReplies);
        expect(result).toHaveLength(3);
        expect(result[0].replyID).toBe(1);
        expect(result[0].userName).toBe('User One');
        expect(result[0].content).toBe('Reply One');
        expect(result[2].replyID).toBe(3);
        expect(result[2].userName).toBe('User Two');
      });

      it('should handle empty or invalid input', () => {
        expect(flattenReplies([])).toEqual([]);
        expect(flattenReplies(null)).toEqual([]);
        expect(flattenReplies(undefined)).toEqual([]);
        expect(flattenReplies([{}])).toEqual([]);
      });
    });

    describe('standardizeForumData', () => {
      it('should standardize forum data format', () => {
        const forums = [
          {
            forumID: 1001,
            forumTitle: 'Forum One',
            forumText: 'Text One',
            createdBy: 101,
            courseID: 1,
            courseName: 'Course One',
            replies: [],
            createdDate: '2023-01-01'
          }
        ];

        const userMap = { 101: 'User One' };

        const result = standardizeForumData(forums, userMap);
        expect(result).toHaveLength(1);
        expect(result[0].id).toBe(1001);
        expect(result[0].title).toBe('Forum One');
        expect(result[0].description).toBe('Text One');
        expect(result[0].userName).toBe('User One');
        expect(result[0].user.employee_name).toBe('User One');
      });

      it('should handle empty or invalid input', () => {
        expect(standardizeForumData([])).toEqual([]);
        expect(standardizeForumData(null)).toEqual([]);
        expect(standardizeForumData(undefined)).toEqual([]);
      });
    });

    describe('shouldFetchData', () => {
      it('should return true when no cache exists', () => {
        const state = {
          forum: {
            cachedData: { all: {}, myQueries: {}, myReplies: {} },
            lastFetched: { all: Date.now(), myQueries: Date.now(), myReplies: Date.now() },
            pagination: { all: { itemsPerPage: 10 }, myQueries: {}, myReplies: {} },
            selectedCourse: null
          }
        };

        expect(shouldFetchData(state, 'all', 1)).toBe(true);
      });

      it('should return true when cache is explicitly invalidated', () => {
        const state = {
          forum: {
            cachedData: { 
              all: { '1_10': [{ id: 1 }] }, 
              myQueries: {}, 
              myReplies: {} 
            },
            lastFetched: { all: null, myQueries: Date.now(), myReplies: Date.now() },
            pagination: { all: { itemsPerPage: 10 }, myQueries: {}, myReplies: {} },
            selectedCourse: null
          }
        };

        expect(shouldFetchData(state, 'all', 1)).toBe(true);
      });

      it('should return true when course filter changes', () => {
        const state = {
          forum: {
            cachedData: { 
              all: { '1_10': [{ id: 1 }] }, 
              myQueries: {}, 
              myReplies: {} 
            },
            lastFetched: { all: Date.now(), myQueries: Date.now(), myReplies: Date.now() },
            pagination: { all: { itemsPerPage: 10 }, myQueries: {}, myReplies: {} },
            selectedCourse: 1
          }
        };

        expect(shouldFetchData(state, 'all', 1, 2)).toBe(true);
      });

      it('should return true when cache is stale', () => {
        const sixMinutesAgo = Date.now() - 6 * 60 * 1000;
        const state = {
          forum: {
            cachedData: { 
              all: { '1_10': [{ id: 1 }] }, 
              myQueries: {}, 
              myReplies: {} 
            },
            lastFetched: { all: sixMinutesAgo, myQueries: Date.now(), myReplies: Date.now() },
            pagination: { all: { itemsPerPage: 10 }, myQueries: {}, myReplies: {} },
            selectedCourse: null
          }
        };

        expect(shouldFetchData(state, 'all', 1)).toBe(true);
      });

      it('should return false when cache is fresh and no filter change', () => {
        const state = {
          forum: {
            cachedData: { 
              all: { '1_10': [{ id: 1 }] }, 
              myQueries: {}, 
              myReplies: {} 
            },
            lastFetched: { all: Date.now(), myQueries: Date.now(), myReplies: Date.now() },
            pagination: { all: { itemsPerPage: 10 }, myQueries: {}, myReplies: {} },
            selectedCourse: null
          }
        };

        expect(shouldFetchData(state, 'all', 1)).toBe(false);
      });
    });
  });

  // Main Thunk Tests
  describe('Async Thunks', () => {
    // Mock store and related functions
    const createMockStore = (customState = {}) => {
      const defaultState = {
        auth: {
          user: {
            sessionID: 'test-session-id',
            userID: 101,
            employeeName: 'Test User'
          }
        },
        forum: {
          cachedData: { all: {}, myQueries: {}, myReplies: {} },
          lastFetched: { all: null, myQueries: null, myReplies: null },
          pagination: { 
            all: { totalPages: 1, totalItems: 10, itemsPerPage: 10 }, 
            myQueries: { totalPages: 1, totalItems: 5, itemsPerPage: 10 }, 
            myReplies: { totalPages: 1, totalItems: 3, itemsPerPage: 10 } 
          },
          selectedCourse: null,
          courses: [{ courseId: 1, courseName: 'Test Course' }],
          queries: [{ id: 1, title: 'Test Query', description: 'Test Description', courseID: 1 }]
        },
        courses: {
          courses: [{ courseId: 1, courseName: 'Test Course' }],
          courseDetails: [],
          adminCourses: []
        }
      };

      return {
        getState: vi.fn(() => ({ ...defaultState, ...customState })),
        dispatch: vi.fn(action => action)
      };
    };

    describe('fetchForums', () => {
      it('should fetch forums when cache is invalid', async () => {
        // Setup
        const mockStore = createMockStore();
        const mockResponse = {
          data: {
            courseDetails: [
              {
                courseID: 1,
                courseName: 'Course One',
                userDetails: [
                  {
                    userID: 101,
                    userName: 'User One',
                    forumDetails: [{ forumID: 1, forumTitle: 'Forum 1' }]
                  }
                ]
              }
            ],
            meta: { totalPages: 5, totalItems: 50 }
          }
        };
        axios.get.mockResolvedValueOnce(mockResponse);

        // Execute
        const result = await fetchForums({ 
          currentPage: 1, 
          itemsPerPage: 10,
          selectedCourse: null 
        })(mockStore.dispatch, mockStore.getState);

        // Verify
        expect(axios.get).toHaveBeenCalledWith(
          'http://api.example.com/forum',
          {
            headers: {
              'Content-Type': 'application/json',
              Authorization: 'Bearer test-session-id'
            },
            params: { page: 1, limit: 10 }
          }
        );
        expect(result.payload.forums).toBeDefined();
        expect(result.payload.cacheKey).toBe('1_10');
      });

      it('should apply course filter when specified', async () => {
        // Setup
        const mockStore = createMockStore();
        const mockResponse = { data: { courseDetails: [] } };
        axios.get.mockResolvedValueOnce(mockResponse);

        // Execute
        await fetchForums({ 
          currentPage: 1, 
          itemsPerPage: 10,
          selectedCourse: 1 
        })(mockStore.dispatch, mockStore.getState);

        // Verify
        expect(axios.get).toHaveBeenCalledWith(
          'http://api.example.com/forum',
          expect.objectContaining({
            params: expect.objectContaining({ 
              page: 1, 
              limit: 10,
              courseId: 1
            })
          })
        );
      });

      it('should use cache when available and fresh', async () => {
        // Setup
        const oneMinuteAgo = Date.now() - 60 * 1000;
        const mockStore = createMockStore({
          forum: {
            cachedData: { 
              all: { '1_10': [{ id: 1, title: 'Cached Forum' }] }
            },
            lastFetched: { all: oneMinuteAgo },
            pagination: { all: { itemsPerPage: 10, totalPages: 3, totalItems: 25 } },
            selectedCourse: null
          }
        });

        // Execute
        const result = await fetchForums({ 
          currentPage: 1, 
          itemsPerPage: 10,
          selectedCourse: null 
        })(mockStore.dispatch, mockStore.getState);

        // Verify
        expect(axios.get).not.toHaveBeenCalled();
        expect(result.payload.forums).toEqual([{ id: 1, title: 'Cached Forum' }]);
      });

      it('should handle API errors', async () => {
        // Setup
        const mockStore = createMockStore();
        axios.get.mockRejectedValueOnce(new Error('Network error'));

        // Execute & Verify
        await expect(
          fetchForums({ 
            currentPage: 1, 
            itemsPerPage: 10,
            selectedCourse: null 
          })(mockStore.dispatch, mockStore.getState)
        ).rejects.toEqual('Network error');
      });
    });

    describe('fetchUserQueries', () => {
      it('should fetch user queries successfully', async () => {
        // Setup
        const mockStore = createMockStore();
        const mockResponse = { 
          data: { 
            userDetails: [
              {
                userID: 101,
                userName: 'Test User',
                courseDetails: [
                  {
                    courseID: 1,
                    courseName: 'Test Course',
                    forumDetails: [{ forumID: 1, forumTitle: 'My Query' }]
                  }
                ]
              }
            ]
          }
        };
        axios.get.mockResolvedValueOnce(mockResponse);

        // Execute
        const result = await fetchUserQueries({ 
          currentPage: 1, 
          itemsPerPage: 10 
        })(mockStore.dispatch, mockStore.getState);

        // Verify
        expect(axios.get).toHaveBeenCalledWith(
          'http://api.example.com/forum/queries',
          expect.objectContaining({
            params: { page: 1, limit: 10 }
          })
        );
        expect(result.payload.forums).toBeDefined();
      });

      it('should handle unauthorized access', async () => {
        // Setup
        window.sessionStorage.getItem.mockReturnValueOnce(JSON.stringify({
          functions: [{ functionID: 99 }] // Not authorized (no functionID 41)
        }));
        
        const mockStore = createMockStore();

        // Execute & Verify
        await expect(
          fetchUserQueries({ 
            currentPage: 1, 
            itemsPerPage: 10
          })(mockStore.dispatch, mockStore.getState)
        ).rejects.toEqual('You are not authorized to view this page.');
        
        expect(axios.get).not.toHaveBeenCalled();
      });
    });

    describe('fetchUserReplies', () => {
      it('should fetch user replies successfully', async () => {
        // Setup
        const mockStore = createMockStore();
        const mockResponse = { 
          data: { 
            forums: [
              { 
                forumID: 1, 
                forumTitle: 'Test Forum',
                replies: [
                  {
                    userID: 101,
                    userName: 'Test User',
                    repliesDetails: [
                      { forumReplyID: 1, forumReplyText: 'My Reply' }
                    ]
                  }
                ]
              }
            ]
          }
        };
        axios.get.mockResolvedValueOnce(mockResponse);

        // Execute
        const result = await fetchUserReplies({ 
          currentPage: 1, 
          itemsPerPage: 10 
        })(mockStore.dispatch, mockStore.getState);

        // Verify
        expect(axios.get).toHaveBeenCalledWith(
          'http://api.example.com/forum/replies',
          expect.objectContaining({
            params: { page: 1, limit: 10 }
          })
        );
        expect(result.payload.forums).toBeDefined();
      });

      it('should use cache when available and fresh', async () => {
        // Setup
        const oneMinuteAgo = Date.now() - 60 * 1000;
        const mockStore = createMockStore({
          forum: {
            cachedData: { 
              myReplies: { 
                '1': [{ id: 1, title: 'Cached Reply Forum' }] 
              }
            },
            lastFetched: { myReplies: oneMinuteAgo },
            pagination: { 
              myReplies: { totalPages: 1, totalItems: 3, itemsPerPage: 10 } 
            }
          }
        });

        // Execute
        const result = await fetchUserReplies({ 
          currentPage: 1, 
          itemsPerPage: 10 
        })(mockStore.dispatch, mockStore.getState);

        // Verify
        expect(axios.get).not.toHaveBeenCalled();
        expect(result.payload.forums).toEqual([{ id: 1, title: 'Cached Reply Forum' }]);
      });
    });

    describe('fetchCourses', () => {
      it('should fetch courses successfully', async () => {
        // Setup
        const mockStore = createMockStore();
        const mockResponse = { 
          data: { 
            success: true,
            courses: [
              { courseId: 1, courseName: 'Course One' },
              { courseId: 2, courseName: 'Course Two' }
            ]
          }
        };
        axios.get.mockResolvedValueOnce(mockResponse);

        // Execute
        const result = await fetchCourses()(mockStore.dispatch, mockStore.getState);

        // Verify
        expect(axios.get).toHaveBeenCalledWith(
          'http://api.example.com/forum/courses',
          expect.objectContaining({
            headers: expect.objectContaining({
              Authorization: 'Bearer test-session-id'
            })
          })
        );
        expect(result.payload).toHaveLength(2);
        expect(result.payload[0].courseName).toBe('Course One');
      });

      it('should handle API errors', async () => {
        // Setup
        const mockStore = createMockStore();
        axios.get.mockRejectedValueOnce(new Error('Network error'));

        // Execute
        await fetchCourses()(mockStore.dispatch, mockStore.getState);

        // Verify
        expect(toast.error).toHaveBeenCalledWith('Failed to load course list');
      });
    });

    describe('addQuery', () => {
      it('should add a query successfully', async () => {
        // Setup
        const mockStore = createMockStore();
        const mockResponse = { 
          status: 201,
          data: { forumId: 101 }
        };
        axios.post.mockResolvedValueOnce(mockResponse);

        // Execute
        const result = await addQuery({ 
          title: 'New Query', 
          description: 'Query Description',
          courseId: 1
        })(mockStore.dispatch, mockStore.getState);

        // Verify
        expect(axios.post).toHaveBeenCalledWith(
          'http://api.example.com/forum',
          expect.objectContaining({
            forumTitle: 'Test Title', // From mocked validator
            forumText: 'Test Description',
            courseId: 1
          }),
          expect.any(Object)
        );
        expect(result.payload.id).toBe(101);
        expect(toast.success).toHaveBeenCalledWith('Post created successfully!');
      });

      it('should handle validation errors', async () => {
        // Setup
        const mockStore = createMockStore();
        inputValidation.validateForumText1.mockReturnValueOnce({ 
          valid: false, 
          message: 'Title is too short' 
        });

        // Execute & Verify
        await expect(
          addQuery({ 
            title: 'A', 
            description: 'Query Description',
            courseId: 1
          })(mockStore.dispatch, mockStore.getState)
        ).rejects.toEqual('Title: Title is too short');
        
        expect(toast.error).toHaveBeenCalledWith('Title: Title is too short');
        expect(axios.post).not.toHaveBeenCalled();
      });

      it('should handle invalid course ID', async () => {
        // Setup
        const mockStore = createMockStore();

        // Execute & Verify
        await expect(
          addQuery({ 
            title: 'New Query', 
            description: 'Query Description',
            courseId: 'invalid'
          })(mockStore.dispatch, mockStore.getState)
        ).rejects.toEqual('Invalid course ID: must be a number');
        
        expect(toast.error).toHaveBeenCalledWith('Invalid course ID: must be a number');
        expect(axios.post).not.toHaveBeenCalled();
      });
    });

    describe('deleteQuery', () => {
      it('should delete a query successfully', async () => {
        // Setup
        const mockStore = createMockStore();
        const mockResponse = { status: 200 };
        axios.delete.mockResolvedValueOnce(mockResponse);

        // Execute
        const result = await deleteQuery(1)(mockStore.dispatch, mockStore.getState);

        // Verify
        expect(forumSlice.optimisticDeleteQuery).toHaveBeenCalledWith({ queryId: 1 });
        expect(axios.delete).toHaveBeenCalledWith(
          'http://api.example.com/forum',
          expect.objectContaining({
            data: { forumId: 1 }
          })
        );
        expect(result.payload.id).toBe(1);
        expect(toast.success).toHaveBeenCalledWith('Post deleted successfully!');
      });

      it('should handle API errors', async () => {
        // Setup
        const mockStore = createMockStore();
        axios.delete.mockRejectedValueOnce(new Error('Server error'));

        // Execute & Verify
        await expect(
          deleteQuery(1)(mockStore.dispatch, mockStore.getState)
        ).rejects.toEqual('Server error');
        
        expect(toast.error).toHaveBeenCalledWith('Failed to delete query: Server error');
      });
    });

    describe('editQuery', () => {
      it('should edit a query successfully', async () => {
        // Setup
        const mockStore = createMockStore();
        const mockResponse = { data: { success: true } };
        axios.put.mockResolvedValueOnce(mockResponse);

        // Execute
        const result = await editQuery({ 
          queryId: 1,
          updatedTitle: 'Updated Title',
          updatedDescription: 'Updated Description'
        })(mockStore.dispatch, mockStore.getState);

        // Verify
        expect(forumSlice.optimisticEditQuery).toHaveBeenCalledWith({
          queryId: 1,
          updatedTitle: 'Test Title', // From mocked validator
          updatedDescription: 'Test Description'
        });
        expect(axios.put).toHaveBeenCalledWith(
          'http://api.example.com/forum',
          expect.objectContaining({
            forumId: 1,
            forumTitle: 'Test Title',
            forumText: 'Test Description'
          }),
          expect.any(Object)
        );
        expect(result.payload.success).toBe(true);
        expect(toast.success).toHaveBeenCalledWith('Question updated successfully!');
      });

      it('should handle title validation errors', async () => {
        // Setup
        const mockStore = createMockStore();
        inputValidation.validateForumText1.mockReturnValueOnce({ 
          valid: false, 
          message: 'Title is too short' 
        });

        // Execute & Verify
        await expect(
          editQuery({ 
            queryId: 1,
            updatedTitle: 'A',
            updatedDescription: 'Valid Description'
          })(mockStore.dispatch, mockStore.getState)
        ).rejects.toEqual('Title: Title is too short');
        
        expect(toast.error).toHaveBeenCalledWith('Title: Title is too short');
        expect(axios.put).not.toHaveBeenCalled();
      });

      it('should handle description validation errors', async () => {
        // Setup
        const mockStore = createMockStore();
        inputValidation.validateForumTextDescription.mockReturnValueOnce({ 
          valid: false, 
          message: 'Description is too short' 
        });

        // Execute & Verify
        await expect(
          editQuery({ 
            queryId: 1,
            updatedTitle: 'Valid Title',
            updatedDescription: 'Short'
          })(mockStore.dispatch, mockStore.getState)
        ).rejects.toEqual('Description: Description is too short');
        
        expect(toast.error).toHaveBeenCalledWith('Description: Description is too short');
        expect(axios.put).not.toHaveBeenCalled();
      });
    });

    describe('addReply', () => {
      it('should add a reply successfully', async () => {
        // Setup
        const mockStore = createMockStore();
        const mockResponse = { 
          status: 201,
          data: { forumReplyId: 201 }
        };
        axios.post.mockResolvedValueOnce(mockResponse);

        // Execute
        const result = await addReply({ 
          queryId: 1,
          replyContent: 'New Reply Content'
        })(mockStore.dispatch, mockStore.getState);

        // Verify
        expect(axios.post).toHaveBeenCalledWith(
          'http://api.example.com/forum/replies',
          expect.objectContaining({
            forumId: 1,
            forumReplyText: 'Test Description', // From mocked validator
          }),
          expect.any(Object)
        );
        expect(result.payload.id).toBe(201);
        expect(toast.success).toHaveBeenCalledWith('Reply added successfully!');
      });

      it('should handle validation errors', async () => {
        // Setup
        const mockStore = createMockStore();
        inputValidation.validateForumTextDescription.mockReturnValueOnce({ 
          valid: false, 
          message: 'Reply is too short' 
        });

        // Execute & Verify
        await expect(
          addReply({ 
            queryId: 1,
            replyContent: 'A'
          })(mockStore.dispatch, mockStore.getState)
        ).rejects.toEqual('Reply: Reply is too short');
        
        expect(toast.error).toHaveBeenCalledWith('Reply: Reply is too short');
        expect(axios.post).not.toHaveBeenCalled();
      });

      it('should handle API errors', async () => {
        // Setup
        const mockStore = createMockStore();
        axios.post.mockRejectedValueOnce(new Error('Server error'));

        // Execute & Verify
        await expect(
          addReply({ 
            queryId: 1,
            replyContent: 'Valid Reply'
          })(mockStore.dispatch, mockStore.getState)
        ).rejects.toEqual('Server error');
        
        expect(toast.error).toHaveBeenCalledWith('Failed to add reply: Server error');
      });
    });

    describe('editReply', () => {
      it('should edit a reply successfully', async () => {
        // Setup
        const mockStore = createMockStore();
        const mockResponse = { data: { success: true } };
        axios.put.mockResolvedValueOnce(mockResponse);

        // Execute
        const result = await editReply({ 
          replyId: 201,
          updatedContent: 'Updated Reply Content'
        })(mockStore.dispatch, mockStore.getState);

        // Verify
        expect(forumSlice.optimisticEditReply).toHaveBeenCalledWith({
          replyId: 201,
          updatedContent: 'Test Description' // From mocked validator
        });
        expect(axios.put).toHaveBeenCalledWith(
          'http://api.example.com/forum/replies',
          expect.objectContaining({
            forumReplyId: 201,
            forumReplyText: 'Test Description'
          }),
          expect.any(Object)
        );
        expect(result.payload.success).toBe(true);
        expect(toast.success).toHaveBeenCalledWith('Reply updated successfully!');
      });

      it('should handle validation errors', async () => {
        // Setup
        const mockStore = createMockStore();
        inputValidation.validateForumTextDescription.mockReturnValueOnce({ 
          valid: false, 
          message: 'Reply is too short' 
        });

        // Execute & Verify
        await expect(
          editReply({ 
            replyId: 201,
            updatedContent: 'A'
          })(mockStore.dispatch, mockStore.getState)
        ).rejects.toEqual('Reply: Reply is too short');
        
        expect(toast.error).toHaveBeenCalledWith('Reply: Reply is too short');
        expect(axios.put).not.toHaveBeenCalled();
      });

      it('should handle API errors', async () => {
        // Setup
        const mockStore = createMockStore();
        axios.put.mockRejectedValueOnce(new Error('Server error'));

        // Execute & Verify
        await expect(
          editReply({ 
            replyId: 201,
            updatedContent: 'Valid Reply'
          })(mockStore.dispatch, mockStore.getState)
        ).rejects.toEqual('Server error');
        
        expect(toast.error).toHaveBeenCalledWith('Failed to update reply: Server error');
      });
    });

    describe('deleteReply', () => {
      it('should delete a reply successfully', async () => {
        // Setup
        const mockStore = createMockStore();
        const mockResponse = { status: 200 };
        axios.delete.mockResolvedValueOnce(mockResponse);

        // Execute
        const result = await deleteReply(201)(mockStore.dispatch, mockStore.getState);

        // Verify
        expect(forumSlice.optimisticDeleteReply).toHaveBeenCalledWith({ replyId: 201 });
        expect(axios.delete).toHaveBeenCalledWith(
          'http://api.example.com/forum/replies',
          expect.objectContaining({
            data: { forumReplyId: 201 }
          })
        );
        expect(result.payload.id).toBe(201);
        expect(toast.success).toHaveBeenCalledWith('Reply deleted successfully!');
      });

      it('should handle API errors', async () => {
        // Setup
        const mockStore = createMockStore();
        axios.delete.mockRejectedValueOnce(new Error('Server error'));

        // Execute & Verify
        await expect(
          deleteReply(201)(mockStore.dispatch, mockStore.getState)
        ).rejects.toEqual('Server error');
        
        expect(toast.error).toHaveBeenCalledWith('Failed to delete reply: Server error');
      });
    });

    describe('likeReply', () => {
      it('should like a reply successfully', async () => {
        // Setup
        const mockStore = createMockStore();
        const mockResponse = { 
          status: 200,
          data: { success: true, likes: 10 }
        };
        axios.post.mockResolvedValueOnce(mockResponse);

        // Execute
        const result = await likeReply({ 
          replyId: 201,
          forumId: 1
        })(mockStore.dispatch, mockStore.getState);

        // Verify
        expect(axios.post).toHaveBeenCalledWith(
          'http://api.example.com/forum/replylikes',
          expect.objectContaining({
            forumReplyId: 201,
            forumId: 1
          }),
          expect.any(Object)
        );
        expect(result.payload.likes).toBe(10);
      });

      it('should handle API errors', async () => {
        // Setup
        const mockStore = createMockStore();
        axios.post.mockRejectedValueOnce(new Error('Server error'));

        // Execute & Verify
        await expect(
          likeReply({ 
            replyId: 201,
            forumId: 1
          })(mockStore.dispatch, mockStore.getState)
        ).rejects.toEqual('Server error');
        
        expect(toast.error).toHaveBeenCalledWith('Failed to like reply: Server error');
      });
    });
  });
});