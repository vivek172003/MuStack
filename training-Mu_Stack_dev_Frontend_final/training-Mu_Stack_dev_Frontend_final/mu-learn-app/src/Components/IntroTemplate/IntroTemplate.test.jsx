import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import IntroTemplate from './IntroTemplate';

// Mock the Router
const mockUseLocation = vi.fn();
vi.mock('react-router-dom', () => ({
  useLocation: () => mockUseLocation()
}));

// Mock Loader component
vi.mock('../Loader/Loader', () => ({
  default: () => <div data-testid="loader">Loading...</div>
}));

// Mock Redux store and reducers
const createMockStore = (initialState) => {
  return configureStore({
    reducer: {
      courses: (state = initialState.courses, action) => {
        switch (action.type) {
          case 'courses/setSelectedCourse':
            return { ...state, selectedCourse: action.payload };
          case 'courses/setEnrollmentStatus':
            return { ...state, isEnrolled: action.payload.status1 };
          case 'courses/fetchCourseDetails/fulfilled':
            return { ...state, selectedCourse: action.payload };
          default:
            return state;
        }
      },
      auth: (state = initialState.auth) => state,
      opted: (state = initialState.opted, action) => {
        switch (action.type) {
          case 'optedCourses/addOptedCourse':
            return {
              ...state,
              optedCourses: [...state.optedCourses, action.payload],
            };
          default:
            return state;
        }
      },
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware({
      thunk: {
        extraArgument: {
          dispatch: (action) => mockStore.dispatch(action),
          getState: () => mockStore.getState(),
        },
      },
    }),
  });
};

// Mock API service
vi.mock('./IntroTemplateAPIcalls', () => ({
  default: {
    enrollInCourse: vi.fn(),
  },
}));

// Import the API service for manual mocking
import introTemplateService from './IntroTemplateAPIcalls';

// Setup mock sessionStorage
const mockSessionStorage = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => {
      store[key] = value;
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, 'sessionStorage', {
  value: mockSessionStorage,
});

// Sample course data
const createSampleCourse = (isEnrolled = false) => ({
  courseID: '123',
  courseName: 'Test Course',
  courseDescription: 'This is a test course',
  courseDuration: { duration: '2', metrics: 'hours' },
  isEnrolled: isEnrolled,
  courseOverview: [
    {
      id: '1',
      heading: 'Introduction',
      content: ['Learn basics', 'Understand principles'],
    },
    {
      id: '2',
      heading: 'Advanced Topics',
      content: ['Deep dive into concepts', 'Real-world examples'],
    },
  ],
});

describe('IntroTemplate Component', () => {
  let mockStore;

  beforeEach(() => {
    vi.clearAllMocks();
    mockSessionStorage.clear();
    // Default mock for useLocation
    mockUseLocation.mockReturnValue({
      search: '?Course_id=123',
    });
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it('should render loading state initially', () => {
    mockStore = createMockStore({
      courses: { selectedCourse: null, isEnrolled: false, loading: true },
      auth: { user: { sessionID: 'mockSessionId' } },
      opted: { optedCourses: [] },
    });

    render(
      <Provider store={mockStore}>
        <IntroTemplate />
      </Provider>
    );

    expect(screen.getByTestId('loader')).toBeInTheDocument();
  });

  it('should render unauthorized access when user lacks permission', async () => {
    mockStore = createMockStore({
      courses: { selectedCourse: null, isEnrolled: false, loading: false },
      auth: { user: { sessionID: 'mockSessionId' } },
      opted: { optedCourses: [] },
    });

    // Mock fetchCourseDetails to resolve with null (simulating no permission)
    mockStore.dispatch = vi.fn().mockImplementation((action) => {
      if (typeof action === 'function') {
        return Promise.resolve({
          unwrap: () => Promise.resolve(null)
        });
      }
      return action;
    });

    render(
      <Provider store={mockStore}>
        <IntroTemplate />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByText('Unauthorized Access')).toBeInTheDocument();
    });
  });

  it('should render course details correctly when user has view permission', async () => {
    const sampleCourse = createSampleCourse();
    
    mockStore = createMockStore({
      courses: { 
        selectedCourse: sampleCourse, 
        isEnrolled: false,
        loading: false,
      },
      auth: { 
        user: { 
          sessionID: 'mockSessionId'
        } 
      },
      opted: { optedCourses: [] },
    });

    // Set up a mock sessionStorage for loggedInUser
    mockSessionStorage.setItem('loggedInUser', JSON.stringify({
      functions: [{ functionID: 37 }]
    }));

    // Mock the fetchCourseDetails action to resolve with course data
    mockStore.dispatch = vi.fn().mockImplementation((action) => {
      if (typeof action === 'function') {
        // Simulate successful API call and unwrap method
        return Promise.resolve({
          unwrap: () => Promise.resolve(sampleCourse)
        });
      }
      return action;
    });

    render(
      <Provider store={mockStore}>
        <IntroTemplate />
      </Provider>
    );

    await waitFor(() => {
      // Use a more flexible approach to find the course name
      expect(screen.getByText('Intro to')).toBeInTheDocument();
      expect(screen.getByText('Test Course')).toBeInTheDocument();
      expect(screen.getByText('Duration: 2 hours')).toBeInTheDocument();
      expect(screen.getByText('You are not enrolled in this course')).toBeInTheDocument();
    });
  });

  it('should render enrolled status correctly', async () => {
    const enrolledCourse = createSampleCourse(true);
    
    mockStore = createMockStore({
      courses: { 
        selectedCourse: enrolledCourse,
        isEnrolled: true,
        loading: false,
      },
      auth: { 
        user: { 
          sessionID: 'mockSessionId'
        } 
      },
      opted: { optedCourses: [] },
    });

    // Set up a mock sessionStorage for loggedInUser
    mockSessionStorage.setItem('loggedInUser', JSON.stringify({
      functions: [{ functionID: 37 }]
    }));

    render(
      <Provider store={mockStore}>
        <IntroTemplate />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByText('✓ You are enrolled in this course')).toBeInTheDocument();
      expect(screen.getByText('You have full access to all course materials and features.')).toBeInTheDocument();
    });
  });

  it('should show enroll button when not enrolled and has permission', async () => {
    const sampleCourse = createSampleCourse(false);
    
    mockStore = createMockStore({
      courses: { 
        selectedCourse: sampleCourse, 
        isEnrolled: false,
        loading: false,
      },
      auth: { 
        user: { 
          sessionID: 'mockSessionId'
        } 
      },
      opted: { optedCourses: [] },
    });

    // Set up a mock sessionStorage for loggedInUser
    mockSessionStorage.setItem('loggedInUser', JSON.stringify({
      functions: [{ functionID: 37 }, { functionID: 19 }]
    }));

    render(
      <Provider store={mockStore}>
        <IntroTemplate />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByText('Enroll in Course')).toBeInTheDocument();
    });
  });

  it('should not show enroll button when already enrolled', async () => {
    const enrolledCourse = createSampleCourse(true);
    
    mockStore = createMockStore({
      courses: { 
        selectedCourse: enrolledCourse, 
        isEnrolled: true,
        loading: false,
      },
      auth: { 
        user: { 
          sessionID: 'mockSessionId'
        } 
      },
      opted: { optedCourses: [] },
    });

    // Set up a mock sessionStorage for loggedInUser
    mockSessionStorage.setItem('loggedInUser', JSON.stringify({
      functions: [{ functionID: 37 }, { functionID: 19 }]
    }));

    render(
      <Provider store={mockStore}>
        <IntroTemplate />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.queryByText('Enroll in Course')).not.toBeInTheDocument();
    });
  });

  it('should not show enroll button when not having Panel11 permission', async () => {
    const sampleCourse = createSampleCourse(false);
    
    mockStore = createMockStore({
      courses: { 
        selectedCourse: sampleCourse, 
        isEnrolled: false,
        loading: false,
      },
      auth: { 
        user: { 
          sessionID: 'mockSessionId'
        } 
      },
      opted: { optedCourses: [] },
    });

    // Set up a mock sessionStorage for loggedInUser
    mockSessionStorage.setItem('loggedInUser', JSON.stringify({
      functions: [{ functionID: 37 }]
    }));

    render(
      <Provider store={mockStore}>
        <IntroTemplate />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.queryByText('Enroll in Course')).not.toBeInTheDocument();
    });
  });

  it('should handle enrollment successfully', async () => {
    const sampleCourse = createSampleCourse(false);
    
    mockStore = createMockStore({
      courses: { 
        selectedCourse: sampleCourse, 
        isEnrolled: false,
        loading: false,
      },
      auth: { 
        user: { 
          sessionID: 'mockSessionId'
        } 
      },
      opted: { optedCourses: [] },
    });

    // Set up mock sessionStorage
    mockSessionStorage.setItem('loggedInUser', JSON.stringify({
      functions: [{ functionID: 37 }, { functionID: 19 }]
    }));

    // Mock the API response for enrollment
    introTemplateService.enrollInCourse.mockResolvedValue({
      success: true,
      courseID: '123',
      data: {
        subtopicsTotal: 10,
        subtopicsCovered: 2,
        courseProgress: 20
      }
    });

    // Spy on store dispatches
    const dispatchSpy = vi.spyOn(mockStore, 'dispatch');

    render(
      <Provider store={mockStore}>
        <IntroTemplate />
      </Provider>
    );

    // Find and click the enroll button
    const enrollButton = await screen.findByText('Enroll in Course');
    fireEvent.click(enrollButton);

    await waitFor(() => {
      // Verify API was called
      expect(introTemplateService.enrollInCourse).toHaveBeenCalledWith('123', 'mockSessionId');
      
      // Check if Redux actions were dispatched
      // 1. setEnrollmentStatus action
      expect(dispatchSpy).toHaveBeenCalledWith(expect.objectContaining({
        type: 'courses/setEnrollmentStatus',
        payload: expect.objectContaining({
          courseID: '123',
          status1: true
        })
      }));
      
      // 2. addOptedCourse action
      expect(dispatchSpy).toHaveBeenCalledWith(expect.objectContaining({
        type: 'optedCourses/addOptedCourse',
        payload: expect.objectContaining({
          id: '123',
          name: 'Test Course'
        })
      }));
    });
  });

  it('should handle enrollment failure', async () => {
    const sampleCourse = createSampleCourse(false);
    
    mockStore = createMockStore({
      courses: { 
        selectedCourse: sampleCourse, 
        isEnrolled: false,
        loading: false,
      },
      auth: { 
        user: { 
          sessionID: 'mockSessionId'
        } 
      },
      opted: { optedCourses: [] },
    });

    // Set up mock sessionStorage
    mockSessionStorage.setItem('loggedInUser', JSON.stringify({
      functions: [{ functionID: 37 }, { functionID: 19 }]
    }));

    // Mock API failure response
    introTemplateService.enrollInCourse.mockResolvedValue({
      success: false,
      error: 'Enrollment failed'
    });

    // Spy on store dispatches
    const dispatchSpy = vi.spyOn(mockStore, 'dispatch');

    render(
      <Provider store={mockStore}>
        <IntroTemplate />
      </Provider>
    );

    // Find and click the enroll button
    const enrollButton = await screen.findByText('Enroll in Course');
    fireEvent.click(enrollButton);

    await waitFor(() => {
      // Verify API was called
      expect(introTemplateService.enrollInCourse).toHaveBeenCalledWith('123', 'mockSessionId');
      
      // Should set enrollment status to true initially
      expect(dispatchSpy).toHaveBeenCalledWith(expect.objectContaining({
        type: 'courses/setEnrollmentStatus',
        payload: expect.objectContaining({
          courseID: '123',
          status1: true
        })
      }));
      
      // Then revert it to false on failure
      expect(dispatchSpy).toHaveBeenCalledWith(expect.objectContaining({
        type: 'courses/setEnrollmentStatus',
        payload: expect.objectContaining({
          courseID: '123',
          status1: false
        })
      }));
    });
  });

  it('should handle API exceptions during enrollment', async () => {
    const sampleCourse = createSampleCourse(false);
    
    mockStore = createMockStore({
      courses: { 
        selectedCourse: sampleCourse, 
        isEnrolled: false,
        loading: false,
      },
      auth: { 
        user: { 
          sessionID: 'mockSessionId'
        } 
      },
      opted: { optedCourses: [] },
    });

    // Set up mock sessionStorage
    mockSessionStorage.setItem('loggedInUser', JSON.stringify({
      functions: [{ functionID: 37 }, { functionID: 19 }]
    }));

    // Mock API throwing an exception
    introTemplateService.enrollInCourse.mockRejectedValue(new Error('Network error'));

    // Spy on store dispatches
    const dispatchSpy = vi.spyOn(mockStore, 'dispatch');
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <Provider store={mockStore}>
        <IntroTemplate />
      </Provider>
    );

    // Find and click the enroll button
    const enrollButton = await screen.findByText('Enroll in Course');
    fireEvent.click(enrollButton);

    await waitFor(() => {
      // Verify API was called
      expect(introTemplateService.enrollInCourse).toHaveBeenCalledWith('123', 'mockSessionId');
      
      // Should set enrollment status to true initially
      expect(dispatchSpy).toHaveBeenCalledWith(expect.objectContaining({
        type: 'courses/setEnrollmentStatus',
        payload: expect.objectContaining({
          courseID: '123',
          status1: true
        })
      }));
      
      // Then revert it to false on exception
      expect(dispatchSpy).toHaveBeenCalledWith(expect.objectContaining({
        type: 'courses/setEnrollmentStatus',
        payload: expect.objectContaining({
          courseID: '123',
          status1: false
        })
      }));
      
      // Should log the error
      expect(consoleSpy).toHaveBeenCalledWith('Enrollment error:', expect.any(Error));
    });
    
    consoleSpy.mockRestore();
  });

  it('should render "No course content available" when course has no overview', async () => {
    const courseWithNoOverview = {
      ...createSampleCourse(),
      courseOverview: []
    };
    
    mockStore = createMockStore({
      courses: { 
        selectedCourse: courseWithNoOverview, 
        isEnrolled: false,
        loading: false,
      },
      auth: { 
        user: { 
          sessionID: 'mockSessionId'
        } 
      },
      opted: { optedCourses: [] },
    });

    // Set up mock sessionStorage
    mockSessionStorage.setItem('loggedInUser', JSON.stringify({
      functions: [{ functionID: 37 }]
    }));

    render(
      <Provider store={mockStore}>
        <IntroTemplate />
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByText('No course content available.')).toBeInTheDocument();
    });
  });

  it('should handle missing course ID in URL', async () => {
    // Override the useLocation mock for this specific test
    mockUseLocation.mockReturnValueOnce({
      search: '' // Empty search params, no Course_id
    });
    
    mockStore = createMockStore({
      courses: { 
        selectedCourse: null, 
        isEnrolled: false,
        loading: false,
      },
      auth: { 
        user: { 
          sessionID: 'mockSessionId'
        } 
      },
      opted: { optedCourses: [] },
    });

    // Spy on store dispatch
    const dispatchSpy = vi.spyOn(mockStore, 'dispatch');

    render(
      <Provider store={mockStore}>
        <IntroTemplate />
      </Provider>
    );

    await waitFor(() => {
      // Should not attempt to fetch course details without a courseID
      expect(dispatchSpy).not.toHaveBeenCalledWith(expect.objectContaining({
        type: 'courses/fetchCourseDetails'
      }));
      
      // Should show unauthorized access
      expect(screen.getByText('Unauthorized Access')).toBeInTheDocument();
    });
  });

  it('should handle missing user in session', async () => {
    mockStore = createMockStore({
      courses: { 
        selectedCourse: null, 
        isEnrolled: false,
        loading: false,
      },
      auth: { 
        user: null  // No user in state
      },
      opted: { optedCourses: [] },
    });

    // Spy on store dispatch
    const dispatchSpy = vi.spyOn(mockStore, 'dispatch');

    render(
      <Provider store={mockStore}>
        <IntroTemplate />
      </Provider>
    );

    await waitFor(() => {
      // Should not attempt to fetch course details without a user
      expect(dispatchSpy).not.toHaveBeenCalledWith(expect.objectContaining({
        type: 'courses/fetchCourseDetails'
      }));
      
      // Should show unauthorized access
      expect(screen.getByText('Unauthorized Access')).toBeInTheDocument();
    });
  });
});