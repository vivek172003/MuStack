import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import OptedCourseCard, { useEnrolledCourses } from './OptedCourseCard';
import * as courseSlice from '../../redux/courseSlice';
import * as optedSlice from '../../redux/optedSlice';
import authReducer from '../../redux/authSlice'; // Assuming authSlice exists
import optedCoursesReducer from '../../redux/optedSlice';
import { useEmblaCarousel } from 'embla-carousel-react';

// Mock dependencies
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: vi.fn(),
  };
});

vi.mock('embla-carousel-react', () => ({
  default: vi.fn(() => [
    { current: null }, // emblaRef
    {
      scrollPrev: vi.fn(),
      scrollNext: vi.fn(),
      scrollTo: vi.fn(),
      selectedScrollSnap: vi.fn(() => 0),
      on: vi.fn((event, cb) => cb()),
      off: vi.fn(),
    },
  ]),
}));

vi.mock('../../assets/AssetsImport', () => ({
  ChevronLeft: () => <svg data-testid="chevron-left" />,
  ChevronRight: () => <svg data-testid="chevron-right" />,
  Html: 'html-image',
  Css: 'css-image',
  Js: 'js-image',
  Reactjs: 'reactjs-image',
  Nestjs: 'nestjs-image',
  Ts: 'ts-image',
  Git: 'git-image',
  Sass: 'sass-image',
  SQL: 'sql-image',
  Python: 'python-image',
  Jest: 'jest-image',
  TestingLib: 'testing-lib-image',
}));

// Sample course data
const mockCourses = [
  {
    id: '1',
    name: 'React Js',
    description: 'Learn React',
    progress: 50,
    completedCount: 5,
    totalSubtopics: 10,
    path: '/course/react',
    courseData: { id: '1', name: 'React Js' },
  },
  {
    id: '2',
    name: 'JavaScript',
    description: 'Learn JS',
    progress: 75,
    completedCount: 15,
    totalSubtopics: 20,
    path: '/course/js',
    courseData: { id: '2', name: 'JavaScript' },
  },
];

// Helper to create store
const createStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      auth: authReducer,
      optedCourses: optedCoursesReducer,
    },
    preloadedState: initialState,
  });
};

// Mock Redux actions
vi.spyOn(courseSlice, 'resetCourseView').mockReturnValue({ type: 'course/resetCourseView' });
vi.spyOn(courseSlice, 'setSelectedCourse').mockReturnValue({ type: 'course/setSelectedCourse' });
vi.spyOn(courseSlice, 'setActiveComponent').mockReturnValue({ type: 'course/setActiveComponent' });
vi.spyOn(optedSlice, 'fetchOptedCourses').mockReturnValue({ type: 'optedCourses/fetchOptedCourses' });

// Wrapper component for testing
const Wrapper = ({ children, initialState }) => (
  <Provider store={createStore(initialState)}>
    <MemoryRouter>{children}</MemoryRouter>
  </Provider>
);

