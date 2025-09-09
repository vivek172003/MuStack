import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { vi } from 'vitest';
import '@testing-library/jest-dom';
import TopRatedCourses, { courseImages } from './TopRatedCourses';
import useTopRatedCourses from './TopRatedAPIcalls';
import useEmblaCarousel from 'embla-carousel-react';

// Mock Loader component
vi.mock('../Loader/Loader', () => ({
  default: () => <div data-testid="loader">Loading...</div>,
}));

// Mock dependencies
vi.mock('react-redux', () => ({
  useDispatch: vi.fn(),
}));

// Fixed mock for react-router-dom
const mockNavigate = vi.fn();
vi.mock('react-router-dom', () => ({
  Link: ({ children, to, onClick }) => (
    <a href={to} onClick={onClick} data-testid="course-link">
      {children}
    </a>
  ),
  useNavigate: () => mockNavigate,
  MemoryRouter: ({ children }) => <div>{children}</div>,
}));

vi.mock('./TopRatedAPIcalls', () => ({
  default: vi.fn(),
}));

vi.mock('embla-carousel-react', () => ({
  default: vi.fn(() => [
    {
      current: {
        scrollPrev: vi.fn(),
        scrollNext: vi.fn(),
        canScrollNext: vi.fn(() => true),
        scrollTo: vi.fn(),
      },
    },
    {
      scrollPrev: vi.fn(),
      scrollNext: vi.fn(),
      canScrollNext: vi.fn(() => true),
      scrollTo: vi.fn(),
    },
  ]),
}));

// Mock SVG assets
vi.mock('../../assets/AssetsImport', () => ({
  Star: () => <svg data-testid="star" />,
  ChevronLeft: () => <svg data-testid="chevron-left" />,
  ChevronRight: () => <svg data-testid="chevron-right" />,
  Html: 'https://example.com/html.jpg',
  Css: 'https://example.com/css.jpg',
  Js: 'https://example.com/js.jpg',
  Reactjs: 'https://example.com/reactjs.jpg',
  Nestjs: 'https://example.com/nestjs.jpg',
  Ts: 'https://example.com/ts.jpg',
  Git: 'https://example.com/git.jpg',
  Sass: 'https://example.com/sass.jpg',
  SQL: 'https://example.com/sql.jpg',
  Python: 'https://example.com/python.jpg',
  Jest: 'https://example.com/jest.jpg',
  TestingLib: 'https://example.com/testinglib.jpg',
}));

