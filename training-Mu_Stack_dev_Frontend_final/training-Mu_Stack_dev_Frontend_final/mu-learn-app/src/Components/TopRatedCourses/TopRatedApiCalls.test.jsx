import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { useSelector, useDispatch } from 'react-redux';
import { vi } from 'vitest';
import '@testing-library/jest-dom';
import useTopRatedCourses from './TopRatedAPIcalls';
import { fetchTopRatedCourses } from '../../redux/topRatedSlice';

vi.mock('react-redux', () => ({
  useSelector: vi.fn(),
  useDispatch: vi.fn(),
}));

vi.mock('../../redux/topRatedSlice', () => ({
  fetchTopRatedCourses: vi.fn(),
}));

const TestComponent = ({ courseImages }) => {
  const { courses, isLoading, error, refreshTopRatedData } = useTopRatedCourses(courseImages);
  return (
    <div>
      <div data-testid="loading">{isLoading.toString()}</div>
      <div data-testid="error">{error || 'no error'}</div>
      <div data-testid="courses">{JSON.stringify(courses)}</div>
      <button data-testid="refresh" onClick={refreshTopRatedData}>
        Refresh
      </button>
    </div>
  );
};

describe('useTopRatedCourses', () => {
  const mockDispatch = vi.fn();
  const mockCourseImages = {
    'Course 1': 'https://example.com/course1.jpg',
    'Course 2': 'https://example.com/course2.jpg',
  };
  const mockUser = { sessionID: '123' };
  const mockCourses = [
    {
      courseID: '1',
      courseName: 'Course 1',
      isEnrolled: true,
      avgCourseRating: '4.5',
    },
    {
      courseID: '2',
      courseName: 'Course 2',
      isEnrolled: false,
      avgCourseRating: '3.8',
    },
  ];
  const mockState = {
    auth: { user: mockUser },
    topRatedCourses: {
      courses: mockCourses,
      loading: false,
      error: null,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    useDispatch.mockReturnValue(mockDispatch);
    useSelector.mockImplementation((selector) => selector(mockState));
    fetchTopRatedCourses.mockReturnValue({ type: 'topRatedCourses/fetchTopRatedCourses' });
  });

  it('fetches top-rated courses when sessionID is available', () => {
    render(<TestComponent courseImages={mockCourseImages} />);
    expect(mockDispatch).toHaveBeenCalledWith(fetchTopRatedCourses('123'));
  });

  it('does not fetch courses when sessionID is not available', () => {
    const noSessionState = {
      ...mockState,
      auth: { user: null },
    };
    useSelector.mockImplementation((selector) => selector(noSessionState));
    render(<TestComponent courseImages={mockCourseImages} />);
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it('formats courses correctly when courses data is received', () => {
    render(<TestComponent courseImages={mockCourseImages} />);
    const coursesText = screen.getByTestId('courses').textContent;
    expect(JSON.parse(coursesText)).toEqual([
      {
        id: '1',
        name: 'Course 1',
        enrolled: true,
        image: 'https://example.com/course1.jpg',
        path: '/course/coursepage?Course_id=1',
        averageRating: 4.5,
        courseData: mockCourses[0],
      },
      {
        id: '2',
        name: 'Course 2',
        enrolled: false,
        image: 'https://example.com/course2.jpg',
        path: '/course/coursepage?Course_id=2',
        averageRating: 3.8,
        courseData: mockCourses[1],
      },
    ]);
  });

  it('sets empty array when no courses are available', () => {
    const emptyCoursesState = {
      ...mockState,
      topRatedCourses: {
        courses: [],
        loading: false,
        error: null,
      },
    };
    useSelector.mockImplementation((selector) => selector(emptyCoursesState));
    render(<TestComponent courseImages={mockCourseImages} />);
    expect(JSON.parse(screen.getByTestId('courses').textContent)).toEqual([]);
  });

  it('returns loading state when fetching courses', () => {
    const loadingState = {
      ...mockState,
      topRatedCourses: {
        courses: [],
        loading: true,
        error: null,
      },
    };
    useSelector.mockImplementation((selector) => selector(loadingState));
    render(<TestComponent courseImages={mockCourseImages} />);
    expect(screen.getByTestId('loading').textContent).toBe('true');
  });

  it('returns error state when fetching fails', () => {
    const errorState = {
      ...mockState,
      topRatedCourses: {
        courses: [],
        loading: false,
        error: 'Failed to fetch courses',
      },
    };
    useSelector.mockImplementation((selector) => selector(errorState));
    render(<TestComponent courseImages={mockCourseImages} />);
    expect(screen.getByTestId('error').textContent).toBe('Failed to fetch courses');
  });

  it('refreshes data when refreshTopRatedData is called with sessionID', async () => {
    render(<TestComponent courseImages={mockCourseImages} />);
    const refreshButton = screen.getByTestId('refresh');
    fireEvent.click(refreshButton);
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalledWith(fetchTopRatedCourses('123'));
    });
  });

  it('does not refresh data when sessionID is not available', () => {
    const noSessionState = {
      ...mockState,
      auth: { user: null },
    };
    useSelector.mockImplementation((selector) => selector(noSessionState));
    render(<TestComponent courseImages={mockCourseImages} />);
    const refreshButton = screen.getByTestId('refresh');
    fireEvent.click(refreshButton);
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it('uses default image when course image is not available', () => {
    const coursesWithMissingImage = [
      {
        courseID: '3',
        courseName: 'Course 3',
        isEnrolled: false,
        avgCourseRating: '4.0',
      },
    ];
    const stateWithMissingImage = {
      ...mockState,
      topRatedCourses: {
        courses: coursesWithMissingImage,
        loading: false,
        error: null,
      },
    };
    useSelector.mockImplementation((selector) => selector(stateWithMissingImage));
    render(<TestComponent courseImages={mockCourseImages} />);
    expect(JSON.parse(screen.getByTestId('courses').textContent)).toEqual([
      {
        id: '3',
        name: 'Course 3',
        enrolled: false,
        image: 'https://via.placeholder.com/150',
        path: '/course/coursepage?Course_id=3',
        averageRating: 4.0,
        courseData: coursesWithMissingImage[0],
      },
    ]);
  });

  it('handles null avgCourseRating correctly', () => {
    const coursesWithNullRating = [
      {
        courseID: '1',
        courseName: 'Course 1',
        isEnrolled: true,
        avgCourseRating: null,
      },
    ];
    const stateWithNullRating = {
      ...mockState,
      topRatedCourses: {
        courses: coursesWithNullRating,
        loading: false,
        error: null,
      },
    };
    useSelector.mockImplementation((selector) => selector(stateWithNullRating));
    render(<TestComponent courseImages={mockCourseImages} />);
    expect(JSON.parse(screen.getByTestId('courses').textContent)).toEqual([
      {
        id: '1',
        name: 'Course 1',
        enrolled: true,
        image: 'https://example.com/course1.jpg',
        path: '/course/coursepage?Course_id=1',
        averageRating: 0,
        courseData: coursesWithNullRating[0],
      },
    ]);
  });
});