describe('OptedCourseCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders unauthorized message when user lacks opted course access', () => {
    sessionStorage.setItem('loggedInUser', JSON.stringify({ functions: [{ functionID: 1 }] }));
    render(
      <Wrapper initialState={{ auth: { isAuthenticated: true, user: { sessionID: '123' } } }}>
        <OptedCourseCard />
      </Wrapper>
    );
    expect(screen.getByText('You are not authorized to view the opted course section.')).toBeInTheDocument();
  });

  it('renders login prompt when user is not authenticated', () => {
    render(
      <Wrapper initialState={{ auth: { isAuthenticated: false } }}>
        <OptedCourseCard />
      </Wrapper>
    );
    expect(screen.getByText('Please log in to view your enrolled courses.')).toBeInTheDocument();
    expect(screen.getByText('Login')).toBeInTheDocument();
  });

  it('renders login prompt with access when user is not authenticated but has access', () => {
    sessionStorage.setItem('loggedInUser', JSON.stringify({ functions: [{ functionID: 70 }] }));
    render(
      <Wrapper initialState={{ auth: { isAuthenticated: false } }}>
        <OptedCourseCard />
      </Wrapper>
    );
    expect(screen.getByText('Please log in to view your enrolled courses.')).toBeInTheDocument();
    expect(screen.getByText('Login')).toBeInTheDocument();
  });

  it('renders loader when courses are loading', () => {
    render(
      <Wrapper
        initialState={{
          auth: { isAuthenticated: true, user: { sessionID: '123' } },
          optedCourses: { loading: true, optedCourses: [], error: null, lastFetched: null },
        }}
      >
        <OptedCourseCard />
      </Wrapper>
    );
    expect(screen.getByTestId('loader')).toBeInTheDocument();
  });

  it('renders empty courses message when no courses are enrolled', () => {
    sessionStorage.setItem('loggedInUser', JSON.stringify({ functions: [{ functionID: 70 }] }));
    render(
      <Wrapper
        initialState={{
          auth: { isAuthenticated: true, user: { sessionID: '123' } },
          optedCourses: { loading: false, optedCourses: [], error: null, lastFetched: Date.now() },
        }}
      >
        <OptedCourseCard />
      </Wrapper>
    );
    expect(screen.getByText('No enrolled courses yet. Enroll in a course to start learning!')).toBeInTheDocument();
    expect(screen.getByText('Browse Courses')).toBeInTheDocument();
  });

  it('renders error message when there is an error', () => {
    render(
      <Wrapper
        initialState={{
          auth: { isAuthenticated: true, user: { sessionID: '123' } },
          optedCourses: { loading: false, optedCourses: [], error: 'Failed to fetch', lastFetched: null },
        }}
      >
        <OptedCourseCard />
      </Wrapper>
    );
    expect(screen.getByText('Error: Failed to fetch')).toBeInTheDocument();
  });

  it('renders error message for non-string error', () => {
    render(
      <Wrapper
        initialState={{
          auth: { isAuthenticated: true, user: { sessionID: '123' } },
          optedCourses: { loading: false, optedCourses: [], error: {}, lastFetched: null },
        }}
      >
        <OptedCourseCard />
      </Wrapper>
    );
    expect(screen.getByText('Error: Something went wrong')).toBeInTheDocument();
  });

  it('renders courses correctly when enrolled', async () => {
    sessionStorage.setItem('loggedInUser', JSON.stringify({ functions: [{ functionID: 70 }] }));
    render(
      <Wrapper
        initialState={{
          auth: { isAuthenticated: true, user: { sessionID: '123' } },
          optedCourses: { loading: false, optedCourses: mockCourses, error: null, lastFetched: Date.now() },
        }}
      >
        <OptedCourseCard />
      </Wrapper>
    );

    expect(screen.getByText('React Js')).toBeInTheDocument();
    expect(screen.getByText('JavaScript')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(screen.getByText('5/10 topics')).toBeInTheDocument();
    expect(screen.getByText('15/20 topics')).toBeInTheDocument();
    expect(screen.getAllByText('Continue Learning')).toHaveLength(2);
  });

  it('handles course click and navigation', async () => {
    const mockNavigate = vi.fn();
    vi.mocked(useNavigate).mockReturnValue(mockNavigate);
    sessionStorage.setItem('loggedInUser', JSON.stringify({ functions: [{ functionID: 70 }] }));
    render(
      <Wrapper
        initialState={{
          auth: { isAuthenticated: true, user: { sessionID: '123' } },
          optedCourses: { loading: false, optedCourses: mockCourses, error: null, lastFetched: Date.now() },
        }}
      >
        <OptedCourseCard />
      </Wrapper>
    );

    fireEvent.click(screen.getAllByText('Continue Learning')[0]);
    expect(courseSlice.resetCourseView).toHaveBeenCalled();
    expect(courseSlice.setSelectedCourse).toHaveBeenCalledWith(mockCourses[0].courseData);
    expect(courseSlice.setActiveComponent).toHaveBeenCalledWith('IntroTemplate');
    expect(mockNavigate).toHaveBeenCalledWith('/course/react');
  });

  it('handles keyboard navigation for course card', async () => {
    const mockNavigate = vi.fn();
    vi.mocked(useNavigate).mockReturnValue(mockNavigate);
    sessionStorage.setItem('loggedInUser', JSON.stringify({ functions: [{ functionID: 70 }] }));
    render(
      <Wrapper
        initialState={{
          auth: { isAuthenticated: true, user: { sessionID: '123' } },
          optedCourses: { loading: false, optedCourses: mockCourses, error: null, lastFetched: Date.now() },
        }}
      >
        <OptedCourseCard />
      </Wrapper>
    );

    const courseCard = screen.getAllByRole('button', { name: /Course:/ })[0];
    fireEvent.keyDown(courseCard, { key: 'Enter' });
    expect(courseSlice.resetCourseView).toHaveBeenCalled();
    expect(courseSlice.setSelectedCourse).toHaveBeenCalledWith(mockCourses[0].courseData);
    expect(mockNavigate).toHaveBeenCalledWith('/course/react');

    fireEvent.keyDown(courseCard, { key: ' ' });
    expect(mockNavigate).toHaveBeenCalledTimes(2);
  });

  it('handles carousel navigation', async () => {
    sessionStorage.setItem('loggedInUser', JSON.stringify({ functions: [{ functionID: 70 }] }));
    render(
      <Wrapper
        initialState={{
          auth: { isAuthenticated: true, user: { sessionID: '123' } },
          optedCourses: {
            loading: false,
            optedCourses: [...mockCourses, ...mockCourses, ...mockCourses], // 6 courses
            error: null,
            lastFetched: Date.now(),
          },
        }}
      >
        <OptedCourseCard />
      </Wrapper>
    );

    const prevButton = screen.getByLabelText('Previous slide');
    const nextButton = screen.getByLabelText('Next slide');
    expect(prevButton).toBeDisabled();

    fireEvent.click(nextButton);
    expect(useEmblaCarousel().at(1).scrollNext).toHaveBeenCalled();

    // Simulate moving to last page
    vi.mocked(useEmblaCarousel().at(1).selectedScrollSnap).mockReturnValue(1);
    render(
      <Wrapper
        initialState={{
          auth: { isAuthenticated: true, user: { sessionID: '123' } },
          optedCourses: {
            loading: false,
            optedCourses: [...mockCourses, ...mockCourses, ...mockCourses],
            error: null,
            lastFetched: Date.now(),
          },
        }}
      >
        <OptedCourseCard />
      </Wrapper>
    );

    expect(screen.getByLabelText('Next slide')).toBeDisabled();
    fireEvent.click(screen.getByLabelText('Previous slide'));
    expect(useEmblaCarousel().at(1).scrollPrev).toHaveBeenCalled();
  });

  it('renders pagination dots and handles dot click', async () => {
    sessionStorage.setItem('loggedInUser', JSON.stringify({ functions: [{ functionID: 70 }] }));
    render(
      <Wrapper
        initialState={{
          auth: { isAuthenticated: true, user: { sessionID: '123' } },
          optedCourses: {
            loading: false,
            optedCourses: [...mockCourses, ...mockCourses, ...mockCourses], // 6 courses
            error: null,
            lastFetched: Date.now(),
          },
        }}
      >
        <OptedCourseCard />
      </Wrapper>
    );

    const dots = screen.getAllByLabelText(/Go to page/);
    expect(dots).toHaveLength(2); // 6 courses / 4 per page = 2 pages
    fireEvent.click(dots[1]);
    expect(useEmblaCarousel().at(1).scrollTo).toHaveBeenCalledWith(1);
  });
});

