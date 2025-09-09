import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import FilterNotesByCourse from './FilterNotesByCourse';
import * as reactRedux from 'react-redux';
import * as courseSlice from '../../redux/courseSlice';

// Mock the redux hooks
vi.mock('react-redux', async () => {
  const actual = await vi.importActual('react-redux');
  return {
    ...actual,
    useDispatch: vi.fn(),
    useSelector: vi.fn(),
  };
});

// Mock the redux slice
vi.mock('../../redux/courseSlice', () => ({
  fetchCourses: vi.fn(() => ({ type: 'fetchCourses' })),
}));

// Mock the assets import
vi.mock('../../assets/AssetsImport', () => ({
  FaAngleDown: () => <div data-testid="angle-down-icon" />,
}));

describe('FilterNotesByCourse Component', () => {
  const mockDispatch = vi.fn();
  const mockOnCourseSelect = vi.fn();
  let mockCourses;

  beforeEach(() => {
    mockCourses = [
      { courseID: '1', courseName: 'React Basics' },
      { courseID: '2', courseName: 'Advanced JavaScript' },
      { courseID: '3', courseName: 'Node.js Fundamentals' },
    ];

    // Set up the mock dispatch to return mock courses
    mockDispatch.mockImplementation(() => ({
      unwrap: () => Promise.resolve(mockCourses),
    }));
    reactRedux.useDispatch.mockReturnValue(mockDispatch);

    // Default mock state
    reactRedux.useSelector.mockImplementation((selector) => {
      const state = {
        auth: { user: { sessionID: 'mock-session-id' } },
        courses: { selectedCourse: null },
      };
      return selector(state);
    });

    // Reset mocks
    mockOnCourseSelect.mockClear();
    mockDispatch.mockClear();
    courseSlice.fetchCourses.mockClear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders the component with loading state initially', async () => {
    // Simulate a pending promise to keep in loading state
    mockDispatch.mockReturnValue({ unwrap: () => new Promise(() => {}) });

    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('shows the dropdown when clicking the button', async () => {
    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    // Wait for initial data load
    await waitFor(() => {
      expect(screen.getByText('React Basics')).toBeInTheDocument();
    });

    // Open dropdown
    fireEvent.click(screen.getByText('React Basics'));

    // Verify dropdown options appear
    expect(screen.getByText('Advanced JavaScript')).toBeVisible();
    expect(screen.getByText('Node.js Fundamentals')).toBeVisible();
  });

  it('selects a course when clicking on it in the dropdown', async () => {
    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    // Wait for button to be available
    await waitFor(() => {
      expect(screen.getByText('React Basics')).toBeInTheDocument();
    });

    // Open dropdown
    fireEvent.click(screen.getByText('React Basics'));

    // Select a course
    fireEvent.click(screen.getByText('Advanced JavaScript'));

    // Verify callback was called with the correct courseID
    expect(mockOnCourseSelect).toHaveBeenCalledWith('2');
    expect(screen.getByText('Advanced JavaScript')).toBeInTheDocument();
  });

  it('loads courses on component mount', async () => {
    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    // Verify dispatch was called to fetch courses
    expect(mockDispatch).toHaveBeenCalled();
    expect(courseSlice.fetchCourses).toHaveBeenCalledWith('mock-session-id');

    // Wait for initial course selection
    await waitFor(() => {
      expect(screen.getByText('React Basics')).toBeInTheDocument();
    });

    // Open dropdown to verify courses were loaded
    fireEvent.click(screen.getByText('React Basics'));
    expect(screen.getByText('Advanced JavaScript')).toBeVisible();
  });

  it('handles error when loading courses', async () => {
    // Simulate error when fetching courses
    mockDispatch.mockReturnValue({
      unwrap: () => Promise.reject(new Error('Failed to fetch courses')),
    });

    // Spy on console.error
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Error loading courses:', expect.any(Error));
      expect(screen.getByText('Select Course')).toBeInTheDocument();
    });

    consoleSpy.mockRestore();
  });

 

  it('uses selected course from store if available', async () => {
    // Simulate having a selected course in the store
    reactRedux.useSelector.mockImplementation((selector) => {
      const state = {
        auth: { user: { sessionID: 'mock-session-id' } },
        courses: { selectedCourse: { courseID: '2', courseName: 'Advanced JavaScript' } },
      };
      return selector(state);
    });

    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    // Wait for component to process the store value
    await waitFor(() => {
      expect(screen.getByText('Advanced JavaScript')).toBeInTheDocument();
    });

    // Verify onCourseSelect was called with the store's course
    expect(mockOnCourseSelect).toHaveBeenCalledWith('2');
  });

  it('handles case when selectedCourse changes from outside the component', async () => {
    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    // Verify initial render
    await waitFor(() => {
      expect(screen.getByText('React Basics')).toBeInTheDocument();
    });

    // Simulate store update with a different selected course
    reactRedux.useSelector.mockImplementation((selector) => {
      const state = {
        auth: { user: { sessionID: 'mock-session-id' } },
        courses: { selectedCourse: { courseID: '3', courseName: 'Node.js Fundamentals' } },
      };
      return selector(state);
    });

    // Force re-render
    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    // Verify the button shows the updated course
    await waitFor(() => {
      expect(screen.getByText('Node.js Fundamentals')).toBeInTheDocument();
    });

    expect(mockOnCourseSelect).toHaveBeenCalledWith('3');
  });

  it('handles case when there are no courses available', async () => {
    // Empty courses array
    mockDispatch.mockReturnValue({ unwrap: () => Promise.resolve([]) });

    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    await waitFor(() => {
      expect(screen.getByText('Select Course')).toBeInTheDocument();
      expect(mockOnCourseSelect).not.toHaveBeenCalled();
    });

    // Click dropdown and verify it's empty
    fireEvent.click(screen.getByText('Select Course'));
    expect(screen.queryByText('React Basics')).not.toBeInTheDocument();
  });

  it('handles case with null returned from API', async () => {
    // API returns null instead of an array
    mockDispatch.mockReturnValue({ unwrap: () => Promise.resolve(null) });

    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    await waitFor(() => {
      expect(screen.getByText('Select Course')).toBeInTheDocument();
      expect(mockOnCourseSelect).not.toHaveBeenCalled();
    });
  });

  it('properly updates UI when dropdown is toggled', async () => {
    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    await waitFor(() => {
      expect(screen.getByText('React Basics')).toBeInTheDocument();
    });

    const button = screen.getByText('React Basics');
    const icon = screen.getByTestId('angle-down-icon');

    // Verify icon doesn't have rotate-180 class initially
    expect(icon.parentElement).not.toHaveClass('rotate-180');

    // Open dropdown
    fireEvent.click(button);

    // Verify icon has rotate-180 class when open
    expect(icon.parentElement).toHaveClass('rotate-180');

    // Close dropdown by selecting a course
    fireEvent.click(screen.getByText('Advanced JavaScript'));

    // Verify icon doesn't have rotate-180 class when closed
    expect(icon.parentElement).not.toHaveClass('rotate-180');
  });

  it('handles session ID not available', async () => {
    // Simulate no sessionID
    reactRedux.useSelector.mockImplementation((selector) => {
      const state = {
        auth: { user: null },
        courses: { selectedCourse: null },
      };
      return selector(state);
    });

    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    // Verify courses are still attempted to be fetched
    expect(mockDispatch).toHaveBeenCalled();
    expect(courseSlice.fetchCourses).toHaveBeenCalledWith(undefined);

    await waitFor(() => {
      expect(screen.getByText('React Basics')).toBeInTheDocument();
    });
  });

  it('handles selectedCourse from store not found in loaded courses', async () => {
    // Simulate having a selected course in the store that doesn't match any loaded course
    reactRedux.useSelector.mockImplementation((selector) => {
      const state = {
        auth: { user: { sessionID: 'mock-session-id' } },
        courses: { selectedCourse: { courseID: '999', courseName: 'Non-existent Course' } },
      };
      return selector(state);
    });

    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    await waitFor(() => {
      expect(screen.getByText('React Basics')).toBeInTheDocument();
    });

    // Verify onCourseSelect was called with the first available course
    expect(mockOnCourseSelect).toHaveBeenCalledWith('1');
  });

  it('disables button while loading', async () => {
    mockDispatch.mockReturnValue({ unwrap: () => new Promise(() => {}) });

    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    const button = screen.getByText('Loading...');
    expect(button).toBeDisabled();
  });

  it('closes dropdown when clicking the same course', async () => {
    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    await waitFor(() => {
      expect(screen.getByText('React Basics')).toBeInTheDocument();
    });

    // Open dropdown
    fireEvent.click(screen.getByText('React Basics'));
    expect(screen.getByText('Advanced JavaScript')).toBeVisible();

    // Click the same course
    fireEvent.click(screen.getByText('React Basics'));

    // Verify dropdown is closed
    expect(screen.queryByText('Advanced JavaScript')).not.toBeInTheDocument();
  });

  it('maintains selected course when courses are reloaded', async () => {
    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    await waitFor(() => {
      expect(screen.getByText('React Basics')).toBeInTheDocument();
    });

    // Select a different course
    fireEvent.click(screen.getByText('React Basics'));
    fireEvent.click(screen.getByText('Advanced JavaScript'));

    // Simulate courses being reloaded
    const newCourses = [
      { courseID: '1', courseName: 'React Basics' },
      { courseID: '2', courseName: 'Advanced JavaScript' },
    ];
    mockDispatch.mockReturnValue({ unwrap: () => Promise.resolve(newCourses) });

    // Trigger reload by re-rendering
    await act(async () => {
      render(<FilterNotesByCourse onCourseSelect={mockOnCourseSelect} />);
    });

    await waitFor(() => {
      expect(screen.getByText('Advanced JavaScript')).toBeInTheDocument();
    });
  });
});