// notesSlice.test.jsx
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import { configureStore } from '@reduxjs/toolkit';
import { toast } from 'react-toastify';

// Import the reducer and thunks
import notesReducer, {
  fetchNotesByCourse,
  createNote,
  updateNote,
  deleteNote,
  clearNotes
} from '../NotesSlice'; // Replace with your actual path

// Mock axios
vi.mock('axios');

// Mock react-toastify
vi.mock('react-toastify', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn()
  }
}));

describe('Notes Redux Slice', () => {
  let store;

  beforeEach(() => {
    // Stub the environment variable before each test
    vi.stubEnv('VITE_API_ADD_NOTES', 'https://api.example.com/notes');

    // Create a fresh store for each test
    store = configureStore({
      reducer: {
        notes: notesReducer
      }
    });

    // Reset all mocks
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
    // Restore the original environment after each test (optional but good practice)
    vi.unstubAllEnvs();
  });

  // Test initial state
  it('should return the initial state', () => {
    const state = store.getState().notes;
    expect(state).toEqual({
      notesByCourse: {},
      loading: false,
      error: null,
      message: null
    });
  });

  // Test clearNotes action
  it('should handle clearNotes action', () => {
    // First add some data to state
    store.dispatch({
      type: 'notes/fetchNotesByCourse/fulfilled',
      payload: {
        courseId: '123',
        notes: [{
          course: {
            courseId: '123',
            courseName: 'Test Course',
            topics: [{
              topicId: '456',
              topicName: 'Test Topic',
              noteDetails: [{
                noteId: '789',
                noteTitle: 'Test Note',
                noteText: 'Test Content'
              }]
            }]
          }
        }],
        message: 'Notes fetched successfully'
      }
    });

    // Then clear it
    store.dispatch(clearNotes());

    // Check state is cleared
    const state = store.getState().notes;
    expect(state).toEqual({
      notesByCourse: {},
      loading: false,
      error: null,
      message: null
    });
  });

  // Test fetchNotesByCourse thunk
  describe('fetchNotesByCourse', () => {
    it('should handle successful notes fetch with proper structure', async () => {
      // Mock API response
      const mockResponse = {
        data: {
          responseBody: [{
            course: {
              courseId: '123',
              courseName: 'Test Course',
              topics: [{
                topicId: '456',
                topicName: 'Test Topic',
                noteDetails: [{
                  noteId: '789',
                  noteTitle: 'Test Note',
                  noteText: 'Test Content'
                }]
              }]
            }
          }],
          message: 'Notes fetched successfully'
        }
      };

      axios.get.mockResolvedValueOnce(mockResponse);

      // Dispatch the thunk
      await store.dispatch(fetchNotesByCourse({ courseId: '123', sessionID: 'test-session' }));

      // Verify API call
      expect(axios.get).toHaveBeenCalledWith(
        'https://api.example.com/notes',
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer test-session'
          },
          params: { courseId: '123' }
        }
      );

      // Check state updates
      const state = store.getState().notes;
      expect(state.loading).toBe(false);
      expect(state.error).toBeNull();
      expect(state.message).toBe('Notes fetched successfully');
      expect(state.notesByCourse['123']).toHaveLength(1);
      expect(state.notesByCourse['123'][0]).toEqual(
        expect.objectContaining({
          noteId: '789',
          title: 'Test Note',
          content: 'Test Content',
          courseID: '123',
          courseName: 'Test Course',
          topicID: '456',
          topicName: 'Test Topic'
        })
      );
    });

    it('should handle successful notes fetch with array response', async () => {
      // Mock API response with direct array
      const mockResponse = {
        data: {
          responseBody: [
            {
              courseId: '123',
              courseName: 'Test Course',
              topics: [{
                topicId: '456',
                topicName: 'Test Topic',
                noteDetails: [{
                  noteId: '789',
                  noteTitle: 'Test Note',
                  noteText: 'Test Content'
                }]
              }]
            }
          ],
          message: 'Notes fetched successfully'
        }
      };

      axios.get.mockResolvedValueOnce(mockResponse);

      // Dispatch the thunk
      await store.dispatch(fetchNotesByCourse({ courseId: '123', sessionID: 'test-session' }));

      // Check state updates
      const state = store.getState().notes;
      expect(state.notesByCourse['123']).toHaveLength(1);
    });

    it('should handle successful notes fetch with single object response', async () => {
      // Mock API response with single object
      const mockResponse = {
        data: {
          responseBody: {
            course: {
              courseId: '123',
              courseName: 'Test Course',
              topics: [{
                topicId: '456',
                topicName: 'Test Topic',
                noteDetails: [{
                  noteId: '789',
                  noteTitle: 'Test Note',
                  noteText: 'Test Content'
                }]
              }]
            }
          },
          message: 'Notes fetched successfully'
        }
      };

      axios.get.mockResolvedValueOnce(mockResponse);

      // Dispatch the thunk
      await store.dispatch(fetchNotesByCourse({ courseId: '123', sessionID: 'test-session' }));

      // Check state updates
      const state = store.getState().notes;
      expect(state.notesByCourse['123']).toHaveLength(1);
    });

    it('should handle empty response', async () => {
      // Mock API response with empty array
      const mockResponse = {
        data: {
          responseBody: [],
          message: 'No notes found'
        }
      };

      axios.get.mockResolvedValueOnce(mockResponse);

      // Dispatch the thunk
      await store.dispatch(fetchNotesByCourse({ courseId: '123', sessionID: 'test-session' }));

      // Check state updates
      const state = store.getState().notes;
      expect(state.notesByCourse['123']).toEqual([]);
      expect(state.message).toBe('No notes found');
    });

    it('should handle malformed response data gracefully', async () => {
      // Mock API response with malformed data
      const mockResponse = {
        data: {
          responseBody: {
            invalidStructure: true
          },
          message: 'Some notes found'
        }
      };

      axios.get.mockResolvedValueOnce(mockResponse);

      // Dispatch the thunk
      await store.dispatch(fetchNotesByCourse({ courseId: '123', sessionID: 'test-session' }));

      // Check state updates - should handle gracefully without crashing
      const state = store.getState().notes;
      expect(state.notesByCourse['123']).toEqual([]);
    });

    it('should handle API errors', async () => {
      // Mock API error
      const errorMessage = 'Network error';
      axios.get.mockRejectedValueOnce({ message: errorMessage });

      // Dispatch the thunk
      await store.dispatch(fetchNotesByCourse({ courseId: '123', sessionID: 'test-session' }));

      // Check state updates
      const state = store.getState().notes;
      expect(state.loading).toBe(false);
      expect(state.error).toBe(errorMessage);
      expect(state.message).toBeNull();
    });

    it('should handle missing properties in response data', async () => {
      // Mock API response with missing properties
      const mockResponse = {
        data: {
          responseBody: [{
            course: {
              courseId: '123',
              // Missing courseName
              topics: [{
                // Missing topicId
                topicName: 'Test Topic',
                noteDetails: [{
                  // Missing noteId
                  noteTitle: 'Test Note',
                  noteText: 'Test Content'
                }]
              }]
            }
          }],
          message: 'Notes fetched with issues'
        }
      };

      axios.get.mockResolvedValueOnce(mockResponse);

      // Dispatch the thunk
      await store.dispatch(fetchNotesByCourse({ courseId: '123', sessionID: 'test-session' }));

      // Should handle missing properties and provide defaults
      const state = store.getState().notes;
      expect(state.notesByCourse['123'][0]).toEqual(
        expect.objectContaining({
          title: 'Test Note',
          content: 'Test Content',
          courseID: '123',
          courseName: 'Unknown Course',
          topicName: 'Test Topic'
        })
      );
      // Should have auto-generated a noteId
      expect(state.notesByCourse['123'][0].noteId).toBeDefined();
    });
  });

  // Test createNote thunk
  describe('createNote', () => {
    it('should handle successful note creation', async () => {
      // Mock API response
      const mockResponse = {
        data: {
          responseBody: {
            courseId: '123',
            courseName: 'Test Course',
            topics: {
              topicId: '456',
              topicName: 'Test Topic',
              noteDetails: {
                noteId: '789',
                noteTitle: 'New Note',
                noteText: 'New Content'
              }
            }
          },
          message: 'Note created successfully'
        }
      };

      axios.post.mockResolvedValueOnce(mockResponse);

      const noteData = {
        courseId: '123',
        topicId: '456',
        noteTitle: 'New Note',
        noteText: 'New Content'
      };

      // Dispatch the thunk
      await store.dispatch(createNote({ noteData, sessionID: 'test-session' }));

      // Verify API call
      expect(axios.post).toHaveBeenCalledWith(
        'https://api.example.com/notes',
        noteData,
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer test-session'
          }
        }
      );

      // Check state updates
      const state = store.getState().notes;
      expect(state.loading).toBe(false);
      expect(state.error).toBeNull();
      expect(state.notesByCourse['123']).toHaveLength(1);
      expect(state.notesByCourse['123'][0]).toEqual(
        expect.objectContaining({
          noteId: '789',
          title: 'New Note',
          content: 'New Content',
          courseID: '123',
          courseName: 'Test Course',
          topicID: '456',
          topicName: 'Test Topic'
        })
      );
    });

    it('should validate note data locally before API call', async () => {
      // Test with invalid data (empty title)
      const invalidNoteData = {
        courseId: '123',
        topicId: '456',
        noteTitle: '',   // Empty title should fail validation
        noteText: 'Some content'
      };

      // Dispatch the thunk
      await store.dispatch(createNote({ noteData: invalidNoteData, sessionID: 'test-session' }));

      // Should not call API due to validation error
      expect(axios.post).not.toHaveBeenCalled();

      // Should show error toast
      expect(toast.error).toHaveBeenCalledWith('Note title is required');

      // Check state updates - error should be set
      const state = store.getState().notes;
      expect(state.loading).toBe(false);
      expect(state.error).toBe('Note title is required');
    });

    it('should validate minimum length for note fields', async () => {
      // Test with invalid data (title too short)
      const shortTitleData = {
        courseId: '123',
        topicId: '456',
        noteTitle: 'AB',   // Less than 3 chars
        noteText: 'Some content'
      };

      // Dispatch the thunk
      await store.dispatch(createNote({ noteData: shortTitleData, sessionID: 'test-session' }));

      // Should not call API due to validation error
      expect(axios.post).not.toHaveBeenCalled();

      // Should show error toast
      expect(toast.error).toHaveBeenCalledWith('Note title must be at least 3 characters long');
    });

    it('should handle API errors during note creation', async () => {
      // Mock valid note data
      const noteData = {
        courseId: '123',
        topicId: '456',
        noteTitle: 'Valid Title',
        noteText: 'Valid Content'
      };

      // Mock API error
      const errorResponse = {
        response: {
          data: {
            message: 'Server error creating note'
          }
        }
      };
      axios.post.mockRejectedValueOnce(errorResponse);

      // Dispatch the thunk
      await store.dispatch(createNote({ noteData, sessionID: 'test-session' }));

      // Should call API since validation passed
      expect(axios.post).toHaveBeenCalled();

      // Should show error toast
      expect(toast.error).toHaveBeenCalledWith('Server error creating note');

      // Check state updates
      const state = store.getState().notes;
      expect(state.loading).toBe(false);
      expect(state.error).toBe('Server error creating note');
    });

    it('should handle generic errors during note creation', async () => {
      // Mock valid note data
      const noteData = {
        courseId: '123',
        topicId: '456',
        noteTitle: 'Valid Title',
        noteText: 'Valid Content'
      };

      // Mock network error with no response object
      const networkError = new Error('Network error');
      axios.post.mockRejectedValueOnce(networkError);

      // Dispatch the thunk
      await store.dispatch(createNote({ noteData, sessionID: 'test-session' }));

      // Should show error toast with generic message
      expect(toast.error).toHaveBeenCalledWith('Network error');

      // Check state updates
      const state = store.getState().notes;
      expect(state.loading).toBe(false);
      expect(state.error).toBe('Network error');
    });
  });

  // Test updateNote thunk
  describe('updateNote', () => {
    beforeEach(async () => {
      // Add a note to state for testing updates
      const mockFetchResponse = {
        data: {
          responseBody: [{
            courseId: '123',
            courseName: 'Test Course',
            topics: [{
              topicId: '456',
              topicName: 'Test Topic',
              noteDetails: [{
                noteId: '789',
                noteTitle: 'Original Title',
                noteText: 'Original Content'
              }]
            }]
          }],
          message: 'Notes fetched successfully'
        }
      };

      axios.get.mockResolvedValueOnce(mockFetchResponse);
      await store.dispatch(fetchNotesByCourse({ courseId: '123', sessionID: 'test-session' }));

      // Reset mocks after setup
      vi.resetAllMocks();
    });

    it('should handle successful note update', async () => {
      // Mock API response (PUT doesn't need to return data for our implementation)
      axios.put.mockResolvedValueOnce({});

      const updatedNote = {
        noteId: '789',
        title: 'Updated Title',
        content: 'Updated Content',
        courseID: '123'
      };

      // Dispatch the thunk
      await store.dispatch(updateNote({ updatedNote, sessionID: 'test-session' }));

      // Verify API call
      expect(axios.put).toHaveBeenCalledWith(
        'https://api.example.com/notes',
        {
          noteId: '789',
          noteTitle: 'Updated Title',
          noteText: 'Updated Content'
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer test-session'
          }
        }
      );

      // Check state updates
      const state = store.getState().notes;
      expect(state.loading).toBe(false);
      expect(state.error).toBeNull();
      expect(state.notesByCourse['123'][0]).toEqual(
        expect.objectContaining({
          noteId: '789',
          title: 'Updated Title',
          content: 'Updated Content'
        })
      );
    });

    it('should validate update data locally before API call', async () => {
      // Test with invalid data (empty title)
      const invalidUpdate = {
        noteId: '789',
        title: '',   // Empty title should fail validation
        content: 'Valid Content',
        courseID: '123'
      };

      // Dispatch the thunk
      await store.dispatch(updateNote({ updatedNote: invalidUpdate, sessionID: 'test-session' }));

      // Should not call API due to validation error
      expect(axios.put).not.toHaveBeenCalled();

      // Should show error toast
      expect(toast.error).toHaveBeenCalledWith('Note title is required');

      // Check state updates - error should be set
      const state = store.getState().notes;
      expect(state.loading).toBe(false);
      expect(state.error).toBe('Note title is required');
    });

    it('should validate minimum length for update fields', async () => {
      // Test with invalid data (content too short)
      const shortContentUpdate = {
        noteId: '789',
        title: 'Valid Title',
        content: 'AB',   // Less than 3 chars
        courseID: '123'
      };

      // Dispatch the thunk
      await store.dispatch(updateNote({ updatedNote: shortContentUpdate, sessionID: 'test-session' }));

      // Should not call API due to validation error
      expect(axios.put).not.toHaveBeenCalled();

      // Should show error toast
      expect(toast.error).toHaveBeenCalledWith('Note text must be at least 3 characters long');
    });

    it('should skip validation for fields not being updated', async () => {
      // Preload state with a note that has "Original Content"
      const preloadedNote = {
        noteId: '789',
        title: 'Old Title',
        content: 'Original Content',
        courseID: '123',
        topicID: '456',
        courseName: 'Test Course',
        topicName: 'Test Topic'
      };

      // Manually set this state in the Redux store
      store = configureStore({
        reducer: {
          notes: notesReducer
        },
        preloadedState: {
          notes: {
            notesByCourse: {
              '123': [preloadedNote]
            },
            loading: false,
            error: null
          }
        }
      });

      // Update only the title
      const titleOnlyUpdate = {
        noteId: '789',
        title: 'New Title Only',
        courseID: '123'
        // No content field
      };

      axios.put.mockResolvedValueOnce({});

      await store.dispatch(updateNote({ updatedNote: titleOnlyUpdate, sessionID: 'test-session' }));

      const state = store.getState().notes;

      expect(state.notesByCourse['123'][0]).toEqual(
        expect.objectContaining({
          noteId: '789',
          title: 'New Title Only',
          content: 'Original Content' // Should remain unchanged
        })
      );
    });

    it('should handle API errors during update', async () => {
      // Mock valid update data
      const validUpdate = {
        noteId: '789',
        title: 'Valid Updated Title',
        content: 'Valid Updated Content',
        courseID: '123'
      };

      // Mock API error
      const errorResponse = {
        response: {
          data: {
            message: 'Server error updating note'
          }
        }
      };
      axios.put.mockRejectedValueOnce(errorResponse);

      // Dispatch the thunk
      await store.dispatch(updateNote({ updatedNote: validUpdate, sessionID: 'test-session' }));

      // Should call API since validation passed
      expect(axios.put).toHaveBeenCalled();

      // Should show error toast
      expect(toast.error).toHaveBeenCalledWith('Server error updating note');

      // Check state updates
      const state = store.getState().notes;
      expect(state.loading).toBe(false);
      expect(state.error).toBe('Server error updating note');
    });
  });

  // Test deleteNote thunk
  describe('deleteNote', () => {
    beforeEach(async () => {
      // Add notes to state for testing deletion
      const mockFetchResponse = {
        data: {
          responseBody: [{
            courseId: '123',
            courseName: 'Test Course',
            topics: [{
              topicId: '456',
              topicName: 'Test Topic',
              noteDetails: [
                {
                  noteId: '789',
                  noteTitle: 'Note to Delete',
                  noteText: 'Content to Delete'
                },
                {
                  noteId: '790',
                  noteTitle: 'Another Note',
                  noteText: 'More Content'
                }
              ]
            }]
          }],
          message: 'Notes fetched successfully'
        }
      };

      axios.get.mockResolvedValueOnce(mockFetchResponse);
      await store.dispatch(fetchNotesByCourse({ courseId: '123', sessionID: 'test-session' }));

      // Reset mocks after setup
      vi.resetAllMocks();
    });

    it('should handle successful note deletion', async () => {
      // Mock API response (successful deletion doesn't need to return data)
      axios.delete.mockResolvedValueOnce({});

      // Dispatch the thunk
      await store.dispatch(deleteNote({ noteId: '789', sessionID: 'test-session' }));

      // Verify API call
      expect(axios.delete).toHaveBeenCalledWith(
        'https://api.example.com/notes',
        {
          params: { noteId: '789' },
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer test-session'
          }
        }
      );

      // Check state updates
      const state = store.getState().notes;
      expect(state.loading).toBe(false);
      expect(state.error).toBeNull();

      // Should have removed the note
      expect(state.notesByCourse['123']).toHaveLength(1);
      expect(state.notesByCourse['123'][0].noteId).toBe('790');
    });

    it('should handle deleting the last note in a course', async () => {
      // Set up state with only one note
      store.dispatch(clearNotes());
      const mockSingleNoteResponse = {
        data: {
          responseBody: [{
            courseId: '123',
            courseName: 'Test Course',
            topics: [{
              topicId: '456',
              topicName: 'Test Topic',
              noteDetails: [
                {
                  noteId: '789',
                  noteTitle: 'Last Note',
                  noteText: 'Last Content'
                }
              ]
            }]
          }],
          message: 'Notes fetched successfully'
        }
      };

      axios.get.mockResolvedValueOnce(mockSingleNoteResponse);
      await store.dispatch(fetchNotesByCourse({ courseId: '123', sessionID: 'test-session' }));

      vi.resetAllMocks();

      // Mock API success
      axios.delete.mockResolvedValueOnce({});

      // Delete the only note
      await store.dispatch(deleteNote({ noteId: '789', sessionID: 'test-session' }));

      // Check state updates
      const state = store.getState().notes;
      expect(state.notesByCourse['123']).toEqual([]);
      expect(state.message).toBe('No notes created for course ID 123');
    });

    it('should handle API errors during note deletion', async () => {
      // Mock API error
      const errorResponse = {
        response: {
          data: {
            message: 'Server error deleting note'
          }
        }
      };
      axios.delete.mockRejectedValueOnce(errorResponse);

      // Dispatch the thunk
      await store.dispatch(deleteNote({ noteId: '789', sessionID: 'test-session' }));

      // Should call API
      expect(axios.delete).toHaveBeenCalled();

      // Should show error toast
      expect(toast.error).toHaveBeenCalledWith('Server error deleting note');

      // Check state updates - notes should remain unchanged
      const state = store.getState().notes;
      expect(state.loading).toBe(false);
      expect(state.error).toBe('Server error deleting note');
      expect(state.notesByCourse['123']).toHaveLength(2);
    });
  });

  // Helper Function Tests
  describe('Helper functions (through integration)', () => {
    it('should normalize different note structures correctly', async () => {
      // Test with various note structures in the API response
      const mockResponse = {
        data: {
          responseBody: [
            // Regular structure
            {
              courseId: '123',
              courseName: 'Course 1',
              topics: [{
                topicId: 'A1',
                topicName: 'Topic A',
                noteDetails: [{
                  noteId: 'N1',
                  noteTitle: 'Note 1',
                  noteText: 'Content 1'
                }]
              }]
            },
            // Missing some fields
            {
              courseId: '456',
              // No courseName
              topics: [{
                // No topicId
                topicName: 'Topic B',
                noteDetails: [{
                  // No noteId
                  noteTitle: 'Note 2',
                  noteText: 'Content 2'
                }]
              }]
            }
          ],
          message: 'Mixed notes fetched'
        }
      };

      axios.get.mockResolvedValueOnce(mockResponse);

      // Dispatch the thunk
      await store.dispatch(fetchNotesByCourse({ courseId: '123', sessionID: 'test-session' }));

      // Check state updates
      const state = store.getState().notes;

      // First note should have all fields
      expect(state.notesByCourse['123'][0]).toEqual(
        expect.objectContaining({
          noteId: 'N1',
          title: 'Note 1',
          content: 'Content 1',
          courseID: '123',
          courseName: 'Course 1',
          topicID: 'A1',
          topicName: 'Topic A'
        })
      );

      // Second note should have default/generated values for missing fields
      const secondNote = state.notesByCourse['123'][1];
      expect(secondNote).toEqual(
        expect.objectContaining({
          title: 'Note 2',
          content: 'Content 2',
          courseID: '456',
          courseName: 'Unknown Course',
          topicName: 'Topic B'
        })
      );
      // Should have auto-generated a noteId
      expect(secondNote.noteId).toBeDefined();
    });
  });
});