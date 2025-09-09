import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import axios from 'axios';
import topicsReducer, { 
  fetchTopicsByCourse, 
  clearTopics 
} from '../TopicsSlice';

// Mock axios
vi.mock('axios');

// Mock import.meta.env
import.meta.env = { VITE_API_FILTER_BY_TOPIC: 'http://localhost:3000/course_details' };

describe('Topics Slice', () => {
  let store;

  beforeEach(() => {
    // Create a fresh store for each test
    store = configureStore({
      reducer: {
        topics: topicsReducer,
      },
    });
    
    // Clear all mocks before each test
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('fetchTopicsByCourse thunk', () => {
    it('should fetch topics successfully', async () => {
      // Mock response from API
      const mockTopics = [
        { topicID: '1', topicName: 'React', isActive: true },
        { topicID: '2', topicName: 'Redux', isActive: true },
      ];
      
      axios.get.mockResolvedValueOnce({
        data: {
          responseBody: {
            topics: mockTopics,
          },
        },
      });

      // Dispatch the thunk
      const result = await store.dispatch(
        fetchTopicsByCourse({ courseId: '123', sessionID: 'test-session' })
      );

      // Check if axios was called with the correct parameters
      expect(axios.get).toHaveBeenCalledWith(
        'http://localhost:3000/course_details',
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer test-session`,
          },
          params: { courseID: '123' },
        }
      );

      // Check if the payload is transformed correctly
      expect(result.payload).toEqual({
        courseId: '123',
        topics: [
          { topicId: '1', topicName: 'React', isActive: true },
          { topicId: '2', topicName: 'Redux', isActive: true },
        ],
      });

      // Check if the state is updated correctly
      const state = store.getState().topics;
      expect(state.topicsByCourse['123']).toEqual([
        { topicId: '1', topicName: 'React', isActive: true },
        { topicId: '2', topicName: 'Redux', isActive: true },
      ]);
      expect(state.loading).toBe(false);
      expect(state.error).toBe(null);
    });

    it('should use cached topics if available', async () => {
      // First, manually populate the store with cached topics
      store.dispatch({
        type: fetchTopicsByCourse.fulfilled.type,
        payload: {
          courseId: '123',
          topics: [
            { topicId: '1', topicName: 'Cached React', isActive: true },
            { topicId: '2', topicName: 'Cached Redux', isActive: false },
          ],
        },
      });

      // Dispatch the thunk - it should use the cached data
      const result = await store.dispatch(
        fetchTopicsByCourse({ courseId: '123', sessionID: 'test-session' })
      );

      // Axios should not be called
      expect(axios.get).not.toHaveBeenCalled();

      // Check if cached data was returned
      expect(result.payload).toEqual({
        courseId: '123',
        topics: [
          { topicId: '1', topicName: 'Cached React', isActive: true },
          { topicId: '2', topicName: 'Cached Redux', isActive: false },
        ],
      });

      // State should remain unchanged
      const state = store.getState().topics;
      expect(state.topicsByCourse['123']).toEqual([
        { topicId: '1', topicName: 'Cached React', isActive: true },
        { topicId: '2', topicName: 'Cached Redux', isActive: false },
      ]);
    });

    it('should handle empty topics array from API', async () => {
      // Mock response with no topics
      axios.get.mockResolvedValueOnce({
        data: {
          responseBody: {
            // No topics field
          },
        },
      });

      // Dispatch the thunk
      const result = await store.dispatch(
        fetchTopicsByCourse({ courseId: '123', sessionID: 'test-session' })
      );

      // Check if the payload contains an empty array
      expect(result.payload).toEqual({
        courseId: '123',
        topics: [],
      });

      // Check if the state is updated with an empty array
      const state = store.getState().topics;
      expect(state.topicsByCourse['123']).toEqual([]);
    });

    it('should handle API errors', async () => {
      // Mock API error
      const errorMessage = 'Network Error';
      axios.get.mockRejectedValueOnce({ message: errorMessage });

      // Dispatch the thunk
      const result = await store.dispatch(
        fetchTopicsByCourse({ courseId: '123', sessionID: 'test-session' })
      );

      // Check if the action was rejected with the error message
      expect(result.payload).toBe(errorMessage);
      expect(result.meta.requestStatus).toBe('rejected');

      // Check if the state reflects the error
      const state = store.getState().topics;
      expect(state.loading).toBe(false);
      expect(state.error).toBe(errorMessage);
      expect(state.topicsByCourse['123']).toBeUndefined();
    });

    it('should handle empty response.data.responseBody', async () => {
      // Mock response with empty responseBody
      axios.get.mockResolvedValueOnce({
        data: {
          responseBody: null,
        },
      });

      // Dispatch the thunk
      await store.dispatch(
        fetchTopicsByCourse({ courseId: '123', sessionID: 'test-session' })
      );

      // Check state has empty topics array
      const state = store.getState().topics;
      expect(state.topicsByCourse['123']).toEqual([]);
    });
  });

  describe('clearTopics reducer', () => {
    it('should clear all topics from state', () => {
      // First, populate the store with some topics
      store.dispatch({
        type: fetchTopicsByCourse.fulfilled.type,
        payload: {
          courseId: '123',
          topics: [{ topicId: '1', topicName: 'React', isActive: true }],
        },
      });
      
      store.dispatch({
        type: fetchTopicsByCourse.fulfilled.type,
        payload: {
          courseId: '456',
          topics: [{ topicId: '2', topicName: 'Redux', isActive: true }],
        },
      });

      // Verify topics exist
      let state = store.getState().topics;
      expect(state.topicsByCourse['123']).toBeDefined();
      expect(state.topicsByCourse['456']).toBeDefined();

      // Dispatch clear action
      store.dispatch(clearTopics());

      // Check if state is cleared
      state = store.getState().topics;
      expect(state.topicsByCourse).toEqual({});
      expect(state.loading).toBe(false);
      expect(state.error).toBe(null);
    });
  });

  describe('extra reducers', () => {
    it('should set loading to true when fetchTopicsByCourse is pending', () => {
      // Dispatch pending action
      const action = { type: fetchTopicsByCourse.pending.type };
      store.dispatch(action);

      // Check if loading is set to true
      const state = store.getState().topics;
      expect(state.loading).toBe(true);
      expect(state.error).toBe(null);
    });

    it('should update state correctly when fetchTopicsByCourse is fulfilled', () => {
      // Dispatch fulfilled action
      const topics = [{ topicId: '1', topicName: 'React', isActive: true }];
      const action = {
        type: fetchTopicsByCourse.fulfilled.type,
        payload: { courseId: '123', topics },
      };
      store.dispatch(action);

      // Check if state is updated correctly
      const state = store.getState().topics;
      expect(state.topicsByCourse['123']).toEqual(topics);
      expect(state.loading).toBe(false);
    });

    it('should set error when fetchTopicsByCourse is rejected', () => {
      // Dispatch rejected action
      const errorMessage = 'API Error';
      const action = {
        type: fetchTopicsByCourse.rejected.type,
        payload: errorMessage,
      };
      store.dispatch(action);

      // Check if error is set
      const state = store.getState().topics;
      expect(state.loading).toBe(false);
      expect(state.error).toBe(errorMessage);
    });
  });
});