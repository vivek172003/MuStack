import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import forumReducer, {
  setActiveTab,
  setSelectedCourse,
  setCurrentPage,
  setItemsPerPage,
  triggerRefresh,
  updateReplyLikeStatus,
  initPaginationFromStorage,
  optimisticAddQuery,
  optimisticDeleteQuery,
  optimisticEditQuery,
  optimisticAddReply,
  optimisticEditReply,
  optimisticDeleteReply,
  applyCachedData,
  setCourseMetadata,
  clearForumData
} from '../forumSlice';

import {
  fetchForums,
  fetchUserQueries,
  fetchUserReplies,
  fetchCourses,
  addQuery,
  deleteQuery,
  addReply,
  likeReply
} from '../forumThunks';

// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: vi.fn(key => store[key] || null),
    setItem: vi.fn((key, value) => {
      store[key] = value.toString();
    }),
    clear: () => {
      store = {};
    }
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

// Initial state for tests
const initialState = {
  queries: [],
  courses: [],
  selectedCourse: null,
  loading: {
    forums: false,
    courses: false,
    actions: false,
    likes: {}
  },
  error: null,
  activeTab: 'all',
  pagination: {
    all: { currentPage: 1, totalPages: 1, itemsPerPage: 5, totalItems: 0 },
    myQueries: { currentPage: 1, totalPages: 1, itemsPerPage: 5, totalItems: 0 },
    myReplies: { currentPage: 1, totalPages: 1, itemsPerPage: 5, totalItems: 0 }
  },
  cachedData: {
    all: {},
    myQueries: {},
    myReplies: {}
  },
  lastFetched: {
    all: null,
    myQueries: null,
    myReplies: null
  },
  lastFetchedByCourse: {},
  refreshTrigger: 0
};

// Test data generators
const generateMockQuery = (id, courseID = 1) => ({
  id,
  title: `Test Query ${id}`,
  description: `Description for test query ${id}`,
  courseID,
  replies: [],
  createdDate: '2023-01-01T12:00:00Z'
});

const generateMockReply = (id, queryId) => ({
  id,
  replyID: id,
  queryID: queryId,
  content: `Test reply ${id} content`,
  counter: 0,
  isLikedByUser: false,
  createdDate: '2023-01-01T12:00:00Z'
});