describe('useEnrolledCourses', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  it('fetches courses when authenticated and not previously fetched', () => {
    const mockDispatch = vi.fn();
    vi.spyOn(require('react-redux'), 'useDispatch').mockReturnValue(mockDispatch);
    vi.spyOn(require('react-redux'), 'useSelector').mockImplementation((selector) =>
      selector({
        auth: { isAuthenticated: true, user: { sessionID: '123' } },
        optedCourses: { optedCourses: [], loading: false, error: null, lastFetched: null },
      })
    );

    useEnrolledCourses();
    expect(mockDispatch).toHaveBeenCalledWith(optedSlice.fetchOptedCourses('123'));
  });

  it('does not fetch courses if already fetched', () => {
    const mockDispatch = vi.fn();
    vi.spyOn(require('react-redux'), 'useDispatch').mockReturnValue(mockDispatch);
    vi.spyOn(require('react-redux'), 'useSelector').mockImplementation((selector) =>
      selector({
        auth: { isAuthenticated: true, user: { sessionID: '123' } },
        optedCourses: { optedCourses: [], loading: false, error: null, lastFetched: Date.now() },
      })
    );

    useEnrolledCourses();
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it('does not fetch courses if not authenticated', () => {
    const mockDispatch = vi.fn();
    vi.spyOn(require('react-redux'), 'useDispatch').mockReturnValue(mockDispatch);
    vi.spyOn(require('react-redux'), 'useSelector').mockImplementation((selector) =>
      selector({
        auth: { isAuthenticated: false, user: null },
        optedCourses: { optedCourses: [], loading: false, error: null, lastFetched: null },
      })
    );

    useEnrolledCourses();
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it('enriches courses with images', () => {
    vi.spyOn(require('react-redux'), 'useSelector').mockImplementation((selector) =>
      selector({
        auth: { isAuthenticated: true, user: { sessionID: '123' } },
        optedCourses: { optedCourses: mockCourses, loading: false, error: null, lastFetched: Date.now() },
      })
    );

    const { enrolledCourses } = useEnrolledCourses();
    expect(enrolledCourses[0].image).toBe('reactjs-image');
    expect(enrolledCourses[1].image).toBe('js-image');
  });

  it('returns correct state when no courses', () => {
    vi.spyOn(require('react-redux'), 'useSelector').mockImplementation((selector) =>
      selector({
        auth: { isAuthenticated: true, user: { sessionID: '123' } },
        optedCourses: { optedCourses: [], loading: false, error: null, lastFetched: Date.now() },
      })
    );

    const { enrolledCourses, loading, error, hasFetched } = useEnrolledCourses();
    expect(enrolledCourses).toEqual([]);
    expect(loading).toBe(false);
    expect(error).toBe(null);
    expect(hasFetched).toBe(true);
  });
});