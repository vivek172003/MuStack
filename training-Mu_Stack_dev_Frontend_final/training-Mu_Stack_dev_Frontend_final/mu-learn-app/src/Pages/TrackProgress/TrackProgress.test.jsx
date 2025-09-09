import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useSelector } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import TrackProgress from './TrackProgress';
import { useEnrolledCourses } from '../../Components/OptedCourseCard/OptedCourseAPIcalls';
import QuizSnapshotTemplate from '../../Components/QuizSnapshotTemplate/QuizSnapshotTemplate';

// Mock the dependencies
vi.mock('react-redux', () => ({
  useSelector: vi.fn(),
}));

vi.mock('../../Components/OptedCourseCard/OptedCourseAPIcalls', () => ({
  useEnrolledCourses: vi.fn(),
}));

vi.mock('../../Components/QuizSnapshotTemplate/QuizSnapshotTemplate', () => ({
  default: vi.fn(() => <div data-testid="quiz-snapshot">Quiz Snapshot Content</div>),
}));

vi.mock('../../Components/Loader/Loader', () => ({
  default: () => <div data-testid="loader">Loading...</div>,
}));

vi.mock('../../assets/AssetsImport', () => ({
  FaTimes: () => <span data-testid="close-icon">×</span>,
}));

describe('TrackProgress Component', () => {
  const mockUser = {
    functions: [{ functionID: 70 }],
  };

  const mockCourses = [
    {
      id: '1',
      name: 'Course 1',
      description: 'Description for Course 1',
      image: 'course1.jpg',
      progress: 60,
      completedCount: 3,
      totalSubtopics: 5,
      path: '/course/1',
    },
    {
      id: '2',
      name: 'Course 2',
      description: 'Description for Course 2',
      image: 'course2.jpg',
      progress: 100,
      completedCount: 5,
      totalSubtopics: 5,
      path: '/course/2',
    },
  ];

  beforeEach(() => {
    // Reset all mocks before each test
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it('should render unauthorized message when user does not have access', () => {
    useSelector.mockReturnValue({
      auth: { user: { functions: [] } },
      user: { functions: [] },
    });

    useEnrolledCourses.mockReturnValue({
      enrolledCourses: [],
      loading: false,
      error: null,
    });

    render(
      <BrowserRouter>
        <TrackProgress />
      </BrowserRouter>
    );

    expect(screen.getByText(/You are not authorized to view the enrolled courses/i)).toBeInTheDocument();
  });

  it('should render loader when data is loading', () => {
    useSelector.mockReturnValue(mockUser);
    useEnrolledCourses.mockReturnValue({
      enrolledCourses: [],
      loading: true,
      error: null,
    });

    render(
      <BrowserRouter>
        <TrackProgress />
      </BrowserRouter>
    );

    expect(screen.getByTestId('loader')).toBeInTheDocument();
  });

  it('should render error message when there is an error', () => {
    useSelector.mockReturnValue(mockUser);
    useEnrolledCourses.mockReturnValue({
      enrolledCourses: [],
      loading: false,
      error: 'Failed to fetch courses',
    });

    render(
      <BrowserRouter>
        <TrackProgress />
      </BrowserRouter>
    );

    expect(screen.getByText('Failed to fetch courses')).toBeInTheDocument();
  });

  it('should render empty state when no courses are enrolled', () => {
    useSelector.mockReturnValue(mockUser);
    useEnrolledCourses.mockReturnValue({
      enrolledCourses: [],
      loading: false,
      error: null,
    });

    render(
      <BrowserRouter>
        <TrackProgress />
      </BrowserRouter>
    );

    expect(screen.getByText(/No enrolled courses yet/i)).toBeInTheDocument();
    expect(screen.getByText(/Browse Courses/i)).toBeInTheDocument();
  });

  it('should render course cards when courses are available', () => {
    useSelector.mockReturnValue(mockUser);
    useEnrolledCourses.mockReturnValue({
      enrolledCourses: mockCourses,
      loading: false,
      error: null,
    });

    render(
      <BrowserRouter>
        <TrackProgress />
      </BrowserRouter>
    );

    expect(screen.getByText('Course 1')).toBeInTheDocument();
    expect(screen.getByText('Course 2')).toBeInTheDocument();
    expect(screen.getByText('Description for Course 1')).toBeInTheDocument();
    expect(screen.getByText('Description for Course 2')).toBeInTheDocument();
    
    // Progress elements
    expect(screen.getByText('60%')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByText('3/5 topics')).toBeInTheDocument();
    expect(screen.getByText('5/5 topics')).toBeInTheDocument();
    
    // Status texts
    expect(screen.getByText('In progress')).toBeInTheDocument();
    expect(screen.getByText('Complete')).toBeInTheDocument();
    
    // Buttons
    expect(screen.getAllByText('Continue Learning →').length).toBe(2);
    expect(screen.getAllByText('Quiz Attempts').length).toBe(2);
  });

  it('should open and close quiz details modal', async () => {
    useSelector.mockReturnValue(mockUser);
    useEnrolledCourses.mockReturnValue({
      enrolledCourses: mockCourses,
      loading: false,
      error: null,
    });

    render(
      <BrowserRouter>
        <TrackProgress />
      </BrowserRouter>
    );

    // Initially modal should not be present
    expect(screen.queryByTestId('quiz-snapshot')).not.toBeInTheDocument();

    // Open modal
    fireEvent.click(screen.getAllByText('Quiz Attempts')[0]);
    
    // Modal should be shown
    await waitFor(() => {
      expect(screen.getByTestId('quiz-snapshot')).toBeInTheDocument();
      expect(screen.getByText('Course 1 Quiz History')).toBeInTheDocument();
    });

    // Close modal
    fireEvent.click(screen.getByTestId('close-icon'));
    
    // Modal should be closed
    await waitFor(() => {
      expect(screen.queryByTestId('quiz-snapshot')).not.toBeInTheDocument();
    });
  });

  it('should correctly handle course progress display', () => {
    useSelector.mockReturnValue(mockUser);
    useEnrolledCourses.mockReturnValue({
      enrolledCourses: mockCourses,
      loading: false,
      error: null,
    });

    render(
      <BrowserRouter>
        <TrackProgress />
      </BrowserRouter>
    );

    // Check that progress bars are rendered with correct widths
    const progressBars = document.querySelectorAll('.bg-blue-600.h-2');
    expect(progressBars[0]).toHaveStyle('width: 60%');
    expect(progressBars[1]).toHaveStyle('width: 100%');
  });

  it('should call useEnrolledCourses hook even when user lacks permission', () => {
    useSelector.mockReturnValue({ functions: [] });
    useEnrolledCourses.mockReturnValue({
      enrolledCourses: [],
      loading: false,
      error: null,
    });

    render(
      <BrowserRouter>
        <TrackProgress />
      </BrowserRouter>
    );

    // Verify the hook was called regardless of permissions
    expect(useEnrolledCourses).toHaveBeenCalled();
  });

  it('should render course progress correctly with different statuses', () => {
    useSelector.mockReturnValue(mockUser);
    
    const customCourses = [
      {
        ...mockCourses[0],
        progress: 0,
        completedCount: 0,
      },
      {
        ...mockCourses[1],
        progress: 50,
        completedCount: 2,
      }
    ];
    
    useEnrolledCourses.mockReturnValue({
      enrolledCourses: customCourses,
      loading: false,
      error: null,
    });

    render(
      <BrowserRouter>
        <TrackProgress />
      </BrowserRouter>
    );

    // Check for progress text
    expect(screen.getByText('0%')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByText('0/5 topics')).toBeInTheDocument();
    expect(screen.getByText('2/5 topics')).toBeInTheDocument();
    
    // Both should show as in progress
    const statusTexts = screen.getAllByText('In progress');
    expect(statusTexts.length).toBe(2);
  });
});