describe('TopRatedCourses', () => {
  const mockDispatch = vi.fn();
  const mockRefreshTopRatedData = vi.fn();
  const mockCourses = [
    {
      id: '1',
      name: 'Course 1',
      enrolled: true,
      image: 'https://example.com/course1.jpg',
      path: '/course/coursepage?Course_id=1',
      averageRating: 4.5,
      courseData: { courseID: '1', courseName: 'Course 1', isEnrolled: true, avgCourseRating: '4.5' },
    },
    {
      id: '2',
      name: 'Course 2',
      enrolled: false,
      image: 'https://example.com/course2.jpg',
      path: '/course/coursepage?Course_id=2',
      averageRating: 3.8,
      courseData: { courseID: '2', courseName: 'Course 2', isEnrolled: false, avgCourseRating: '3.8' },
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useDispatch).mockReturnValue(mockDispatch);
    vi.mocked(useTopRatedCourses).mockReturnValue({
      courses: mockCourses,
      isLoading: false,
      error: null,
      refreshTopRatedData: mockRefreshTopRatedData,
    });
    
    // No need to mock useNavigate separately, it's already mocked above
    vi.spyOn(window, 'addEventListener').mockImplementation(() => {});
    vi.spyOn(window, 'removeEventListener').mockImplementation(() => {});
    sessionStorage.setItem('loggedInUser', JSON.stringify({ functions: [{ functionID: 34 }] }));
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.clearAllTimers();
  });

  it('renders course cards when courses are available and user is authorized', async () => {
    render(<TopRatedCourses />, { wrapper: MemoryRouter });
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Course 1' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Course 2' })).toBeInTheDocument();
      expect(screen.getByText('Enrolled')).toBeInTheDocument();
      expect(screen.getByText('Continue Course')).toBeInTheDocument();
      expect(screen.getByText('View Course')).toBeInTheDocument();
      expect(screen.getAllByRole('img', { name: /course/i }).length).toBe(2);
    });
  });

  it('displays loader when isLoading is true', () => {
    vi.mocked(useTopRatedCourses).mockReturnValue({
      courses: [],
      isLoading: true,
      error: null,
      refreshTopRatedData: mockRefreshTopRatedData,
    });
    render(<TopRatedCourses />, { wrapper: MemoryRouter });
    expect(screen.getByTestId('loader')).toBeInTheDocument();
  });

  it('displays error message when error is present and user is authorized', () => {
    vi.mocked(useTopRatedCourses).mockReturnValue({
      courses: [],
      isLoading: false,
      error: 'Failed to fetch courses',
      refreshTopRatedData: mockRefreshTopRatedData,
    });
    render(<TopRatedCourses />, { wrapper: MemoryRouter });
    expect(screen.getByText('Failed to fetch courses')).toBeInTheDocument();
  });

  it('displays empty message when no courses are available and user is authorized', () => {
    vi.mocked(useTopRatedCourses).mockReturnValue({
      courses: [],
      isLoading: false,
      error: null,
      refreshTopRatedData: mockRefreshTopRatedData,
    });
    render(<TopRatedCourses />, { wrapper: MemoryRouter });
    expect(screen.getByText(/No courses have ratings above 3 stars yet/)).toBeInTheDocument();
  });

  it('displays unauthorized message when user lacks access', () => {
    sessionStorage.setItem('loggedInUser', JSON.stringify({ functions: [{ functionID: 99 }] }));
    render(<TopRatedCourses />, { wrapper: MemoryRouter });
    expect(screen.getByText('You are not Authorized to view Top Rated Courses')).toBeInTheDocument();
  });

  it('handles course card click and dispatches correct actions', () => {
    render(<TopRatedCourses />, { wrapper: MemoryRouter });
    const courseCard = screen.getByRole('heading', { name: 'Course 1' }).closest('button');
    fireEvent.click(courseCard);
    expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'course/resetCourseView' }));
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'course/setSelectedCourse',
        payload: mockCourses[0].courseData,
      })
    );
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'course/setActiveComponent',
        payload: 'IntroTemplate',
      })
    );
    expect(mockNavigate).toHaveBeenCalledWith(mockCourses[0].path);
  });

  it('handles course link click and dispatches correct actions', () => {
    render(<TopRatedCourses />, { wrapper: MemoryRouter });
    const courseLink = screen.getByText('Continue Course').closest('a');
    fireEvent.click(courseLink);
    expect(mockDispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'course/resetCourseView' }));
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'course/setSelectedCourse',
        payload: mockCourses[0].courseData,
      })
    );
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'course/setActiveComponent',
        payload: 'IntroTemplate',
      })
    );
    expect(mockNavigate).toHaveBeenCalledWith(mockCourses[0].path);
  });

  it('navigates carousel with prev/next buttons', () => {
    const mockScrollPrev = vi.fn();
    const mockScrollNext = vi.fn();
    vi.mocked(useEmblaCarousel).mockReturnValue([
      {
        current: {
          scrollPrev: mockScrollPrev,
          scrollNext: mockScrollNext,
          canScrollNext: vi.fn(() => true),
          scrollTo: vi.fn(),
        },
      },
      {
        scrollPrev: mockScrollPrev,
        scrollNext: mockScrollNext,
        canScrollNext: vi.fn(() => true),
        scrollTo: vi.fn(),
      },
    ]);
    render(<TopRatedCourses />, { wrapper: MemoryRouter });
    const buttons = screen.getAllByRole('button');
    // Skip the course buttons, which are also buttons
    const navButtons = buttons.filter(button => 
      button.innerHTML.includes('data-testid="chevron-left"') || 
      button.innerHTML.includes('data-testid="chevron-right"')
    );
    fireEvent.click(navButtons[0]); // Prev button
    fireEvent.click(navButtons[1]); // Next button
    expect(mockScrollPrev).toHaveBeenCalled();
    expect(mockScrollNext).toHaveBeenCalled();
  });

  it('sets up and cleans up feedbackSubmitted event listener', () => {
    const { unmount } = render(<TopRatedCourses />, { wrapper: MemoryRouter });
    expect(window.addEventListener).toHaveBeenCalledWith('feedbackSubmitted', expect.any(Function));
    unmount();
    expect(window.removeEventListener).toHaveBeenCalledWith('feedbackSubmitted', expect.any(Function));
  });

  it('triggers refreshTopRatedData on feedbackSubmitted event', () => {
    render(<TopRatedCourses />, { wrapper: MemoryRouter });
    const eventHandler = vi.mocked(window.addEventListener).mock.calls.find(
      call => call[0] === 'feedbackSubmitted'
    )[1];
    
    // Manually trigger the event handler
    eventHandler();
    expect(mockRefreshTopRatedData).toHaveBeenCalled();
  });

  it('auto-scrolls carousel when not hovered', () => {
    const mockScrollNext = vi.fn();
    const mockScrollTo = vi.fn();
    vi.mocked(useEmblaCarousel).mockReturnValue([
      {
        current: {
          scrollNext: mockScrollNext,
          canScrollNext: vi.fn(() => true),
          scrollTo: mockScrollTo,
          scrollPrev: vi.fn(),
        },
      },
      {
        scrollNext: mockScrollNext,
        canScrollNext: vi.fn(() => true),
        scrollTo: mockScrollTo,
        scrollPrev: vi.fn(),
      },
    ]);
    vi.useFakeTimers();
    render(<TopRatedCourses />, { wrapper: MemoryRouter });
    vi.advanceTimersByTime(3000);
    expect(mockScrollNext).toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('stops auto-scroll when hovered', () => {
    const mockScrollNext = vi.fn();
    const mockScrollTo = vi.fn();
    vi.mocked(useEmblaCarousel).mockReturnValue([
      {
        current: {
          scrollNext: mockScrollNext,
          canScrollNext: vi.fn(() => true),
          scrollTo: mockScrollTo,
          scrollPrev: vi.fn(),
        },
      },
      {
        scrollNext: mockScrollNext,
        canScrollNext: vi.fn(() => true),
        scrollTo: mockScrollTo,
        scrollPrev: vi.fn(),
      },
    ]);
    vi.useFakeTimers();
    render(<TopRatedCourses />, { wrapper: MemoryRouter });
    const courseCard = screen.getByRole('heading', { name: 'Course 1' }).closest('button');
    fireEvent.mouseEnter(courseCard);
    vi.advanceTimersByTime(3000);
    expect(mockScrollNext).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('scrolls to start when cannot scroll next', () => {
    const mockScrollNext = vi.fn();
    const mockScrollTo = vi.fn();
    vi.mocked(useEmblaCarousel).mockReturnValue([
      {
        current: {
          scrollNext: mockScrollNext,
          canScrollNext: vi.fn(() => false),
          scrollTo: mockScrollTo,
          scrollPrev: vi.fn(),
        },
      },
      {
        scrollNext: mockScrollNext,
        canScrollNext: vi.fn(() => false),
        scrollTo: mockScrollTo,
        scrollPrev: vi.fn(),
      },
    ]);
    vi.useFakeTimers();
    render(<TopRatedCourses />, { wrapper: MemoryRouter });
    vi.advanceTimersByTime(3000);
    expect(mockScrollTo).toHaveBeenCalledWith(0);
    vi.useRealTimers();
  });
});