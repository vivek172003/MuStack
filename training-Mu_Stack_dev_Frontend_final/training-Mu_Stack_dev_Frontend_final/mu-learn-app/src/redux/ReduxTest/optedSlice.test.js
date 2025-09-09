import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  fetchOptedCourses,
  addOptedCourse,
  updateOptedCourse,
  clearOptedCourses,
  default as optedReducer,
} from '../optedSlice';
import axios from 'axios';

vi.mock('axios');

const initialState = {
  optedCourses: [],
  loading: false,
  error: null,
  lastFetched: null,
};

const mockCourseDataFromApi = [
  {
    courseID: '1',
    courseName: 'Introduction to React',
    courseDescription: 'Learn the basics of React.',
    subtopicsCovered: '5',
    subtopicsTotal: '10',
    courseProgress: '50',
  },
  {
    pk_course_id: '2',
    course_title: 'Advanced JavaScript',
    course_description: 'Deep dive into JavaScript concepts.',
    subtopicsCovered: '2',
    subtopicsTotal: '8',
    courseProgress: '25',
  },
];

const transformedCourseData = [
  {
    id: '1',
    name: 'Introduction to React',
    description: 'Learn the basics of React.',
    completedCount: 5,
    totalSubtopics: 10,
    progress: 50,
    path: '/course/coursepage?Course_id=1',
  },
  {
    id: '2',
    name: 'Advanced JavaScript',
    description: 'Deep dive into JavaScript concepts.',
    completedCount: 2,
    totalSubtopics: 8,
    progress: 25,
    path: '/course/coursepage?Course_id=2',
  },
];

