import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import axios from 'axios';
import referenceMaterialReducer, {
  fetchReferenceMaterialsByCourse,
  clearMaterials,
  clearCourseMaterials,
  clearError
} from '../ReferenceMaterialSlice';

// Mock axios
vi.mock('axios');

// Mock environment variables
import.meta.env = { VITE_API_REFERENCE_MATERIAL: 'http://api.test/materials' };

describe('referenceMaterialSlice', () => {
  let store;

  beforeEach(() => {
    // Set up fresh store before each test
    store = configureStore({
      reducer: {
        referenceMaterial: referenceMaterialReducer
      }
    });
    
    // Clear all mocks before each test
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  // Test initial state
  it('should return the initial state', () => {
    const state = store.getState().referenceMaterial;
    expect(state).toEqual({
      materials: {},
      loading: false,
      error: null,
      fetchedCourses: {}
    });
  });

  // Test fetching reference materials successfully
  it('should fetch reference materials successfully', async () => {
    // Mock successful response
    const mockMaterials = [
      { id: '1', title: 'Material 1' },
      { id: '2', title: 'Material 2' }
    ];
    
    axios.get.mockResolvedValueOnce({
      status: 200,
      data: { responseBody: mockMaterials }
    });

    // Dispatch the fetch action
    const courseID = 'course123';
    const sessionID = 'session456';
    await store.dispatch(fetchReferenceMaterialsByCourse({ courseID, sessionID }));
    
    // Assert API was called with correct params
    expect(axios.get).toHaveBeenCalledWith(
      'http://api.test/materials',
      {
        params: { courseID },
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionID}`
        }
      }
    );

    // Check the resulting state
    const state = store.getState().referenceMaterial;
    expect(state.loading).toBe(false);
    expect(state.error).toBe(null);
    expect(state.materials[courseID]).toEqual(mockMaterials);
    expect(state.fetchedCourses[courseID]).toBe(true);
  });

  // Test handling empty response body
  it('should handle empty response body', async () => {
    // Mock response with missing responseBody
    axios.get.mockResolvedValueOnce({
      status: 200,
      data: {}
    });

    const courseID = 'course123';
    const sessionID = 'session456';
    await store.dispatch(fetchReferenceMaterialsByCourse({ courseID, sessionID }));
    
    // Check the resulting state
    const state = store.getState().referenceMaterial;
    expect(state.loading).toBe(false);
    expect(state.error).toBe(null);
    expect(state.materials[courseID]).toEqual([]);
    expect(state.fetchedCourses[courseID]).toBe(true);
  });

  // Test missing parameters
  it('should reject when courseID or sessionID are missing', async () => {
    // Dispatch without required params
    await store.dispatch(fetchReferenceMaterialsByCourse({}));
    
    // Check the resulting state
    const state = store.getState().referenceMaterial;
    expect(state.loading).toBe(false);
    expect(state.error).toBe('Missing courseID or sessionID');
  });

  // Test API error handling
  it('should handle API error response', async () => {
    // Mock error response
    const errorMessage = 'Network error';
    axios.get.mockRejectedValueOnce({
      response: {
        data: {
          message: errorMessage
        }
      }
    });

    const courseID = 'course123';
    const sessionID = 'session456';
    await store.dispatch(fetchReferenceMaterialsByCourse({ courseID, sessionID }));
    
    // Check the resulting state
    const state = store.getState().referenceMaterial;
    expect(state.loading).toBe(false);
    expect(state.error).toBe(errorMessage);
    expect(state.fetchedCourses[courseID]).toBe(true);
  });

  // Test API error with no response data
  it('should handle API error with no response data', async () => {
    // Mock error with no response
    const error = new Error('Network error');
    axios.get.mockRejectedValueOnce(error);

    const courseID = 'course123';
    const sessionID = 'session456';
    await store.dispatch(fetchReferenceMaterialsByCourse({ courseID, sessionID }));
    
    // Check the resulting state
    const state = store.getState().referenceMaterial;
    expect(state.loading).toBe(false);
    expect(state.error).toBe('Network error');
    expect(state.fetchedCourses[courseID]).toBe(true);
  });

  // Test API non-200 status
  it('should handle API non-200 status', async () => {
    // Mock non-200 response
    axios.get.mockResolvedValueOnce({
      status: 404
    });

    const courseID = 'course123';
    const sessionID = 'session456';
    await store.dispatch(fetchReferenceMaterialsByCourse({ courseID, sessionID }));
    
    // Check the resulting state
    const state = store.getState().referenceMaterial;
    expect(state.loading).toBe(false);
    expect(state.error).toBe('Failed to fetch reference materials');
    expect(state.fetchedCourses[courseID]).toBe(true);
  });

  // Test clearMaterials reducer
  it('should clear all materials', () => {
    // First, add some data to the state
    store.dispatch({
      type: fetchReferenceMaterialsByCourse.fulfilled.type,
      payload: { courseID: 'course123', materials: [{ id: '1' }] }
    });
    
    // Check that materials were added
    expect(store.getState().referenceMaterial.materials.course123).toBeDefined();
    
    // Now clear the materials
    store.dispatch(clearMaterials());
    
    // Check that the state was reset
    const state = store.getState().referenceMaterial;
    expect(state).toEqual({
      materials: {},
      loading: false,
      error: null,
      fetchedCourses: {}
    });
  });

  // Test clearCourseMaterials reducer
  it('should clear materials for a specific course', () => {
    // Add materials for two courses
    store.dispatch({
      type: fetchReferenceMaterialsByCourse.fulfilled.type,
      payload: { courseID: 'course1', materials: [{ id: '1' }] }
    });
    store.dispatch({
      type: fetchReferenceMaterialsByCourse.fulfilled.type,
      payload: { courseID: 'course2', materials: [{ id: '2' }] }
    });
    
    // Clear materials only for course1
    store.dispatch(clearCourseMaterials('course1'));
    
    // Check that course1 materials were removed but course2 materials remain
    const state = store.getState().referenceMaterial;
    expect(state.materials.course1).toBeUndefined();
    expect(state.materials.course2).toBeDefined();
    expect(state.fetchedCourses.course1).toBeUndefined();
    expect(state.fetchedCourses.course2).toBe(true);
  });

  // Test clearing non-existent course materials
  it('should handle clearing non-existent course materials', () => {
    // Try to clear materials for a course that doesn't exist
    store.dispatch(clearCourseMaterials('nonExistentCourse'));
    
    // State should remain unchanged
    const state = store.getState().referenceMaterial;
    expect(state).toEqual({
      materials: {},
      loading: false,
      error: null,
      fetchedCourses: {}
    });
  });

  // Test clearError reducer
  it('should clear error state', () => {
    // Set an error state
    store.dispatch({
      type: fetchReferenceMaterialsByCourse.rejected.type,
      payload: 'Error message'
    });
    
    // Verify error state was set
    expect(store.getState().referenceMaterial.error).toBe('Error message');
    
    // Clear the error
    store.dispatch(clearError());
    
    // Check that error was cleared
    expect(store.getState().referenceMaterial.error).toBe(null);
  });

  // Test pending state for thunk
  it('should set loading state when fetchReferenceMaterialsByCourse is pending', () => {
    store.dispatch({
      type: fetchReferenceMaterialsByCourse.pending.type
    });
    
    const state = store.getState().referenceMaterial;
    expect(state.loading).toBe(true);
    expect(state.error).toBe(null);
  });
});