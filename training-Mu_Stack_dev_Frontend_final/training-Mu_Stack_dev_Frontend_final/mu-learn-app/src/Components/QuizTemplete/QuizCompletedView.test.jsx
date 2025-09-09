import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom';
import QuizCompletedView from './QuizCompletedView';

describe('QuizCompletedView', () => {
  // Mock props that will be reused across tests
  const mockQuestions = [
    {
      questionText: 'What is React?',
      options: [
        { optionID: '1', optionText: 'A JavaScript library' },
        { optionID: '2', optionText: 'A programming language' },
      ]
    },
    {
      questionText: 'Which hook is used for state in React?',
      options: [
        { optionID: '1', optionText: 'useState' },
        { optionID: '2', optionText: 'useEffect' },
      ]
    },
    {
      questionText: 'What is JSX?',
      options: [
        { optionID: '1', optionText: 'JavaScript XML' },
        { optionID: '2', optionText: 'JavaScript Extension' },
      ]
    }
  ];

  const mockProps = {
    finalScore: 2,
    questions: mockQuestions,
    handleRestartQuiz: vi.fn(),
    navigateToTrackProgress: vi.fn()
  };

  beforeEach(() => {
    // Reset all mocks before each test
    vi.resetAllMocks();
  });

  // Clean up after each test
  afterEach(() => {
    cleanup();
  });

  it('renders the component correctly', () => {
    render(<QuizCompletedView {...mockProps} />);
    
    // Check if the header is displayed
    expect(screen.getByText('Quiz Completed!')).toBeInTheDocument();
    
    // Check if the score is displayed correctly - use getByTestId instead of getByText
    const scoreElement = screen.getByTestId('score-value');
    expect(scoreElement).toHaveTextContent('2');
    expect(screen.getByText('/ 3')).toBeInTheDocument();
    
    // Check if the description is displayed
    expect(screen.getByText('You answered 2 out of 3 questions correctly.')).toBeInTheDocument();
    
    // Check if buttons are displayed
    expect(screen.getByText('Retake Quiz')).toBeInTheDocument();
    expect(screen.getByText('Track Progress')).toBeInTheDocument();
  });

  it('displays correct score with different values', () => {
    const perfectScoreProps = {
      ...mockProps,
      finalScore: 3
    };
    
    render(<QuizCompletedView {...perfectScoreProps} />);
    
    // Check if the perfect score is displayed correctly - use getByTestId
    const scoreElement = screen.getByTestId('score-value');
    expect(scoreElement).toHaveTextContent('3');
    expect(screen.getByText('/ 3')).toBeInTheDocument();
    expect(screen.getByText('You answered 3 out of 3 questions correctly.')).toBeInTheDocument();
    
    // Clean up and render with zero score
    cleanup();
    
    const zeroScoreProps = {
      ...mockProps,
      finalScore: 0
    };
    
    render(<QuizCompletedView {...zeroScoreProps} />);
    
    // Check if the zero score is displayed correctly
    const zeroScoreElement = screen.getByTestId('score-value');
    expect(zeroScoreElement).toHaveTextContent('0');
    expect(screen.getByText('/ 3')).toBeInTheDocument();
    expect(screen.getByText('You answered 0 out of 3 questions correctly.')).toBeInTheDocument();
  });

  it('calls handleRestartQuiz when Retake Quiz button is clicked', () => {
    render(<QuizCompletedView {...mockProps} />);
    
    // Find and click the Retake Quiz button
    const retakeButton = screen.getByText('Retake Quiz');
    fireEvent.click(retakeButton);
    
    // Verify that handleRestartQuiz was called
    expect(mockProps.handleRestartQuiz).toHaveBeenCalledTimes(1);
  });

  it('calls navigateToTrackProgress when Track Progress button is clicked', () => {
    render(<QuizCompletedView {...mockProps} />);
    
    // Find and click the Track Progress button
    const trackButton = screen.getByText('Track Progress');
    fireEvent.click(trackButton);
    
    // Verify that navigateToTrackProgress was called
    expect(mockProps.navigateToTrackProgress).toHaveBeenCalledTimes(1);
  });

  it('renders progress bar with correct width based on score', () => {
    const { container } = render(<QuizCompletedView {...mockProps} />);
    
    // Find the progress bar inner div
    const progressBar = container.querySelector('.bg-green-500');
    
    // Check that the width style is set correctly
    // 2/3 = ~66.67%
    expect(progressBar).toHaveStyle({ width: '66.66666666666666%' });
    
    // Clean up and render with different score
    cleanup();
    
    const perfectScoreProps = {
      ...mockProps,
      finalScore: 3
    };
    
    const { container: container2 } = render(<QuizCompletedView {...perfectScoreProps} />);
    const perfectProgressBar = container2.querySelector('.bg-green-500');
    
    // 3/3 = 100%
    expect(perfectProgressBar).toHaveStyle({ width: '100%' });
  });

  it('handles zero-length questions array', () => {
    const zeroQuestionsProps = {
      ...mockProps,
      questions: [],
      finalScore: 0
    };
    
    render(<QuizCompletedView {...zeroQuestionsProps} />);
    
    // Check if the component handles it gracefully - use getByTestId
    const scoreElement = screen.getByTestId('score-value');
    expect(scoreElement).toHaveTextContent('0');
    expect(screen.getByText('/ 0')).toBeInTheDocument();
    expect(screen.getByText('You answered 0 out of 0 questions correctly.')).toBeInTheDocument();
  });

  it('checks button styling', () => {
    render(<QuizCompletedView {...mockProps} />);
    
    // Check if the Retake Quiz button has the correct styling
    const retakeButton = screen.getByText('Retake Quiz');
    expect(retakeButton).toHaveClass('bg-green-500');
    expect(retakeButton).toHaveClass('hover:bg-green-600');
    expect(retakeButton).toHaveClass('text-white');
    expect(retakeButton).toHaveClass('font-bold');
    expect(retakeButton).toHaveClass('rounded-md');
    expect(retakeButton).toHaveClass('cursor-pointer');
    
    // Check if the Track Progress button has the correct styling
    const trackButton = screen.getByText('Track Progress');
    expect(trackButton).toHaveClass('bg-blue-500');
    expect(trackButton).toHaveClass('hover:bg-blue-600');
    expect(trackButton).toHaveClass('text-white');
    expect(trackButton).toHaveClass('font-bold');
    expect(trackButton).toHaveClass('rounded-md');
    expect(trackButton).toHaveClass('cursor-pointer');
  });

  it('checks overall layout structure', () => {
    const { container } = render(<QuizCompletedView {...mockProps} />);
    
    // Check that the main container has the correct class
    const mainDiv = container.firstChild;
    expect(mainDiv).toHaveClass('mt-4');
    
    // Check that the header has the correct classes
    const header = mainDiv.querySelector('h2');
    expect(header).toHaveClass('text-xl');
    expect(header).toHaveClass('font-bold');
    expect(header).toHaveClass('mb-2');
    
    // Check that the score container has the correct classes
    const scoreContainer = mainDiv.querySelector('.bg-gray-800');
    expect(scoreContainer).toHaveClass('p-4');
    expect(scoreContainer).toHaveClass('rounded-md');
    expect(scoreContainer).toHaveClass('mb-4');
    
    // Check that the buttons container has the correct class
    const buttonsContainer = mainDiv.querySelector('.flex');
    expect(buttonsContainer).toHaveClass('gap-2');
  });

  it('is accessible with keyboard navigation', () => {
    render(<QuizCompletedView {...mockProps} />);
    
    // Find buttons and check they're focusable
    const retakeButton = screen.getByText('Retake Quiz');
    retakeButton.focus();
    expect(document.activeElement).toBe(retakeButton);
    
    // Test that Enter key on retake button calls handleRestartQuiz
    // Use keyUp instead of keyDown for button activation
    fireEvent.keyUp(retakeButton, { key: 'Enter', code: 'Enter' });
    expect(mockProps.handleRestartQuiz).toHaveBeenCalledTimes(1);
    
    // Move focus to track progress button and test
    const trackButton = screen.getByText('Track Progress');
    trackButton.focus();
    expect(document.activeElement).toBe(trackButton);
    
    // Test that Enter key on track button calls navigateToTrackProgress
    fireEvent.keyUp(trackButton, { key: 'Enter', code: 'Enter' });
    expect(mockProps.navigateToTrackProgress).toHaveBeenCalledTimes(1);
  });

  it('handles questions with undefined length gracefully', () => {
    const undefinedQuestionsProps = {
      ...mockProps,
      questions: undefined,
      finalScore: 0
    };
    
    // This should not throw an error
    expect(() => render(<QuizCompletedView {...undefinedQuestionsProps} />)).not.toThrow();
  });

  it('handles large number of questions', () => {
    // Create a larger questions array
    const largeQuestions = Array(50).fill().map((_, index) => ({
      questionText: `Question ${index + 1}`,
      options: [
        { optionID: '1', optionText: 'Option A' },
        { optionID: '2', optionText: 'Option B' },
      ]
    }));
    
    const largeQuizProps = {
      ...mockProps,
      questions: largeQuestions,
      finalScore: 25
    };
    
    render(<QuizCompletedView {...largeQuizProps} />);
    
    // Verify the score is displayed correctly - use getByTestId
    const scoreElement = screen.getByTestId('score-value');
    expect(scoreElement).toHaveTextContent('25');
    expect(screen.getByText('/ 50')).toBeInTheDocument();
    expect(screen.getByText('You answered 25 out of 50 questions correctly.')).toBeInTheDocument();
    
    // Verify progress bar width
    const { container } = render(<QuizCompletedView {...largeQuizProps} />);
    const progressBar = container.querySelector('.bg-green-500');
    expect(progressBar).toHaveStyle({ width: '50%' });
  });
});