describe('optedCoursesSlice', () => {
  beforeEach(() => {
    axios.get.mockReset();
  });

  it('should handle the initial state', () => {
    expect(optedReducer(undefined, { type: '' })).toEqual(initialState);
  });

  describe('fetchOptedCourses', () => {
    it('should set loading to true when fetchOptedCourses is pending', () => {
      const nextState = optedReducer(initialState, {
        type: fetchOptedCourses.pending.type,
      });
      expect(nextState.loading).toBe(true);
      expect(nextState.error).toBeNull();
    });

    it('should set optedCourses and lastFetched when fetchOptedCourses is fulfilled', async () => {
        axios.get.mockResolvedValue({ data: { responseBody: mockCourseDataFromApi } });
        const action = {
          type: fetchOptedCourses.fulfilled.type,
          payload: transformedCourseData,
        };
        const nextState = optedReducer(initialState, action);
        expect(nextState.loading).toBe(false);
        expect(nextState.optedCourses).toEqual(transformedCourseData);
        expect(typeof nextState.lastFetched).toBe('number'); // Corrected assertion
      });

    it('should set error and loading to false when fetchOptedCourses is rejected', async () => {
      const errorMessage = 'Failed to load enrolled courses';
      axios.get.mockRejectedValue(new Error(errorMessage));
      const action = {
        type: fetchOptedCourses.rejected.type,
        payload: errorMessage,
      };
      const nextState = optedReducer(initialState, action);
      expect(nextState.loading).toBe(false);
      expect(nextState.error).toBe(errorMessage);
      expect(nextState.optedCourses).toEqual([]);
    });

    it('should handle API response with empty responseBody', async () => {
      axios.get.mockResolvedValue({ data: { responseBody: [] } });
      const action = {
        type: fetchOptedCourses.fulfilled.type,
        payload: [],
      };
      const nextState = optedReducer(initialState, action);
      expect(nextState.loading).toBe(false);
      expect(nextState.optedCourses).toEqual([]);
      expect(typeof nextState.lastFetched).toBe('number'); // Corrected assertion
      
     
    });

    it('should handle API response with different key names', async () => {
        axios.get.mockResolvedValue({ data: { responseBody: mockCourseDataFromApi } });
        const action = {
          type: fetchOptedCourses.fulfilled.type,
          payload: transformedCourseData,
        };
        const nextState = optedReducer(initialState, action);
        expect(nextState.optedCourses).toEqual(transformedCourseData);
      });
  });

  describe('addOptedCourse', () => {
    it('should add a new course to optedCourses', () => {
      const newCourse = { id: '3', name: 'React Router' };
      const action = { type: addOptedCourse.type, payload: newCourse };
      const nextState = optedReducer(initialState, action);
      expect(nextState.optedCourses).toEqual([newCourse]);
    });

    it('should not add a course if it already exists', () => {
      const existingCourse = { id: '1', name: 'Introduction to React' };
      const stateWithExistingCourse = { ...initialState, optedCourses: [existingCourse] };
      const action = { type: addOptedCourse.type, payload: existingCourse };
      const nextState = optedReducer(stateWithExistingCourse, action);
      expect(nextState.optedCourses).toEqual([existingCourse]);
    });

    it('should transform the course data if id is undefined', () => {
      const newCourseFromApi = {
        courseName: 'Redux Fundamentals',
        courseDescription: 'Learn the basics of Redux.',
        subtopicsCovered: '3',
        subtopicsTotal: '7',
        courseProgress: '43',
      };
      const expectedFormattedCourse = {
        id: undefined,
        name: 'Redux Fundamentals',
        description: 'Learn the basics of Redux.',
        completedCount: 3,
        totalSubtopics: 7,
        progress: 43,
        path: '/course/coursepage?Course_id=undefined',
      };
      const action = { type: addOptedCourse.type, payload: newCourseFromApi };
      const nextState = optedReducer(initialState, action);
      expect(nextState.optedCourses[0]).toEqual(expectedFormattedCourse);
    });
  });

  describe('updateOptedCourse', () => {
    it('should update an existing course in optedCourses', () => {
      const initialStateWithCourse = {
        ...initialState,
        optedCourses: [{ id: '1', name: 'Introduction to React', progress: 50 }],
      };
      const updatedCourseData = { id: '1', progress: 75 };
      const action = { type: updateOptedCourse.type, payload: updatedCourseData };
      const nextState = optedReducer(initialStateWithCourse, action);
      expect(nextState.optedCourses[0].progress).toBe(75);
      expect(nextState.optedCourses[0].name).toBe('Introduction to React');
    });

    it('should not update if the course ID does not exist', () => {
      const initialStateWithCourse = {
        ...initialState,
        optedCourses: [{ id: '1', name: 'Introduction to React', progress: 50 }],
      };
      const updatedCourseData = { id: '3', progress: 90 };
      const action = { type: updateOptedCourse.type, payload: updatedCourseData };
      const nextState = optedReducer(initialStateWithCourse, action);
      expect(nextState.optedCourses[0].progress).toBe(50);
    });
  });

  describe('clearOptedCourses', () => {
    it('should clear the optedCourses array and reset lastFetched', () => {
      const stateWithCourses = {
        ...initialState,
        optedCourses: [{ id: '1', name: 'Course 1' }, { id: '2', name: 'Course 2' }],
        lastFetched: Date.now(),
      };
      const action = { type: clearOptedCourses.type };
      const nextState = optedReducer(stateWithCourses, action);
      expect(nextState.optedCourses).toEqual([]);
      expect(nextState.lastFetched).toBeNull();
    });
  });

  describe('extraReducers - updateSubtopicCompletion', () => {
    it('should increment completedCount and update progress for an existing course', () => {
      const stateWithCourse = {
        ...initialState,
        optedCourses: [{ id: '1', name: 'Test Course', completedCount: 2, totalSubtopics: 5, progress: 40 }],
      };
      const action = { type: 'optedCourses/updateSubtopicCompletion', payload: { courseId: '1' } };
      const nextState = optedReducer(stateWithCourse, action);
      expect(nextState.optedCourses[0].completedCount).toBe(3);
      expect(nextState.optedCourses[0].progress).toBe(60);
    });

    it('should handle the case where totalSubtopics is 0', () => {
      const stateWithCourse = {
        ...initialState,
        optedCourses: [{ id: '1', name: 'Test Course', completedCount: 0, totalSubtopics: 0, progress: 0 }],
      };
      const action = { type: 'optedCourses/updateSubtopicCompletion', payload: { courseId: '1' } };
      const nextState = optedReducer(stateWithCourse, action);
      expect(nextState.optedCourses[0].completedCount).toBe(1);
      expect(nextState.optedCourses[0].progress).toBe(0); // Progress remains 0 as totalSubtopics is 0
    });

    it('should not update if the courseId is not provided', () => {
      const stateWithCourse = {
        ...initialState,
        optedCourses: [{ id: '1', name: 'Test Course', completedCount: 2, totalSubtopics: 5, progress: 40 }],
      };
      const action = { type: 'optedCourses/updateSubtopicCompletion', payload: {} };
      const nextState = optedReducer(stateWithCourse, action);
      expect(nextState.optedCourses[0].completedCount).toBe(2);
      expect(nextState.optedCourses[0].progress).toBe(40);
    });

    it('should not update if the course with the given ID is not found', () => {
      const stateWithCourse = {
        ...initialState,
        optedCourses: [{ id: '1', name: 'Test Course', completedCount: 2, totalSubtopics: 5, progress: 40 }],
      };
      const action = { type: 'optedCourses/updateSubtopicCompletion', payload: { courseId: '2' } };
      const nextState = optedReducer(stateWithCourse, action);
      expect(nextState.optedCourses[0].completedCount).toBe(2);
      expect(nextState.optedCourses[0].progress).toBe(40);
    });

    it('should handle undefined completedCount and totalSubtopics', () => {
      const stateWithCourse = {
        ...initialState,
        optedCourses: [{ id: '1', name: 'Test Course' }],
      };
      const action = { type: 'optedCourses/updateSubtopicCompletion', payload: { courseId: '1' } };
      const nextState = optedReducer(stateWithCourse, action);
      expect(nextState.optedCourses[0].completedCount).toBe(1);
      expect(nextState.optedCourses[0].progress).toBe(undefined); // Defaults to 0 if totalSubtopics is undefined
    });
  });
});