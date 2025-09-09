import { vi, describe, it, expect, beforeEach, afterAll } from 'vitest';
import axios from 'axios';
import store, { persistor } from '../store'; // Import the real store
import topRatedReducer, { 
  fetchTopRatedCourses, 
  clearTopRatedCourses, 
  refreshCourses 
} from '../topRatedSlice';

// Mocking axios
vi.mock('axios');

// Mock environment variable for API URL
vi.stubGlobal('import.meta', { env: { VITE_API_COURSES: 'http://api.example.com/courses' } });

describe('topRatedSlice', () => {
  // Define initial state for testing
  const initialState = {
    courses: [],
    loading: false,
    error: null,
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    // Reset the store's topRatedCourses state to initial state
    store.dispatch(clearTopRatedCourses());
    // Wait for persistence operations to complete
    await new Promise(resolve => setTimeout(resolve, 0));
  });

  // Test the reducer directly
  describe('reducer', () => {
    it('should return the initial state', () => {
      expect(topRatedReducer(undefined, { type: undefined })).toEqual(initialState);
    });

    it('should handle clearTopRatedCourses', () => {
      const previousState = {
        courses: [{ id: '1', name: 'Test Course' }],
        loading: true,
        error: 'Some error',
      };
      
      expect(topRatedReducer(previousState, clearTopRatedCourses())).toEqual(initialState);
    });

    it('should handle refreshCourses', () => {
      const previousState = {
        courses: [{ id: '1', name: 'Test Course' }],
        loading: false,
        error: null,
      };
      
      const expectedState = {
        courses: [],
        loading: false,
        error: null,
      };
      
      expect(topRatedReducer(previousState, refreshCourses())).toEqual(expectedState);
    });

    it('should handle fetchTopRatedCourses.pending', () => {
      const action = { type: fetchTopRatedCourses.pending.type };
      const state = topRatedReducer(initialState, action);
      
      expect(state).toEqual({
        courses: [],
        loading: true,
        error: null,
      });
    });

    it('should handle fetchTopRatedCourses.fulfilled with data', () => {
      const mockCourses = [
        { id: '1', name: 'Course 1' },
        { id: '2', name: 'Course 2' },
      ];
      
      const action = {
        type: fetchTopRatedCourses.fulfilled.type,
        payload: mockCourses,
      };
      
      const state = topRatedReducer({ ...initialState, loading: true }, action);
      
      expect(state).toEqual({
        courses: mockCourses,
        loading: false,
        error: null,
      });
    });

    it('should handle fetchTopRatedCourses.fulfilled with undefined data', () => {
      const action = {
        type: fetchTopRatedCourses.fulfilled.type,
        payload: undefined,
      };
      
      const state = topRatedReducer({ ...initialState, loading: true }, action);
      
      expect(state).toEqual({
        courses: [],
        loading: false,
        error: null,
      });
    });

    it('should handle fetchTopRatedCourses.fulfilled with null data', () => {
      const action = {
        type: fetchTopRatedCourses.fulfilled.type,
        payload: null,
      };
      
      const state = topRatedReducer({ ...initialState, loading: true }, action);
      
      expect(state).toEqual({
        courses: [],
        loading: false,
        error: null,
      });
    });

    it('should handle fetchTopRatedCourses.rejected with payload', () => {
      const errorMessage = 'Failed to load courses';
      const action = {
        type: fetchTopRatedCourses.rejected.type,
        payload: errorMessage,
      };
      
      const state = topRatedReducer({ ...initialState, loading: true }, action);
      
      expect(state).toEqual({
        courses: [],
        loading: false,
        error: errorMessage,
      });
    });

    it('should handle fetchTopRatedCourses.rejected without payload', () => {
      const action = {
        type: fetchTopRatedCourses.rejected.type,
      };
      
      const state = topRatedReducer({ ...initialState, loading: true }, action);
      
      expect(state).toEqual({
        courses: [],
        loading: false,
        error: 'An error occurred',
      });
    });

    it('should ignore unknown actions', () => {
      const action = { type: 'unknown/action' };
      const state = topRatedReducer(initialState, action);
      
      expect(state).toEqual(initialState);
    });
  });

  // Test the async thunk with the real store
  describe('fetchTopRatedCourses thunk with real store', () => {
    it('should return cached courses if available', async () => {
      // First, manually set some courses in the store
      const cachedCourses = [{ id: '1', name: 'Cached Course' }];
      
      // Use the fulfilled action to simulate courses already being in the store
      store.dispatch({
        type: fetchTopRatedCourses.fulfilled.type,
        payload: cachedCourses
      });
      
      // Now dispatch the fetch action which should use the cache
      const result = await store.dispatch(fetchTopRatedCourses('123'));
      
      expect(axios.get).not.toHaveBeenCalled();
      expect(result.payload).toEqual(cachedCourses);
    });

    it('should fetch courses successfully', async () => {
      // Clear any cached courses first
      store.dispatch(clearTopRatedCourses());
      
      const mockCourses = [
        { id: '1', name: 'Course 1' },
        { id: '2', name: 'Course 2' },
      ];
      
      axios.get.mockResolvedValueOnce({
        data: {
          responseBody: mockCourses,
        },
      });
      
      const result = await store.dispatch(fetchTopRatedCourses('123'));
      
      expect(axios.get).toHaveBeenCalledWith(
        'http://api.example.com/courses?topRated=true',
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer 123',
          },
        }
      );
      
      expect(result.payload).toEqual(mockCourses);
      
      // Check that the store was updated correctly
      const storeState = store.getState();
      expect(storeState.topRatedCourses.courses).toEqual(mockCourses);
      expect(storeState.topRatedCourses.loading).toBe(false);
      expect(storeState.topRatedCourses.error).toBe(null);
    });

    it('should handle API response with empty array', async () => {
      // Clear any cached courses first
      store.dispatch(clearTopRatedCourses());
      
      axios.get.mockResolvedValueOnce({
        data: {
          responseBody: [],
        },
      });
      
      const result = await store.dispatch(fetchTopRatedCourses('123'));
      
      expect(result.payload).toEqual([]);
      
      // Check that the store was updated correctly
      const storeState = store.getState();
      expect(storeState.topRatedCourses.courses).toEqual([]);
      expect(storeState.topRatedCourses.loading).toBe(false);
      expect(storeState.topRatedCourses.error).toBe(null);
    });

    it('should handle API response without responseBody', async () => {
      // Clear any cached courses first
      store.dispatch(clearTopRatedCourses());
      
      axios.get.mockResolvedValueOnce({
        data: {},
      });
      
      const result = await store.dispatch(fetchTopRatedCourses('123'));
      
      expect(result.payload).toBeUndefined();
      
      // Check that the store was updated correctly
      const storeState = store.getState();
      expect(storeState.topRatedCourses.courses).toEqual([]);
      expect(storeState.topRatedCourses.loading).toBe(false);
      expect(storeState.topRatedCourses.error).toBe(null);
    });

    it('should handle fetch error', async () => {
      // Clear any cached courses first
      store.dispatch(clearTopRatedCourses());
      
      const errorMessage = 'Network Error';
      axios.get.mockRejectedValueOnce(new Error(errorMessage));
      
      const result = await store.dispatch(fetchTopRatedCourses('123'));
      
      expect(result.payload).toBe('Failed to load top-rated courses');
      
      // Check that the store was updated correctly
      const storeState = store.getState();
      expect(storeState.topRatedCourses.courses).toEqual([]);
      expect(storeState.topRatedCourses.loading).toBe(false);
      expect(storeState.topRatedCourses.error).toBe('Failed to load top-rated courses');
    });
    
    it('should handle fetch error with specific status code', async () => {
      // Clear any cached courses first
      store.dispatch(clearTopRatedCourses());
      
      const error = {
        response: {
          status: 401,
          data: {
            message: 'Unauthorized',
          },
        },
      };
      
      axios.get.mockRejectedValueOnce(error);
      
      const result = await store.dispatch(fetchTopRatedCourses('123'));
      
      expect(result.payload).toBe('Failed to load top-rated courses');
      
      // Check that the store was updated correctly
      const storeState = store.getState();
      expect(storeState.topRatedCourses.courses).toEqual([]);
      expect(storeState.topRatedCourses.loading).toBe(false);
      expect(storeState.topRatedCourses.error).toBe('Failed to load top-rated courses');
    });

    it('should handle no session ID provided', async () => {
      // Clear any cached courses first
      store.dispatch(clearTopRatedCourses());
      
      // Setup a successful response
      axios.get.mockResolvedValueOnce({
        data: {
          responseBody: [{ id: '1', name: 'Test Course' }],
        },
      });
      
      await store.dispatch(fetchTopRatedCourses());
      
      expect(axios.get).toHaveBeenCalledWith(
        'http://api.example.com/courses?topRated=true',
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer undefined',
          },
        }
      );
    });
  });

  // Edge cases and combinations with real store
  describe('Edge cases and combinations with real store', () => {
    it('should clear courses then successfully fetch new ones', async () => {
      // First, set some initial courses
      const existingCourses = [{ id: '2', name: 'Old Course' }];
      store.dispatch({
        type: fetchTopRatedCourses.fulfilled.type,
        payload: existingCourses
      });
      
      // Mock API response for the upcoming fetch
      const mockCourses = [{ id: '1', name: 'New Course' }];
      axios.get.mockResolvedValueOnce({
        data: {
          responseBody: mockCourses,
        },
      });
      
      // Clear the courses
      store.dispatch(clearTopRatedCourses());
      
      // Then fetch new courses
      const result = await store.dispatch(fetchTopRatedCourses('123'));
      
      // Check results
      expect(result.payload).toEqual(mockCourses);
      
      // Check that the store state is updated correctly
      const storeState = store.getState();
      expect(storeState.topRatedCourses.courses).toEqual(mockCourses);
    });

    it('should handle refresh then fetch cycle', async () => {
      // First, set some initial courses
      const existingCourses = [{ id: '2', name: 'Stale Course' }];
      store.dispatch({
        type: fetchTopRatedCourses.fulfilled.type,
        payload: existingCourses
      });
      
      // Mock API response for the upcoming fetch
      const mockCourses = [{ id: '1', name: 'Refreshed Course' }];
      axios.get.mockResolvedValueOnce({
        data: {
          responseBody: mockCourses,
        },
      });
      
      // Refresh the courses (which clears them)
      store.dispatch(refreshCourses());
      
      // Check that the courses were cleared
      let storeState = store.getState();
      expect(storeState.topRatedCourses.courses).toEqual([]);
      
      // Then fetch new courses
      const result = await store.dispatch(fetchTopRatedCourses('123'));
      
      // Check results
      expect(result.payload).toEqual(mockCourses);
      
      // Check that the store state is updated correctly
      storeState = store.getState();
      expect(storeState.topRatedCourses.courses).toEqual(mockCourses);
    });

    it('should handle multiple consecutive fetches using cache', async () => {
      // Clear any existing courses
      store.dispatch(clearTopRatedCourses());
      
      // Mock first API response
      const firstResponse = [{ id: '1', name: 'First Batch' }];
      axios.get.mockResolvedValueOnce({
        data: { responseBody: firstResponse },
      });
      
      // First fetch should call the API
      await store.dispatch(fetchTopRatedCourses('123'));
      
      // Reset the axios mock to verify it's not called again
      axios.get.mockClear();
      
      // Second fetch with same session ID should use cache
      const result = await store.dispatch(fetchTopRatedCourses('123'));
      
      // API should not be called again
      expect(axios.get).not.toHaveBeenCalled();
      
      // Cache should be returned
      expect(result.payload).toEqual(firstResponse);
      
      // Store state should still have the first response
      const storeState = store.getState();
      expect(storeState.topRatedCourses.courses).toEqual(firstResponse);
    });
  });

  // Clean up after all tests
  afterAll(() => {
    // Clean up persistor to avoid memory leaks
    persistor.flush();
    persistor.pause();
  });
});