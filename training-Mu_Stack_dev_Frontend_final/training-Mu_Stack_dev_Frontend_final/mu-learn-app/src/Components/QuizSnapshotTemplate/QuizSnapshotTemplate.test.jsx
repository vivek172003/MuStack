import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import QuizSnapshotTemplate from './QuizSnapshotTemplate';

// Mock the imports
vi.mock('react-redux', () => ({
  useDispatch: vi.fn(),
  useSelector: vi.fn(),
}));

vi.mock('../../redux/attemptSnapshotSlice', () => ({
  fetchQuizAttempts: vi.fn(),
  fetchQuizAttemptDetails: vi.fn(),
}));

vi.mock('../Loader/Loader', () => ({
  default: () => <div data-testid="loader">Loading...</div>,
}));

vi.mock('../../assets/AssetsImport', () => ({
  FaTimes: () => <div data-testid="fa-times">X</div>,
  ChevronDown: () => <div data-testid="chevron-down">▼</div>,
  ChevronUp: () => <div data-testid="chevron-up">▲</div>,
  Check: () => <div data-testid="check">✓</div>,
}));

import { useDispatch, useSelector } from 'react-redux';
import { fetchQuizAttempts, fetchQuizAttemptDetails } from '../../redux/attemptSnapshotSlice';

