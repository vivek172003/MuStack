import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { BrowserRouter } from 'react-router-dom';
import { toast } from 'react-toastify';
import AllCourses from './AllCoursesTemplate';

// Mock the imports
vi.mock('react-toastify', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('../../../src/assets/AssetsImport', () => ({
  Html: '/src/assets/img/html.png',
  Css: '/src/assets/img/css.png',
  Js: '/src/assets/img/js.png',
  Reactjs: '/src/assets/img/reactjs.png',
  Nestjs: '/src/assets/img/nestjs.png',
  Ts: '/src/assets/img/ts.png',
  Git: '/src/assets/img/git.png',
  Sass: '/src/assets/img/sass.png',
  SQL: '/src/assets/img/sql.png',
  Python: '/src/assets/img/python.png',
  Jest: '/src/assets/img/jest.png',
  TestingLib: '/src/assets/img/testinglib.png',
  FaStar: () => <span data-testid="fa-star">★</span>,
  IoAdd: () => <span data-testid="io-add">+</span>,
  ChevronRight: () => <span data-testid="chevron-right">→</span>,
  MdEdit: () => <span data-testid="md-edit">✏️</span>,
  MdLock: () => <span data-testid="md-lock">🔒</span>,
  MdLockOpen: () => <span data-testid="md-lock-open">🔓</span>,
}));

vi.mock('../../../redux/courseSlice', () => ({
  fetchAdminCourses: vi.fn(),
}));

vi.mock('../../Loader/Loader', () => ({
  default: () => <div data-testid="loader">Loading...</div>,
}));

// Mock fetch
global.fetch = vi.fn();

// Mock environment variables
import.meta.env = {
  VITE_API_COURSES: 'https://api.example.com/courses',
};

const mockCourses = [
  {
    courseID: '1',
    courseName: 'JavaScript',
    courseDescription: 'Learn JavaScript basics',
    avgCourseRating: '4.5',
    isActive: true,
  },
  {
    courseID: '2',
    courseName: 'React Js',
    courseDescription: 'Advanced React concepts',
    avgCourseRating: '4.8',
    isActive: true,
  },
  {
    courseID: '3',
    courseName: 'TypeScript',
    courseDescription: 'TypeScript fundamentals',
    avgCourseRating: '0.0',
    isActive: false,
  },
];

// Mock store creator with improved type checking
const createMockStore = (initialState = {}) => {
  const store = configureStore({
    reducer: {
      auth: (state = initialState.auth || {}) => state,
    },
    preloadedState: initialState,
  });

  store.dispatch = vi.fn().mockImplementation((action) => {
    if (typeof action === 'function') {
      return action(store.dispatch, store.getState);
    }
    return { type: 'MOCKED_ACTION', payload: action };
  });

  return store;
};

// Enhanced render component function with better type handling
const renderComponent = (props = {}, sessionUser = null, customStore = null) => {
  const defaultSessionUser = sessionUser || {
    functions: [
      { functionID: 10 },
      { functionID: 12 },
      { functionID: 13 },
      { functionID: 15 },
    ],
  };

  const sessionStorageMock = {
    getItem: vi.fn().mockImplementation((key) => {
      if (key === 'loggedInUser') {
        return JSON.stringify(defaultSessionUser);
      }
      return null;
    }),
    setItem: vi.fn(),
    clear: vi.fn(),
  };
  
  Object.defineProperty(window, 'sessionStorage', {
    value: sessionStorageMock,
    writable: true,
  });

  const defaultProps = {
    setOpenPanel: vi.fn(),
    setSelectedCourse: vi.fn(),
  };

  const mockInitialState = {
    auth: {
      user: {
        sessionID: 'mock-session-id',
        name: 'Test User',
      },
    },
  };

  const store = customStore || createMockStore(mockInitialState);

  store.dispatch.mockReturnValue({
    unwrap: vi.fn().mockResolvedValue(mockCourses),
  });

  return {
    ...render(
      <Provider store={store}>
        <BrowserRouter>
          <AllCourses {...defaultProps} {...props} />
        </BrowserRouter>
      </Provider>
    ),
    store,
    props: { ...defaultProps, ...props },
    sessionStorageMock,
  };
};

describe('AllCourses Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetch.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('verifies sessionStorage returns correct user with permissions', () => {
    const userWithAllPermissions = {
      functions: [
        { functionID: 10 },
        { functionID: 12 },
        { functionID: 13 },
        { functionID: 15 },
      ],
    };
    
    const { sessionStorageMock } = renderComponent({}, userWithAllPermissions);
    
    expect(sessionStorageMock.getItem('loggedInUser')).toBe(
      JSON.stringify(userWithAllPermissions)
    );
  });

  it('renders loading state initially', () => {
    renderComponent();
    expect(screen.getByTestId('loader')).toBeInTheDocument();
  });

  it('renders courses after loading', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });
    
    expect(screen.getByText('JavaScript')).toBeInTheDocument();
    expect(screen.getByText('React Js')).toBeInTheDocument();
    expect(screen.getByText('TypeScript')).toBeInTheDocument();
  });

  it('displays course information correctly', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });
    
    expect(screen.getByText('JavaScript')).toBeInTheDocument();
    expect(screen.getByText('Learn JavaScript basics')).toBeInTheDocument();
    expect(screen.getByText('4.5')).toBeInTheDocument();
    expect(screen.getByText('Advanced React concepts')).toBeInTheDocument();
    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText('No ratings')).toBeInTheDocument();
  });

  it('displays active/inactive status correctly', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });
    
    expect(screen.getAllByText('Active')).toHaveLength(2);
    expect(screen.getByText('Inactive')).toBeInTheDocument();
  });

  it('shows unauthorized message if user lacks permission ID 15', async () => {
    const userWithoutPermission = {
      functions: [
        { functionID: 10 },
        { functionID: 12 },
        { functionID: 13 },
      ],
    };

    renderComponent({}, userWithoutPermission);

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });
    
    expect(screen.getByText('You are not authorized to view this section.')).toBeInTheDocument();
  });

  it('displays add course button for users with permission ID 10', async () => {
    const userWithAddPermission = {
      functions: [
        { functionID: 10 },
        { functionID: 15 },
      ],
    };

    const { props } = renderComponent({}, userWithAddPermission);

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });
    
    expect(screen.getByText('Add New Course')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Add New Course'));
    expect(props.setOpenPanel).toHaveBeenCalledWith('edit-course');
  });

  it('hides add course button for users without permission ID 10', async () => {
    const userWithoutAddPermission = {
      functions: [{ functionID: 15 }],
    };

    renderComponent({}, userWithoutAddPermission);

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });
    
    expect(screen.queryByText('Add New Course')).not.toBeInTheDocument();
  });

  it('displays edit buttons for users with permission ID 12', async () => {
    const userWithEditPermission = {
      functions: [
        { functionID: 12 },
        { functionID: 15 },
      ],
    };

    renderComponent({}, userWithEditPermission);

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });
    
    const editButtons = screen.getAllByTestId('md-edit');
    expect(editButtons.length).toBe(3); // One for each course
  });

  it('hides edit buttons for users without permission ID 12', async () => {
    const userWithoutEditPermission = {
      functions: [{ functionID: 15 }],
    };

    renderComponent({}, userWithoutEditPermission);

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });
    
    expect(screen.queryByTestId('md-edit')).not.toBeInTheDocument();
  });

  it('calls openupdateCourse when edit button is clicked', async () => {
    const { props } = renderComponent();

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });
    
    const editButtons = screen.getAllByTestId('md-edit');
    expect(editButtons.length).toBe(3);

    fireEvent.click(editButtons[0]);

    expect(props.setSelectedCourse).toHaveBeenCalled();
    expect(props.setOpenPanel).toHaveBeenCalledWith('edit-course');
  });

  it('displays toggle buttons for users with permission ID 13', async () => {
    const userWithTogglePermission = {
      functions: [
        { functionID: 13 },
        { functionID: 15 },
      ],
    };
    
    renderComponent({}, userWithTogglePermission);

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });
    
    // Verify the correct lock icons are displayed
    expect(screen.getAllByTestId('md-lock-open')).toHaveLength(2); // Two active courses
    expect(screen.getAllByTestId('md-lock')).toHaveLength(1); // One inactive course
  });

  it('hides toggle buttons for users without permission ID 13', async () => {
    const userWithoutTogglePermission = {
      functions: [{ functionID: 15 }],
    };

    renderComponent({}, userWithoutTogglePermission);

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });
    
    expect(screen.queryByTestId('md-lock-open')).not.toBeInTheDocument();
    expect(screen.queryByTestId('md-lock')).not.toBeInTheDocument();
  });

  it('opens confirmation modal when toggle active button is clicked', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });

    // Click on the first active course (MdLockOpen button)
    const toggleButtons = screen.getAllByTestId('md-lock-open');
    fireEvent.click(toggleButtons[0]);

    expect(screen.getByText('Deactivate Course')).toBeInTheDocument();
    expect(screen.getByText('Are you sure you want to deactivate this course?')).toBeInTheDocument();
  });

  it('opens confirmation modal when toggle inactive button is clicked', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });

    // Click on the inactive course (MdLock button)
    const toggleButtons = screen.getAllByTestId('md-lock');
    fireEvent.click(toggleButtons[0]);

    expect(screen.getByText('Activate Course')).toBeInTheDocument();
    expect(screen.getByText('Are you sure you want to activate this course?')).toBeInTheDocument();
  });

  it('closes modal when cancel button is clicked', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });

    // Open modal
    const toggleButtons = screen.getAllByTestId('md-lock-open');
    fireEvent.click(toggleButtons[0]);

    expect(screen.getByText('Deactivate Course')).toBeInTheDocument();

    // Close modal
    fireEvent.click(screen.getByText('Cancel'));

    await waitFor(() => {
      expect(screen.queryByText('Deactivate Course')).not.toBeInTheDocument();
    });
  });

  it('calls API and updates state when confirm button is clicked with permission', async () => {
    // Mock successful API response
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Course updated successfully' }),
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });

    // Open modal
    const toggleButtons = screen.getAllByTestId('md-lock-open');
    fireEvent.click(toggleButtons[0]);

    expect(screen.getByText('Deactivate Course')).toBeInTheDocument();

    // Confirm action
    fireEvent.click(screen.getByText('Confirm'));

    await waitFor(() => {
      // Verify API was called with correct parameters
      expect(fetch).toHaveBeenCalledWith(
        'https://api.example.com/courses?courseID=1',
        expect.objectContaining({
          method: 'PATCH',
          headers: expect.objectContaining({
            Authorization: 'Bearer mock-session-id',
          }),
        })
      );
      // Verify success toast was shown
      expect(toast.success).toHaveBeenCalledWith(
        'Course updated successfully',
        expect.any(Object)
      );
    });
  });

  it('shows error when API call fails', async () => {
    // Mock API failure
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Something went wrong' }),
    });

    renderComponent();

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });

    // Open modal
    const toggleButtons = screen.getAllByTestId('md-lock-open');
    fireEvent.click(toggleButtons[0]);

    // Confirm action
    fireEvent.click(screen.getByText('Confirm'));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
      expect(consoleErrorSpy).toHaveBeenCalledWith('API Error:', { error: 'Something went wrong' });
    });

    consoleErrorSpy.mockRestore();
  });

  it('handles toggling by user without permission ID 15', async () => {
    const userWithoutPermission15 = {
      functions: [
        { functionID: 10 },
        { functionID: 12 },
        { functionID: 13 },
      ],
    };

    renderComponent({}, userWithoutPermission15);

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });

    expect(screen.getByText('You are not authorized to view this section.')).toBeInTheDocument();
  });

  it('shows error toast when toggled by user with view permission but without toggle permission', async () => {
    const userWithViewButNoTogglePermission = {
      functions: [
        { functionID: 13 },  // Has toggle UI permission
        { functionID: 15 },  // Has view permission
        // Missing functionID 10 (permission for actually toggling)
      ],
    };

    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ message: 'Course updated successfully' }),
    });

    renderComponent({}, userWithViewButNoTogglePermission);

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });

    // Open modal
    const toggleButtons = screen.getAllByTestId('md-lock-open');
    fireEvent.click(toggleButtons[0]);

    // Confirm action
    fireEvent.click(screen.getByText('Confirm'));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        'You are not authorized to delete courses.',
        expect.any(Object)
      );
    });
  });

  it('handles fetch network errors gracefully', async () => {
    fetch.mockRejectedValueOnce(new Error('Network error'));

    renderComponent();

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });

    // Open modal
    const toggleButtons = screen.getAllByTestId('md-lock-open');
    fireEvent.click(toggleButtons[0]);

    // Confirm action
    fireEvent.click(screen.getByText('Confirm'));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        'An unexpected error occurred.',
        expect.any(Object)
      );
    });
  });

  it('handles missing session ID gracefully', async () => {
    const storeWithoutSessionID = createMockStore({
      auth: {
        user: {}, // Missing sessionID
      },
    });

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    
    renderComponent({}, null, storeWithoutSessionID);

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });

    expect(consoleErrorSpy).toHaveBeenCalledWith('User session is missing');
    expect(screen.queryByText('JavaScript')).not.toBeInTheDocument();
    
    consoleErrorSpy.mockRestore();
  });

  it('handles course images correctly', async () => {
    const coursesWithUnknownImage = [...mockCourses, {
      courseID: '4',
      courseName: 'Unknown Course',
      courseDescription: 'This course has no matching image',
      avgCourseRating: '3.9',
      isActive: true,
    }];

    const store = createMockStore({
      auth: {
        user: {
          sessionID: 'mock-session-id',
          name: 'Test User',
        },
      },
    });

    store.dispatch.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue(coursesWithUnknownImage),
    });

    render(
      <Provider store={store}>
        <BrowserRouter>
          <AllCourses 
            setOpenPanel={vi.fn()} 
            setSelectedCourse={vi.fn()}
          />
        </BrowserRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });

    // JavaScript course should use the Js image from assets
    const jsImages = document.querySelectorAll('img');
    const jsImage = Array.from(jsImages).find(img => 
      img.closest('div')?.parentElement?.textContent?.includes('JavaScript'));
    
    expect(jsImage).toBeTruthy();
    expect(jsImage.src).toContain('/src/assets/img/js.png');

    // Unknown course should use the placeholder
    const unknownImage = Array.from(jsImages).find(img => 
      img.closest('div')?.parentElement?.textContent?.includes('Unknown Course'));
    
    expect(unknownImage).toBeTruthy();
    expect(unknownImage.src).toContain('placeholder');
  });

  it('verifies course links have correct paths', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });

    const exploreLinks = screen.getAllByText('Explore');
    expect(exploreLinks[0].closest('a')).toHaveAttribute('href', '/course/coursepage?Course_id=1');
    expect(exploreLinks[1].closest('a')).toHaveAttribute('href', '/course/coursepage?Course_id=2');
    expect(exploreLinks[2].closest('a')).toHaveAttribute('href', '/course/coursepage?Course_id=3');
  });

  it('formats ratings correctly including zero ratings', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });

    expect(screen.getByText('4.5')).toBeInTheDocument();
    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText('No ratings')).toBeInTheDocument();
  });

  it('handles async error in course fetching', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    
    const errorStore = createMockStore({
      auth: {
        user: {
          sessionID: 'mock-session-id',
        },
      },
    });

    const fetchError = new Error('Failed to fetch courses');
    errorStore.dispatch.mockReturnValue({
      unwrap: vi.fn().mockRejectedValue(fetchError),
    });

    renderComponent({}, null, errorStore);

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });

    expect(consoleErrorSpy).toHaveBeenCalledWith('Error fetching courses:', fetchError);
    
    consoleErrorSpy.mockRestore();
  });

  it('renders ConfirmModal correctly with all props', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.queryByTestId('loader')).not.toBeInTheDocument();
    });

    // Modal should not be visible initially
    expect(screen.queryByText('Deactivate Course')).not.toBeInTheDocument();

    // Open modal
    const toggleButtons = screen.getAllByTestId('md-lock-open');
    fireEvent.click(toggleButtons[0]);

    // Verify modal renders with correct props
    expect(screen.getByText('Deactivate Course')).toBeInTheDocument();
    expect(screen.getByText('Are you sure you want to deactivate this course?')).toBeInTheDocument();
    expect(screen.getByText('Cancel')).toBeInTheDocument();
    expect(screen.getByText('Confirm')).toBeInTheDocument();
  });

  it('sets selectedCourse to empty string on initial load', async () => {
    const setSelectedCourseMock = vi.fn();
    renderComponent({ setSelectedCourse: setSelectedCourseMock });

    await waitFor(() => {
      expect(setSelectedCourseMock).toHaveBeenCalledWith("");
    });
  });
});