describe('Forum Slice Reducer', () => {
  let state;

  beforeEach(() => {
    state = forumReducer(undefined, { type: '@@INIT' });
    vi.clearAllMocks();
    console.log = vi.fn(); // Mock console.log to clean output
  });

  afterEach(() => {
    localStorageMock.clear();
  });

  // Test initial state
  test('should return the initial state', () => {
    expect(state).toEqual(initialState);
  });

  // Test basic actions
  describe('Basic Action Reducers', () => {
    test('should handle setActiveTab', () => {
      const nextState = forumReducer(state, setActiveTab('myQueries'));
      expect(nextState.activeTab).toBe('myQueries');
      expect(nextState.error).toBeNull();
    });

    test('should handle setSelectedCourse with no cached data', () => {
      const nextState = forumReducer(state, setSelectedCourse('123'));
      expect(nextState.selectedCourse).toBe('123');
      expect(nextState.pagination.all.currentPage).toBe(1);
    });

    // test('should handle setSelectedCourse with cached data', () => {
    //   // Setup cached data
    //   const cachedQueries = [generateMockQuery(1), generateMockQuery(2)];
    //   state.cachedData.all['123_1_5'] = cachedQueries;
    //   state.cachedData.all['123_meta'] = { totalPages: 3, totalItems: 15 };

    //   const nextState = forumReducer(state, setSelectedCourse('123'));
    //   expect(nextState.selectedCourse).toBe('123');
    //   expect(nextState.queries).toEqual(cachedQueries);
    //   expect(nextState.pagination.all.totalPages).toBe(3);
    //   expect(nextState.pagination.all.totalItems).toBe(15);
    // });

    test('should handle setSelectedCourse with cached data', () => {
        // Clone state to make it mutable
        const testState = {
          ...state,
          cachedData: {
            ...state.cachedData,
            all: {
              ...state.cachedData.all,
              ['123_1_5']: [generateMockQuery(1), generateMockQuery(2)],
              ['123_meta']: { totalPages: 3, totalItems: 15 }
            }
          }
        };
      
        const nextState = forumReducer(testState, setSelectedCourse('123'));
        expect(nextState.selectedCourse).toBe('123');
        expect(nextState.queries).toEqual([generateMockQuery(1), generateMockQuery(2)]);
        expect(nextState.pagination.all.totalPages).toBe(3);
        expect(nextState.pagination.all.totalItems).toBe(15);
      });
      

    test('should handle setCurrentPage', () => {
      const nextState = forumReducer(state, setCurrentPage({ tab: 'all', page: 3 }));
      expect(nextState.pagination.all.currentPage).toBe(3);
      expect(localStorageMock.setItem).toHaveBeenCalled();
    });

    test('should handle setItemsPerPage', () => {
      const nextState = forumReducer(state, setItemsPerPage({ tab: 'all', itemsPerPage: 10 }));
      expect(nextState.pagination.all.itemsPerPage).toBe(10);
      expect(nextState.pagination.all.currentPage).toBe(1);
      expect(nextState.lastFetched.all).toBeNull();
      expect(nextState.cachedData.all).toEqual({});
      expect(localStorageMock.setItem).toHaveBeenCalled();
    });

    test('should handle initPaginationFromStorage', () => {
      // Setup localStorage mock return
      localStorageMock.getItem.mockReturnValueOnce(JSON.stringify({
        all: { currentPage: 2, itemsPerPage: 10 },
        myQueries: { currentPage: 3, itemsPerPage: 15 }
      }));

      const nextState = forumReducer(state, initPaginationFromStorage());
      expect(nextState.pagination.all.currentPage).toBe(2);
      expect(nextState.pagination.all.itemsPerPage).toBe(10);
      expect(nextState.pagination.myQueries.currentPage).toBe(3);
      expect(nextState.pagination.myQueries.itemsPerPage).toBe(15);
    });

    test('should handle initPaginationFromStorage with invalid data', () => {
      // Setup localStorage to return invalid JSON
      localStorageMock.getItem.mockReturnValueOnce('invalid json');

      const nextState = forumReducer(state, initPaginationFromStorage());
      // Should not modify state on error
      expect(nextState.pagination).toEqual(state.pagination);
    });

    test('should handle triggerRefresh', () => {
      const beforeTimestamp = Date.now();
      const nextState = forumReducer(state, triggerRefresh());
      
      expect(nextState.refreshTrigger).toBeGreaterThanOrEqual(beforeTimestamp);
      expect(nextState.lastFetched.all).toBeNull();
      expect(nextState.lastFetched.myQueries).toBeNull();
      expect(nextState.lastFetched.myReplies).toBeNull();
      expect(nextState.lastFetchedByCourse).toEqual({});
    });

    test('should handle applyCachedData', () => {
      const cachedData = [generateMockQuery(1), generateMockQuery(2)];
      const nextState = forumReducer(state, applyCachedData({
        tab: 'all',
        data: cachedData,
        totalPages: 2,
        totalItems: 10
      }));

      expect(nextState.queries).toEqual(cachedData);
      expect(nextState.pagination.all.totalPages).toBe(2);
      expect(nextState.pagination.all.totalItems).toBe(10);
    });

    test('should handle setCourseMetadata', () => {
      const nextState = forumReducer(state, setCourseMetadata({
        courseId: '123',
        totalItems: 25,
        totalPages: 5
      }));

      expect(nextState.cachedData.all['123_meta']).toBeDefined();
      expect(nextState.cachedData.all['123_meta'].totalItems).toBe(25);
      expect(nextState.cachedData.all['123_meta'].totalPages).toBe(5);
    });

    test('should handle clearForumData', () => {
      // Setup state with some data
      const testState = JSON.parse(JSON.stringify(state));
      testState.queries = [generateMockQuery(1)];
      testState.courses = [{ id: 1, name: 'Test Course' }];
      testState.error = 'Some error';

      const nextState = forumReducer(testState, clearForumData());
      
      // Should reset everything except courses
      expect(nextState.queries).toEqual([]);
      expect(nextState.error).toBeNull();
      expect(nextState.courses).toEqual([{ id: 1, name: 'Test Course' }]);
    });
  });

  // Test optimistic update actions
  describe('Optimistic Update Reducers', () => {
    test('should handle updateReplyLikeStatus', () => {
      // Setup state with a query and reply
      const testState = JSON.parse(JSON.stringify(state));
      testState.queries = [
        {
          id: 1,
          replies: [
            { id: 101, replyID: 101, counter: 5, isLikedByUser: false }
          ]
        }
      ];

      const nextState = forumReducer(testState, updateReplyLikeStatus({
        replyId: 101,
        isLiked: true,
        newLikeCount: 6
      }));

      expect(nextState.loading.likes[101]).toBe(true);
      expect(nextState.queries[0].replies[0].isLikedByUser).toBe(true);
      expect(nextState.queries[0].replies[0].counter).toBe(6);
    });

    test('should handle optimisticAddQuery', () => {
      const newQuery = generateMockQuery(1);
      
      const nextState = forumReducer(state, optimisticAddQuery({
        newQuery
      }));

      expect(nextState.queries).toContain(newQuery);
      expect(nextState.pagination[state.activeTab].totalItems).toBe(1);
    });

    test('should handle optimisticDeleteQuery', () => {
      // Setup state with queries
      const testState = JSON.parse(JSON.stringify(state));
      testState.queries = [generateMockQuery(1), generateMockQuery(2)];
      testState.pagination.all.totalItems = 2;

      const nextState = forumReducer(testState, optimisticDeleteQuery({
        queryId: 1
      }));

      expect(nextState.queries.length).toBe(1);
      expect(nextState.queries[0].id).toBe(2);
      expect(nextState.pagination.all.totalItems).toBe(1);
    });

    test('should handle optimisticEditQuery', () => {
      // Setup state with a query
      const testState = JSON.parse(JSON.stringify(state));
      testState.queries = [generateMockQuery(1)];

      const nextState = forumReducer(testState, optimisticEditQuery({
        queryId: 1,
        updatedTitle: 'Updated Title',
        updatedDescription: 'Updated Description'
      }));

      expect(nextState.queries[0].title).toBe('Updated Title');
      expect(nextState.queries[0].description).toBe('Updated Description');
    });

    test('should handle optimisticAddReply', () => {
      // Setup state with a query
      const testState = JSON.parse(JSON.stringify(state));
      testState.queries = [generateMockQuery(1)];
      const newReply = generateMockReply(101, 1);

      const nextState = forumReducer(testState, optimisticAddReply({
        queryId: 1,
        newReply
      }));

      expect(nextState.queries[0].replies).toContain(newReply);
    });

    test('should handle optimisticEditReply', () => {
      // Setup state with a query and reply
      const testState = JSON.parse(JSON.stringify(state));
      testState.queries = [
        {
          id: 1,
          replies: [
            { id: 101, replyID: 101, content: 'Original content' }
          ]
        }
      ];

      const nextState = forumReducer(testState, optimisticEditReply({
        queryId: 1,
        replyId: 101,
        updatedContent: 'Updated content'
      }));

      expect(nextState.queries[0].replies[0].content).toBe('Updated content');
    });

    test('should handle optimisticDeleteReply', () => {
      // Setup state with a query and replies
      const testState = JSON.parse(JSON.stringify(state));
      testState.queries = [
        {
          id: 1,
          replies: [
            { id: 101, replyID: 101 },
            { id: 102, replyID: 102 }
          ]
        }
      ];

      const nextState = forumReducer(testState, optimisticDeleteReply({
        queryId: 1,
        replyId: 101
      }));

      expect(nextState.queries[0].replies.length).toBe(1);
      expect(nextState.queries[0].replies[0].id).toBe(102);
    });
  });

  // Test async thunk action handlers
  describe('Async Thunk Handlers', () => {
    test('should handle fetchForums.pending', () => {
      const action = { type: fetchForums.pending.type };
      const nextState = forumReducer(state, action);

      expect(nextState.loading.forums).toBe(true);
      expect(nextState.error).toBeNull();
    });

    test('should handle fetchForums.fulfilled', () => {
      const forums = [generateMockQuery(1), generateMockQuery(2)];
      const meta = { totalPages: 3, totalItems: 15 };
      
      const action = {
        type: fetchForums.fulfilled.type,
        payload: { forums, meta },
        meta: {
          arg: {
            currentPage: 1,
            itemsPerPage: 5,
            selectedCourse: '123'
          }
        }
      };

      const nextState = forumReducer(state, action);

      expect(nextState.loading.forums).toBe(false);
      expect(nextState.queries).toEqual(forums);
      expect(nextState.pagination.all.totalPages).toBe(3);
      expect(nextState.pagination.all.totalItems).toBe(15);
      expect(nextState.lastFetched.all).toBeDefined();
      expect(nextState.cachedData.all['1_5']).toEqual(forums);
      expect(nextState.cachedData.all['123_meta']).toBeDefined();
    });

    test('should handle fetchForums.rejected', () => {
      const action = {
        type: fetchForums.rejected.type,
        payload: 'Test error message'
      };

      const nextState = forumReducer(state, action);

      expect(nextState.loading.forums).toBe(false);
      expect(nextState.error).toBe('Test error message');
    });

    test('should handle fetchUserQueries.fulfilled', () => {
      const forums = [generateMockQuery(1), generateMockQuery(2)];
      const meta = { totalPages: 2, totalItems: 10 };
      
      const action = {
        type: fetchUserQueries.fulfilled.type,
        payload: { forums, meta },
        meta: {
          arg: {
            currentPage: 1,
            itemsPerPage: 5
          }
        }
      };

      const nextState = forumReducer(state, action);

      expect(nextState.loading.forums).toBe(false);
      expect(nextState.queries).toEqual(forums);
      expect(nextState.pagination.myQueries.totalPages).toBe(2);
      expect(nextState.pagination.myQueries.totalItems).toBe(10);
      expect(nextState.lastFetched.myQueries).toBeDefined();
      expect(nextState.cachedData.myQueries['1_5']).toEqual(forums);
    });

    test('should handle fetchUserReplies.fulfilled', () => {
      const forums = [generateMockQuery(1), generateMockQuery(2)];
      const meta = { totalPages: 2, totalItems: 10 };
      
      const action = {
        type: fetchUserReplies.fulfilled.type,
        payload: { forums, meta },
        meta: {
          arg: {
            currentPage: 1,
            itemsPerPage: 5
          }
        }
      };

      const nextState = forumReducer(state, action);

      expect(nextState.loading.forums).toBe(false);
      expect(nextState.queries).toEqual(forums);
      expect(nextState.pagination.myReplies.totalPages).toBe(2);
      expect(nextState.pagination.myReplies.totalItems).toBe(10);
      expect(nextState.lastFetched.myReplies).toBeDefined();
      expect(nextState.cachedData.myReplies['1_5']).toEqual(forums);
    });

    test('should handle fetchCourses.fulfilled', () => {
      const courses = [
        { id: 1, name: 'Course 1' },
        { id: 2, name: 'Course 2' }
      ];
      
      const action = {
        type: fetchCourses.fulfilled.type,
        payload: courses
      };

      const nextState = forumReducer(state, action);

      expect(nextState.loading.courses).toBe(false);
      expect(nextState.courses).toEqual(courses);
    });

    test('should handle addQuery.fulfilled', () => {
      const newQuery = generateMockQuery(1);
      
      const action = {
        type: addQuery.fulfilled.type,
        payload: newQuery
      };

      const nextState = forumReducer(state, action);

      expect(nextState.loading.actions).toBe(false);
      expect(nextState.queries[0]).toEqual(newQuery);
      expect(nextState.pagination[state.activeTab].totalItems).toBe(1);
    });

    test('should handle addReply.fulfilled', () => {
      // Setup state with a query
      const testState = JSON.parse(JSON.stringify(state));
      testState.queries = [generateMockQuery(1)];
      const newReply = generateMockReply(101, 1);
      
      const action = {
        type: addReply.fulfilled.type,
        payload: {
          queryId: 1,
          newReply,
          forumReplyId: 101
        }
      };

      const nextState = forumReducer(testState, action);

      expect(nextState.queries[0].replies[0]).toEqual(expect.objectContaining({
        ...newReply,
        id: 101
      }));
    });

    test('should handle likeReply.fulfilled', () => {
      // Setup state with a query and reply
      const testState = JSON.parse(JSON.stringify(state));
      testState.queries = [
        {
          id: 1,
          replies: [
            { id: 101, replyID: 101, counter: 5, isLikedByUser: false }
          ]
        }
      ];
      
      const action = {
        type: likeReply.fulfilled.type,
        payload: {
          replyId: 101,
          isLiked: true,
          newLikeCount: 6
        }
      };

      const nextState = forumReducer(testState, action);

      expect(nextState.queries[0].replies[0].isLikedByUser).toBe(true);
      expect(nextState.queries[0].replies[0].counter).toBe(6);
      expect(nextState.loading.likes[101]).toBe(false);
    });

    test('should handle likeReply.rejected', () => {
      // Setup state with a query, reply and loading state
      const testState = JSON.parse(JSON.stringify(state));
      testState.queries = [
        {
          id: 1,
          replies: [
            { id: 101, replyID: 101, counter: 6, isLikedByUser: true }
          ]
        }
      ];
      testState.loading.likes = { 101: true };
      
      const action = {
        type: likeReply.rejected.type,
        meta: {
          arg: {
            replyId: 101,
            isLiked: true,
            newLikeCount: 6
          }
        }
      };

      const nextState = forumReducer(testState, action);

      // Should revert like status and count
      expect(nextState.queries[0].replies[0].isLikedByUser).toBe(false);
      expect(nextState.queries[0].replies[0].counter).toBe(5);
      expect(nextState.loading.likes[101]).toBe(false);
    });
  });

  // Edge cases and complex scenarios
  describe('Edge Cases and Complex Scenarios', () => {
    test('should handle multiple cached data sources when changing courses', () => {
      // Setup multiple cached data sources
      const testState = JSON.parse(JSON.stringify(state));
      testState.cachedData.all['123_1_5'] = [generateMockQuery(1, 123)];
      testState.cachedData.all['456_1_5'] = [generateMockQuery(2, 456)];
      testState.cachedData.all['123_meta'] = { totalPages: 2, totalItems: 10 };
      testState.cachedData.all['456_meta'] = { totalPages: 3, totalItems: 15 };

      // Change course from null to 123
      let nextState = forumReducer(testState, setSelectedCourse('123'));
      expect(nextState.queries).toEqual([generateMockQuery(1, 123)]);
      expect(nextState.pagination.all.totalItems).toBe(10);

      // Change course from 123 to 456
      nextState = forumReducer(nextState, setSelectedCourse('456'));
      expect(nextState.queries).toEqual([generateMockQuery(2, 456)]);
      expect(nextState.pagination.all.totalItems).toBe(15);
    });

    test('should handle cache invalidation when changing items per page', () => {
      // Setup cached data
      const testState = JSON.parse(JSON.stringify(state));
      testState.cachedData.all['all_1_5'] = [generateMockQuery(1), generateMockQuery(2)];
      testState.lastFetched.all = Date.now();

      const nextState = forumReducer(testState, setItemsPerPage({ tab: 'all', itemsPerPage: 10 }));
      
      expect(nextState.cachedData.all).toEqual({});
      expect(nextState.lastFetched.all).toBeNull();
    });

    test('should handle updating replies in all cache locations', () => {
      // Setup state with same query in multiple cache locations
      const query1 = {
        id: 1,
        replies: [
          { id: 101, replyID: 101, content: 'Original content' }
        ]
      };
      const testState = JSON.parse(JSON.stringify(state));
      testState.queries = [query1];
      testState.cachedData.all['all_1_5'] = [query1];
      testState.cachedData.myQueries['1_5'] = [query1];
      
      const nextState = forumReducer(testState, optimisticEditReply({
        queryId: 1,
        replyId: 101,
        updatedContent: 'Updated content'
      }));

      // Check content updated in all locations
      expect(nextState.queries[0].replies[0].content).toBe('Updated content');
      expect(nextState.cachedData.all['all_1_5'][0].replies[0].content).toBe('Updated content');
      expect(nextState.cachedData.myQueries['1_5'][0].replies[0].content).toBe('Updated content');
    });

    // test('should handle adding a reply to a query with no replies array', () => {
    //   // Setup query with no replies array
    //   state.queries = [{ id: 1, title: 'Test Query' }];
    //   const newReply = generateMockReply(101, 1);

    //   const nextState = forumReducer(state, optimisticAddReply({
    //     queryId: 1,
    //     newReply
    //   }));

    //   // Should create the replies array and add the reply
    //   expect(Array.isArray(nextState.queries[0].replies)).toBe(true);
    //   expect(nextState.queries[0].replies).toContain(newReply);
    // });

    // test('should safely handle operations on undefined or null values', () => {
    //   // Setup state with a null item in queries
    //   state.queries = [null, generateMockQuery(1)];
      
    //   // This should not throw an error
    //   const nextState = forumReducer(state, optimisticEditQuery({
    //     queryId: 1,
    //     updatedTitle: 'Updated Title',
    //     updatedDescription: 'Updated Description'
    //   }));

    //   expect(nextState.queries[1].title).toBe('Updated Title');
    // });

    test('should handle adding a reply to a query with no replies array', () => {
        // Setup query with no replies array
        const initialState = {
        queries: [{ id: 1, title: 'Test Query' }],
         cachedData: { all: {}, myReplies: {} } // Assuming cachedData is part of your state
        };
        const newReply = generateMockReply(101, 1);
        
        const nextState = forumReducer(initialState, optimisticAddReply({
        queryId: 1,
        newReply
        }));
        
        // Should create the replies array and add the reply
        expect(Array.isArray(nextState.queries[0].replies)).toBe(true);
        expect(nextState.queries[0].replies).toContain(newReply);
        });
        
        test('should safely handle operations on undefined or null values', () => {
         // Setup state with a null item in queries
        const initialState = {
        queries: [null, generateMockQuery(1)],
        cachedData: { all: {}, myReplies: {} } // Assuming cachedData is part of your state
        };
        
        // This should not throw an error
        const nextState = forumReducer(initialState, optimisticEditQuery({
        queryId: 1,
        updatedTitle: 'Updated Title',
        updatedDescription: 'Updated Description'}));
        expect(nextState.queries[1].title).toBe('Updated Title');
});

    // test('should update like status across all locations', () => {
    //   // Setup state with same query in multiple cache locations
    //   const query1 = {
    //     id: 1,
    //     replies: [
    //       { id: 101, replyID: 101, counter: 5, isLikedByUser: false }
    //     ]
    //   };
      
    //   state.queries = [query1];
    //   state.cachedData.all['all_1_5'] = [query1];
    //   state.cachedData.myReplies['1_5'] = [query1];
      
    //   const nextState = forumReducer(state, updateReplyLikeStatus({
    //     replyId: 101,
    //     isLiked: true,
    //     newLikeCount: 6
    //   }));

    //   // Check updated in all locations
    //   expect(nextState.queries[0].replies[0].isLikedByUser).toBe(true);
    //   expect(nextState.queries[0].replies[0].counter).toBe(6);
    //   expect(nextState.cachedData.all['all_1_5'][0].replies[0].isLikedByUser).toBe(true);
    //   expect(nextState.cachedData.all['all_1_5'][0].replies[0].counter).toBe(6);
    //   expect(nextState.cachedData.myReplies['1_5'][0].replies[0].isLikedByUser).toBe(true);
    //   expect(nextState.cachedData.myReplies['1_5'][0].replies[0].counter).toBe(6);
    // });

    test('should update like status across all locations', () => {
        // Setup query
        const query1 = {
          id: 1,
          replies: [
            { id: 101, replyID: 101, counter: 5, isLikedByUser: false }
          ]
        };
      
        // Clone state to avoid mutation errors
        const testState = {
          ...state,
          queries: [query1],
          cachedData: {
            ...state.cachedData,
            all: {
              ...state.cachedData.all,
              ['all_1_5']: [query1]
            },
            myReplies: {
              ...state.cachedData.myReplies,
              ['1_5']: [query1]
            }
          }
        };
      
        const nextState = forumReducer(testState, updateReplyLikeStatus({
          replyId: 101,
          isLiked: true,
          newLikeCount: 6
        }));
      
        // Check updated in all locations
        expect(nextState.queries[0].replies[0].isLikedByUser).toBe(true);
        expect(nextState.queries[0].replies[0].counter).toBe(6);
        expect(nextState.cachedData.all['all_1_5'][0].replies[0].isLikedByUser).toBe(true);
        expect(nextState.cachedData.all['all_1_5'][0].replies[0].counter).toBe(6);
        expect(nextState.cachedData.myReplies['1_5'][0].replies[0].isLikedByUser).toBe(true);
        expect(nextState.cachedData.myReplies['1_5'][0].replies[0].counter).toBe(6);
      });

test('should handle addQuery.pending', () => {
  const action = { type: addQuery.pending.type };
  const nextState = forumReducer(state, action);

  expect(nextState.loading.actions).toBe(true);
  expect(nextState.error).toBeNull();
});

test('should handle deleteQuery.pending', () => {
  const action = { type: deleteQuery.pending.type };
  const nextState = forumReducer(state, action);

  expect(nextState.loading.actions).toBe(true);
  expect(nextState.error).toBeNull();
});


test('should handle addReply.pending', () => {
  const action = { type: addReply.pending.type };
  const nextState = forumReducer(state, action);

  expect(nextState.loading.actions).toBe(true);
  expect(nextState.error).toBeNull();
});




test('should handle likeReply.pending', () => {
  const action = { 
    type: likeReply.pending.type,
    meta: { arg: { replyId: 101 } }
  };
  const nextState = forumReducer(state, action);

  expect(nextState.loading.likes[101]).toBe(true);
});




test('should handle addReply.rejected', () => {
  const action = {
    type: addReply.rejected.type,
    payload: 'Failed to add reply'
  };

  const nextState = forumReducer(state, action);

  expect(nextState.loading.actions).toBe(false);
  expect(nextState.error).toBe('Failed to add reply');
});


// 8. Test fetchCourses pending and rejected states
test('should handle fetchCourses.pending', () => {
  const action = { type: fetchCourses.pending.type };
  const nextState = forumReducer(state, action);

  expect(nextState.loading.courses).toBe(true);
  expect(nextState.error).toBeNull();
});


// 9. Test fetchUserQueries and fetchUserReplies pending and rejected states
test('should handle fetchUserQueries.pending', () => {
  const action = { type: fetchUserQueries.pending.type };
  const nextState = forumReducer(state, action);

  expect(nextState.loading.forums).toBe(true);
  expect(nextState.error).toBeNull();
});

test('should handle fetchUserQueries.rejected', () => {
  const action = {
    type: fetchUserQueries.rejected.type,
    payload: 'Failed to fetch user queries'
  };

  const nextState = forumReducer(state, action);

  expect(nextState.loading.forums).toBe(false);
  expect(nextState.error).toBe('Failed to fetch user queries');
});

test('should handle fetchUserReplies.pending', () => {
  const action = { type: fetchUserReplies.pending.type };
  const nextState = forumReducer(state, action);

  expect(nextState.loading.forums).toBe(true);
  expect(nextState.error).toBeNull();
});

test('should handle fetchUserReplies.rejected', () => {
  const action = {
    type: fetchUserReplies.rejected.type,
    payload: 'Failed to fetch user replies'
  };

  const nextState = forumReducer(state, action);

  expect(nextState.loading.forums).toBe(false);
  expect(nextState.error).toBe('Failed to fetch user replies');
});

// 10. Test edge cases for query/reply operations
test('should handle optimisticDeleteQuery for non-existent query', () => {
  // Setup state with queries
  const testState = JSON.parse(JSON.stringify(initialState));
  testState.queries = [generateMockQuery(0), generateMockQuery(0)];
  testState.pagination.all.totalItems = 2;

  const nextState = forumReducer(testState, optimisticDeleteQuery({
    queryId: 999 // Non-existent query
  }));

  // State should remain unchanged
  expect(nextState.queries.length).toBe(2);
  expect(nextState.pagination.all.totalItems).toBe(1);
});

test('should handle optimisticEditQuery for non-existent query', () => {
  // Setup state with a query
  const testState = JSON.parse(JSON.stringify(initialState));
  testState.queries = [generateMockQuery(1)];

  const nextState = forumReducer(testState, optimisticEditQuery({
    queryId: 999, // Non-existent query
    updatedTitle: 'Updated Title',
    updatedDescription: 'Updated Description'
  }));

  // State should remain unchanged
  expect(nextState.queries[0].title).toBe('Test Query 1');
});

test('should handle optimisticDeleteReply for non-existent reply', () => {
  // Setup state with a query and replies
  const testState = JSON.parse(JSON.stringify(initialState));
  testState.queries = [
    {
      id: 1,
      replies: [
        { id: 101, replyID: 101 }
      ]
    }
  ];

  const nextState = forumReducer(testState, optimisticDeleteReply({
    queryId: 1,
    replyId: 999 // Non-existent reply
  }));

  // State should remain unchanged
  expect(nextState.queries[0].replies.length).toBe(1);
});


// 12. Test setSelectedCourse with non-existent cached data
test('should handle setSelectedCourse with non-existent cached data', () => {
  const testState = JSON.parse(JSON.stringify(initialState));
  testState.cachedData.all['123_1_5'] = [generateMockQuery(1)];
  // No cached data for course '456'
  
  const nextState = forumReducer(testState, setSelectedCourse('456'));
  
  // Should set the course but not apply any cached data
  expect(nextState.selectedCourse).toBe('456');
  expect(nextState.queries).toEqual([]);
});

// 13. Test updateReplyLikeStatus for non-existent reply
test('should handle updateReplyLikeStatus for non-existent reply', () => {
  // Setup state with a query and reply
  const testState = JSON.parse(JSON.stringify(initialState));
  testState.queries = [
    {
      id: 1,
      replies: [
        { id: 101, replyID: 101, counter: 5, isLikedByUser: false }
      ]
    }
  ];

  const nextState = forumReducer(testState, updateReplyLikeStatus({
    replyId: 999, // Non-existent reply
    isLiked: true,
    newLikeCount: 6
  }));

  // Should set loading state but not modify any reply
  expect(nextState.loading.likes[999]).toBe(true);
  expect(nextState.queries[0].replies[0].isLikedByUser).toBe(false);
  expect(nextState.queries[0].replies[0].counter).toBe(5);
});

// 14. Test for handling empty replies array in queries
test('should safely handle queries with empty replies array', () => {
  // Setup query with empty replies array
  const testState = JSON.parse(JSON.stringify(initialState));
  testState.queries = [{ id: 1, title: 'Test Query', replies: [] }];
  
  // This should not throw an error
  const nextState = forumReducer(testState, optimisticDeleteReply({
    queryId: 1,
    replyId: 101
  }));

  // State should remain unchanged
  expect(nextState.queries[0].replies).toEqual([]);
});

// 15. Test for handling deeply nested state updates
test('should update reply like status across deeply nested state structure', () => {
  // Setup a more complex state structure
  const query1 = {
    id: 1,
    replies: [
      { id: 101, replyID: 101, counter: 5, isLikedByUser: false }
    ]
  };
  
  const testState = {
    ...initialState,
    queries: [query1],
    cachedData: {
      ...initialState.cachedData,
      all: {
        ['123_1_5']: [query1],
        ['123_2_5']: [{ ...query1 }]
      },
      myQueries: {
        ['1_5']: [query1]
      },
      myReplies: {
        ['1_5']: [query1]
      }
    }
  };
  
  const nextState = forumReducer(testState, updateReplyLikeStatus({
    replyId: 101,
    isLiked: true,
    newLikeCount: 6
  }));

  // Check updated in all locations
  expect(nextState.queries[0].replies[0].isLikedByUser).toBe(true);
  expect(nextState.queries[0].replies[0].counter).toBe(6);
  expect(nextState.cachedData.all['123_1_5'][0].replies[0].isLikedByUser).toBe(true);
  expect(nextState.cachedData.all['123_2_5'][0].replies[0].isLikedByUser).toBe(true);
  expect(nextState.cachedData.myQueries['1_5'][0].replies[0].isLikedByUser).toBe(true);
  expect(nextState.cachedData.myReplies['1_5'][0].replies[0].isLikedByUser).toBe(true);
});

// 16. Test for correct error handling
test('should handle action thunks with specific error types', () => {
  // Test with error object that has message property
  const errorObject = { message: 'Error message from server' };
  
  const action = {
    type: addQuery.rejected.type,
    error: errorObject
  };

  const nextState = forumReducer(state, action);
  
  expect(nextState.loading.actions).toBe(false);
  expect(nextState.error).toBeDefined();
});

// 17. Test for applyCachedData with different tabs
test('should handle applyCachedData for different tabs', () => {
  const cachedData = [generateMockQuery(1), generateMockQuery(2)];
  
  // Test for myQueries tab
  let nextState = forumReducer(state, applyCachedData({
    tab: 'myQueries',
    data: cachedData,
    totalPages: 2,
    totalItems: 10
  }));

  expect(nextState.queries).toEqual(cachedData);
  expect(nextState.pagination.myQueries.totalPages).toBe(2);
  expect(nextState.pagination.myQueries.totalItems).toBe(10);
  
  // Test for myReplies tab
  nextState = forumReducer(nextState, applyCachedData({
    tab: 'myReplies',
    data: [generateMockQuery(3)],
    totalPages: 1,
    totalItems: 5
  }));

  expect(nextState.queries).toEqual([generateMockQuery(3)]);
  expect(nextState.pagination.myReplies.totalPages).toBe(1);
  expect(nextState.pagination.myReplies.totalItems).toBe(5);
});

// 18. Test for handling various localStorage scenarios
test('should handle missing localStorage data', () => {
  // Mock localStorage.getItem to return null (no data)
  localStorageMock.getItem.mockReturnValueOnce(null);

  const nextState = forumReducer(state, initPaginationFromStorage());
  
  // Should keep default pagination values
  expect(nextState.pagination).toEqual(state.pagination);
});

// 20. Test for handling malformed data
test('should handle malformed query data', () => {
  // Setup state with malformed query (missing required fields)
  const testState = JSON.parse(JSON.stringify(initialState));
  testState.queries = [{ id: 1 }]; // Missing title, description, etc.
  
  // This should not throw an error
  const nextState = forumReducer(testState, optimisticEditQuery({
    queryId: 1,
    updatedTitle: 'Updated Title',
    updatedDescription: 'Updated Description'
  }));

  // Should update the fields even on malformed data
  expect(nextState.queries[0].title).toBe('Updated Title');
  expect(nextState.queries[0].description).toBe('Updated Description');
});
  });
});