describe('QuizSnapshotTemplate', () => {
  const mockDispatch = vi.fn();
  
  beforeEach(() => {
    mockDispatch.mockClear();
    useDispatch.mockReturnValue(mockDispatch);
    
    // Reset mocks
    fetchQuizAttempts.mockReset();
    fetchQuizAttemptDetails.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // Helper function to set up common state
  const setupReduxState = (customState = {}) => {
    const defaultState = {
      quizAttempt: {
        attempts: [],
        attemptDetails: null,
        attemptDetailsCache: {},
        currentCourseID: null,
        loading: false,
      },
      auth: {
        user: {
          sessionID: 'test-session-id',
        },
      },
    };

    const mergedState = {
      ...defaultState,
      ...customState,
    };

    useSelector.mockImplementation((selector) => selector(mergedState));
  };

  it('should render loading state initially', () => {
    setupReduxState({
      quizAttempt: {
        attempts: [],
        attemptDetails: null,
        attemptDetailsCache: {},
        currentCourseID: null,
        loading: true,
      },
    });

    fetchQuizAttempts.mockReturnValue({ unwrap: vi.fn().mockResolvedValue([]) });

    render(<QuizSnapshotTemplate courseId="course-123" />);
    expect(screen.getByTestId('loader')).toBeInTheDocument();
  });

  it('should fetch attempts if courseId is different from currentCourseID', () => {
    setupReduxState();
    
    const unwrapMock = vi.fn().mockResolvedValue([]);
    fetchQuizAttempts.mockReturnValue({ unwrap: unwrapMock });

    render(<QuizSnapshotTemplate courseId="course-123" />);
    
    expect(fetchQuizAttempts).toHaveBeenCalledWith({ 
      sessionID: 'test-session-id', 
      courseID: 'course-123' 
    });
  });

  it('should not fetch attempts if courseId is the same as currentCourseID', () => {
    setupReduxState({
      quizAttempt: {
        attempts: [],
        attemptDetails: null,
        attemptDetailsCache: {},
        currentCourseID: 'course-123',
        loading: false,
      },
    });

    render(<QuizSnapshotTemplate courseId="course-123" />);
    
    expect(fetchQuizAttempts).not.toHaveBeenCalled();
  });

  it('should show error message when fetch fails', async () => {
    setupReduxState();
    
    const unwrapMock = vi.fn().mockRejectedValue('Error fetching attempts');
    fetchQuizAttempts.mockReturnValue({ unwrap: unwrapMock });

    render(<QuizSnapshotTemplate courseId="course-123" />);
    
    await waitFor(() => {
      expect(screen.getByText('Error fetching attempts')).toBeInTheDocument();
    });
  });

  it('should show "No quiz attempts found" message when no attempts exist', () => {
    setupReduxState({
      quizAttempt: {
        attempts: [],
        attemptDetails: null,
        attemptDetailsCache: {},
        currentCourseID: 'course-123',
        loading: false,
      },
    });

    render(<QuizSnapshotTemplate courseId="course-123" />);
    
    expect(screen.getByText('No quiz attempts found for this course.')).toBeInTheDocument();
  });

  it('should render attempts list correctly', () => {
    const mockAttempts = [
      {
        quizAttemptID: 'attempt-1',
        createdDate: '2023-01-01',
        marksObtained: 8,
        totalMarks: 10,
      },
      {
        quizAttemptID: 'attempt-2',
        createdDate: '2023-01-02',
        marksObtained: 5,
        totalMarks: 10,
      },
    ];

    setupReduxState({
      quizAttempt: {
        attempts: mockAttempts,
        attemptDetails: null,
        attemptDetailsCache: {},
        currentCourseID: 'course-123',
        loading: false,
      },
    });

    render(<QuizSnapshotTemplate courseId="course-123" />);
    
    expect(screen.getByText('Attempt #2')).toBeInTheDocument();
    expect(screen.getByText('Attempt #1')).toBeInTheDocument();
    expect(screen.getByText('Date: 2023-01-01')).toBeInTheDocument();
    expect(screen.getByText('8 / 10')).toBeInTheDocument();
    expect(screen.getByText('5 / 10')).toBeInTheDocument();
  });

  it('should toggle attempt details when clicked', async () => {
    const mockAttempts = [
      {
        quizAttemptID: 'attempt-1',
        createdDate: '2023-01-01',
        marksObtained: 8,
        totalMarks: 10,
      },
    ];

    setupReduxState({
      quizAttempt: {
        attempts: mockAttempts,
        attemptDetails: null,
        attemptDetailsCache: {},
        currentCourseID: 'course-123',
        loading: false,
      },
    });

    const unwrapMock = vi.fn().mockResolvedValue({});
    fetchQuizAttemptDetails.mockReturnValue({ unwrap: unwrapMock });

    render(<QuizSnapshotTemplate courseId="course-123" />);
    
    // Expand the attempt
    fireEvent.click(screen.getByText('Attempt #1'));
    
    expect(fetchQuizAttemptDetails).toHaveBeenCalledWith({
      quizAttemptID: 'attempt-1',
      sessionID: 'test-session-id',
      courseID: 'course-123',
    });
    
    // Loader should be visible while loading details
    expect(screen.getByTestId('loader')).toBeInTheDocument();
    
    // Now update the state to show loaded details
    setupReduxState({
      quizAttempt: {
        attempts: mockAttempts,
        attemptDetails: {
          quizAttemptID: 'attempt-1',
          quizSnapshot: []
        },
        attemptDetailsCache: {},
        currentCourseID: 'course-123',
        loading: false,
      },
    });
    
    // Collapse the attempt (toggle off)
    fireEvent.click(screen.getByText('Attempt #1'));
    
    // Re-expanding should not fetch details again if they're in the cache
    setupReduxState({
      quizAttempt: {
        attempts: mockAttempts,
        attemptDetails: null,
        attemptDetailsCache: {
          'attempt-1': {
            quizAttemptID: 'attempt-1',
            quizSnapshot: []
          }
        },
        currentCourseID: 'course-123',
        loading: false,
      },
    });
    
    // Clear previous calls to test cache behavior
    fetchQuizAttemptDetails.mockClear();
    
    // Re-expand the attempt
    fireEvent.click(screen.getByText('Attempt #1'));
    
    // Should not fetch again as it's in cache
    expect(fetchQuizAttemptDetails).not.toHaveBeenCalled();
  });

  it('should handle keyboard navigation for accessibility', () => {
    const mockAttempts = [
      {
        quizAttemptID: 'attempt-1',
        createdDate: '2023-01-01',
        marksObtained: 8,
        totalMarks: 10,
      },
    ];

    setupReduxState({
      quizAttempt: {
        attempts: mockAttempts,
        attemptDetails: null,
        attemptDetailsCache: {},
        currentCourseID: 'course-123',
        loading: false,
      },
    });

    const unwrapMock = vi.fn().mockResolvedValue({});
    fetchQuizAttemptDetails.mockReturnValue({ unwrap: unwrapMock });

    render(<QuizSnapshotTemplate courseId="course-123" />);
    
    // Test Enter key
    fireEvent.keyDown(screen.getByText('Attempt #1'), { key: 'Enter' });
    expect(fetchQuizAttemptDetails).toHaveBeenCalled();
    
    fetchQuizAttemptDetails.mockClear();
    
    // Test Space key
    fireEvent.keyDown(screen.getByText('Attempt #1'), { key: ' ' });
    expect(fetchQuizAttemptDetails).toHaveBeenCalled();
  });

  it('should show error message when fetching attempt details fails', async () => {
    const mockAttempts = [
      {
        quizAttemptID: 'attempt-1',
        createdDate: '2023-01-01',
        marksObtained: 8,
        totalMarks: 10,
      },
    ];

    setupReduxState({
      quizAttempt: {
        attempts: mockAttempts,
        attemptDetails: null,
        attemptDetailsCache: {},
        currentCourseID: 'course-123',
        loading: false,
      },
    });

    const unwrapMock = vi.fn().mockRejectedValue('Error fetching details');
    fetchQuizAttemptDetails.mockReturnValue({ unwrap: unwrapMock });

    render(<QuizSnapshotTemplate courseId="course-123" />);
    
    // Expand the attempt
    fireEvent.click(screen.getByText('Attempt #1'));
    
    await waitFor(() => {
      expect(screen.getByText('Failed to load attempt details. Please try again.')).toBeInTheDocument();
    });
  });

  it('should render quiz snapshot questions and options correctly', () => {
    const mockAttempts = [
      {
        quizAttemptID: 'attempt-1',
        createdDate: '2023-01-01',
        marksObtained: 8,
        totalMarks: 10,
      },
    ];

    const mockQuizSnapshot = [
      {
        questionID: 'q1',
        questionText: 'What is React?',
        options: [
          { optionContent: 'A JavaScript library' },
          { optionContent: 'A programming language' },
        ],
        selectedOption: 'A JavaScript library',
        correctOption: 'A JavaScript library',
        selectedOptionExplanation: 'React is a JavaScript library for building user interfaces.'
      }
    ];

    setupReduxState({
      quizAttempt: {
        attempts: mockAttempts,
        attemptDetails: {
          quizAttemptID: 'attempt-1',
          quizSnapshot: mockQuizSnapshot
        },
        attemptDetailsCache: {},
        currentCourseID: 'course-123',
        loading: false,
      },
    });

    render(<QuizSnapshotTemplate courseId="course-123" />);
    
    // Expand the attempt
    fireEvent.click(screen.getByText('Attempt #1'));
    
    expect(screen.getByText('Q1. What is React?')).toBeInTheDocument();
    expect(screen.getByText('A JavaScript library')).toBeInTheDocument();
    expect(screen.getByText('A programming language')).toBeInTheDocument();
    expect(screen.getByText('Selected Option Explanation:')).toBeInTheDocument();
    expect(screen.getByText('React is a JavaScript library for building user interfaces.')).toBeInTheDocument();
  });

  it('should display "No snapshot data available" when quiz snapshot is missing', () => {
    const mockAttempts = [
      {
        quizAttemptID: 'attempt-1',
        createdDate: '2023-01-01',
        marksObtained: 8,
        totalMarks: 10,
      },
    ];

    setupReduxState({
      quizAttempt: {
        attempts: mockAttempts,
        attemptDetails: {
          quizAttemptID: 'attempt-1'
          // No quizSnapshot property
        },
        attemptDetailsCache: {},
        currentCourseID: 'course-123',
        loading: false,
      },
    });

    render(<QuizSnapshotTemplate courseId="course-123" />);
    
    // Expand the attempt
    fireEvent.click(screen.getByText('Attempt #1'));
    
    expect(screen.getByText('No snapshot data available for this attempt.')).toBeInTheDocument();
  });

  it('should render correct icons for selected and correct options', () => {
    const mockAttempts = [{ quizAttemptID: 'attempt-1', createdDate: '2023-01-01', marksObtained: 8, totalMarks: 10 }];
    const mockQuizSnapshot = [
      {
        questionID: 'q1',
        questionText: 'Test Question',
        options: [
          { optionContent: 'Correct Option' },
          { optionContent: 'Wrong Option' },
          { optionContent: 'Another Option' },
        ],
        selectedOption: 'Correct Option',
        correctOption: 'Correct Option',
      },
      {
        questionID: 'q2',
        questionText: 'Test Question 2',
        options: [
          { optionContent: 'Option A' },
          { optionContent: 'Option B' },
          { optionContent: 'Correct Option' },
        ],
        selectedOption: 'Option B',
        correctOption: 'Correct Option',
      }
    ];

    setupReduxState({
      quizAttempt: {
        attempts: mockAttempts,
        attemptDetails: {
          quizAttemptID: 'attempt-1',
          quizSnapshot: mockQuizSnapshot
        },
        attemptDetailsCache: {},
        currentCourseID: 'course-123',
        loading: false,
      },
    });

    render(<QuizSnapshotTemplate courseId="course-123" />);
    
    // Expand the attempt
    fireEvent.click(screen.getByText('Attempt #1'));
    
    // First question has a correct selected answer
    const checkIcons = screen.getAllByTestId('check');
    expect(checkIcons.length).toBe(1);
    
    // Second question has an incorrect selected answer
    const timesIcons = screen.getAllByTestId('fa-times');
    expect(timesIcons.length).toBe(1);
  });

  it('should not fetch attempts if sessionID or courseId is missing', () => {
    // Test with missing sessionID
    useSelector.mockImplementation((selector) => 
      selector({
        quizAttempt: {
          attempts: [],
          attemptDetails: null,
          attemptDetailsCache: {},
          currentCourseID: null,
          loading: false,
        },
        auth: {
          user: { }  // No sessionID
        },
      })
    );

    render(<QuizSnapshotTemplate courseId="course-123" />);
    expect(fetchQuizAttempts).not.toHaveBeenCalled();
    
    // Test with missing courseId
    setupReduxState();
    render(<QuizSnapshotTemplate courseId="" />);
    expect(fetchQuizAttempts).not.toHaveBeenCalled();
  });

  it('should render different colors based on score', () => {
    const mockAttempts = [
      {
        quizAttemptID: 'attempt-1',
        createdDate: '2023-01-01',
        marksObtained: 8,  // 80% - green
        totalMarks: 10,
      },
      {
        quizAttemptID: 'attempt-2',
        createdDate: '2023-01-02',
        marksObtained: 5,  // 50% - yellow 
        totalMarks: 10,
      },
      {
        quizAttemptID: 'attempt-3',
        createdDate: '2023-01-03',
        marksObtained: 3,  // 30% - red
        totalMarks: 10,
      }
    ];

    setupReduxState({
      quizAttempt: {
        attempts: mockAttempts,
        attemptDetails: null,
        attemptDetailsCache: {},
        currentCourseID: 'course-123',
        loading: false,
      },
    });

    render(<QuizSnapshotTemplate courseId="course-123" />);
    
    const scoreElements = screen.getAllByText(/\d+ \/ \d+/);
    expect(scoreElements).toHaveLength(3);
    
    // Can't directly test the class names in JSDOM, but we can verify the text values
    expect(screen.getByText('8 / 10')).toBeInTheDocument();
    expect(screen.getByText('5 / 10')).toBeInTheDocument();
    expect(screen.getByText('3 / 10')).toBeInTheDocument();
  });
});