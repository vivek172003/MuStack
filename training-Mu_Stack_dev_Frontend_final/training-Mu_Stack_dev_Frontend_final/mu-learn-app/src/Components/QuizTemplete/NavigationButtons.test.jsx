import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import NavigationButtons from './NavigationButtons';

// Mock the ChevronLeft and ChevronRight components
vi.mock('../../assets/AssetsImport', () => ({
  ChevronLeft: () => <span data-testid="chevron-left-icon">←</span>,
  ChevronRight: () => <span data-testid="chevron-right-icon">→</span>
}));

describe('NavigationButtons', () => {
  // Mock props that will be reused across tests
  const mockProps = {
    currentQuestionIndex: 1,
    totalQuestions: 3,
    goToPrevious: vi.fn(),
    goToNext: vi.fn(),
    handleSubmit: vi.fn(),
    allQuestionsAnswered: false,
    isLoading: false
  };

  beforeEach(() => {
    // Reset all mocks before each test
    vi.resetAllMocks();
  });

  it('renders all buttons correctly', () => {
    render(<NavigationButtons {...mockProps} />);
    
    // Check if all buttons are displayed
    expect(screen.getByText('Previous')).toBeInTheDocument();
    expect(screen.getByText('Submit Quiz')).toBeInTheDocument();
    expect(screen.getByText('Next')).toBeInTheDocument();
    
    // Check if icons are displayed
    expect(screen.getByTestId('chevron-left-icon')).toBeInTheDocument();
    expect(screen.getByTestId('chevron-right-icon')).toBeInTheDocument();
  });

  it('disables previous button on first question', () => {
    const firstQuestionProps = {
      ...mockProps,
      currentQuestionIndex: 0
    };
    
    render(<NavigationButtons {...firstQuestionProps} />);
    
    // Check if previous button is disabled
    const previousButton = screen.getByText('Previous').closest('button');
    expect(previousButton).toBeDisabled();
    expect(previousButton).toHaveClass('opacity-50');
  });

  it('enables previous button when not on first question', () => {
    render(<NavigationButtons {...mockProps} />); // currentQuestionIndex is 1
    
    // Check if previous button is enabled
    const previousButton = screen.getByText('Previous').closest('button');
    expect(previousButton).not.toBeDisabled();
    expect(previousButton).not.toHaveClass('opacity-50');
  });

  it('disables next button on last question', () => {
    const lastQuestionProps = {
      ...mockProps,
      currentQuestionIndex: 2 // 0-indexed, so 2 is the last question in a 3-question quiz
    };
    
    render(<NavigationButtons {...lastQuestionProps} />);
    
    // Check if next button is disabled
    const nextButton = screen.getByText('Next').closest('button');
    expect(nextButton).toBeDisabled();
    expect(nextButton).toHaveClass('opacity-50');
  });

  it('enables next button when not on last question', () => {
    render(<NavigationButtons {...mockProps} />); // currentQuestionIndex is 1, not the last
    
    // Check if next button is enabled
    const nextButton = screen.getByText('Next').closest('button');
    expect(nextButton).not.toBeDisabled();
    expect(nextButton).not.toHaveClass('opacity-50');
  });

  it('disables submit button when not all questions are answered', () => {
    render(<NavigationButtons {...mockProps} />); // allQuestionsAnswered is false
    
    // Check if submit button is disabled
    const submitButton = screen.getByText('Submit Quiz').closest('button');
    expect(submitButton).toBeDisabled();
    expect(submitButton).toHaveClass('bg-gray-500');
    expect(submitButton).toHaveClass('cursor-not-allowed');
    expect(submitButton).not.toHaveClass('bg-red-500');
  });

  it('enables submit button when all questions are answered', () => {
    const allAnsweredProps = {
      ...mockProps,
      allQuestionsAnswered: true
    };
    
    render(<NavigationButtons {...allAnsweredProps} />);
    
    // Check if submit button is enabled
    const submitButton = screen.getByText('Submit Quiz').closest('button');
    expect(submitButton).not.toBeDisabled();
    expect(submitButton).toHaveClass('bg-red-500');
    expect(submitButton).toHaveClass('cursor-pointer');
    expect(submitButton).not.toHaveClass('bg-gray-500');
  });

  it('shows loading state when isLoading is true', () => {
    const loadingProps = {
      ...mockProps,
      isLoading: true
    };
    
    render(<NavigationButtons {...loadingProps} />);
    
    // Check if submit button shows loading text
    expect(screen.getByText('Submitting...')).toBeInTheDocument();
    expect(screen.queryByText('Submit Quiz')).not.toBeInTheDocument();
    
    // Check if submit button is disabled
    const submitButton = screen.getByText('Submitting...').closest('button');
    expect(submitButton).toBeDisabled();
  });

  it('disables submit button when isLoading is true even if all questions are answered', () => {
    const loadingAndAnsweredProps = {
      ...mockProps,
      isLoading: true,
      allQuestionsAnswered: true
    };
    
    render(<NavigationButtons {...loadingAndAnsweredProps} />);
    
    // Check if submit button is disabled
    const submitButton = screen.getByText('Submitting...').closest('button');
    expect(submitButton).toBeDisabled();
    expect(submitButton).toHaveClass('bg-gray-500');
    expect(submitButton).toHaveClass('cursor-not-allowed');
  });

  it('calls goToPrevious when previous button is clicked', () => {
    render(<NavigationButtons {...mockProps} />);
    
    // Find and click the previous button
    const previousButton = screen.getByText('Previous').closest('button');
    fireEvent.click(previousButton);
    
    // Verify that goToPrevious was called
    expect(mockProps.goToPrevious).toHaveBeenCalledTimes(1);
  });

  it('calls goToNext when next button is clicked', () => {
    render(<NavigationButtons {...mockProps} />);
    
    // Find and click the next button
    const nextButton = screen.getByText('Next').closest('button');
    fireEvent.click(nextButton);
    
    // Verify that goToNext was called
    expect(mockProps.goToNext).toHaveBeenCalledTimes(1);
  });

  it('calls handleSubmit when submit button is clicked', () => {
    const allAnsweredProps = {
      ...mockProps,
      allQuestionsAnswered: true
    };
    
    render(<NavigationButtons {...allAnsweredProps} />);
    
    // Find and click the submit button
    const submitButton = screen.getByText('Submit Quiz').closest('button');
    fireEvent.click(submitButton);
    
    // Verify that handleSubmit was called
    expect(mockProps.handleSubmit).toHaveBeenCalledTimes(1);
  });

  it('does not call handleSubmit when disabled submit button is clicked', () => {
    render(<NavigationButtons {...mockProps} />); // allQuestionsAnswered is false
    
    // Find and try to click the submit button
    const submitButton = screen.getByText('Submit Quiz').closest('button');
    fireEvent.click(submitButton);
    
    // Verify that handleSubmit was not called
    expect(mockProps.handleSubmit).not.toHaveBeenCalled();
  });

  it('renders with correct layout and spacing', () => {
    const { container } = render(<NavigationButtons {...mockProps} />);
    
    // Check that the main container has the correct classes
    const mainDiv = container.firstChild;
    expect(mainDiv).toHaveClass('mt-6');
    expect(mainDiv).toHaveClass('flex');
    expect(mainDiv).toHaveClass('justify-between');
    expect(mainDiv).toHaveClass('items-center');
    expect(mainDiv).toHaveClass('gap-4');
  });

  it('maintains accessibility with keyboard navigation', async () => {
    const user = userEvent.setup();
    render(<NavigationButtons {...mockProps} />);
  
    const nextButton = screen.getByRole('button', { name: /next/i });
    nextButton.focus();
    await user.keyboard('{Enter}');
  
    expect(mockProps.goToNext).toHaveBeenCalledTimes(1);
  });

  it('handles single question quiz correctly', () => {
    const singleQuestionProps = {
      ...mockProps,
      currentQuestionIndex: 0,
      totalQuestions: 1
    };
    
    render(<NavigationButtons {...singleQuestionProps} />);
    
    // Both navigation buttons should be disabled
    const previousButton = screen.getByText('Previous').closest('button');
    expect(previousButton).toBeDisabled();
    
    const nextButton = screen.getByText('Next').closest('button');
    expect(nextButton).toBeDisabled();
  });
});