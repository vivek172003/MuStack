import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import QuizSidebar from './QuizSidebar'; // Update the path as needed
import { getQuestionButtonClass } from './quizHelpers'; // Update the path as needed

// Mock the assets
vi.mock('../../assets/AssetsImport', () => ({
  ChevronLeft: () => <div data-testid="chevron-left">ChevronLeft</div>,
  ChevronRight: () => <div data-testid="chevron-right">ChevronRight</div>,
  BookOpen: () => <div data-testid="book-open">BookOpen</div>
}));

// Mock the helper function
vi.mock('./quizHelpers', () => ({
  getQuestionButtonClass: vi.fn().mockReturnValue('mocked-class')
}));

describe('QuizSidebar', () => {
  // Common props for testing
  const defaultProps = {
    isOpen: true,
    setIsOpen: vi.fn(),
    showInstructions: false,
    questions: [
      { id: 1, text: 'Question 1' },
      { id: 2, text: 'Question 2' },
      { id: 3, text: 'Question 3' }
    ],
    currentQuestionIndex: 0,
    selectedAnswers: [null, 'answer', null],
    visitedQuestions: [0, 1],
    isSubmitted: false,
    toggleInstructions: vi.fn(),
    currentQuestionSetter: vi.fn()
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render correctly when open', () => {
    render(<QuizSidebar {...defaultProps} />);
    
    // Check if the sidebar title is displayed
    expect(screen.getByText('Quiz')).toBeInTheDocument();
    expect(screen.getByText('Questions')).toBeInTheDocument();
    
    // Check if the collapse button is present
    expect(screen.getByLabelText('Collapse sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('chevron-left')).toBeInTheDocument();
    
    // Check if the question buttons are rendered
    expect(screen.getAllByRole('button').length).toBe(5); // 3 questions + collapse button + instructions button
    
    // Check if the instructions button is displayed
    expect(screen.getByText('Instructions')).toBeInTheDocument();
  });

  it('should render correctly when closed', () => {
    render(<QuizSidebar {...defaultProps} isOpen={false} />);
    
    // Check if the vertical text is displayed
    expect(screen.getByText('Quiz')).toBeInTheDocument();
    expect(screen.getByText('Questions')).toBeInTheDocument();
    
    // Check if the expand button is present
    expect(screen.getByLabelText('Expand sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('chevron-right')).toBeInTheDocument();
    
    // The question buttons should not be rendered when closed
    expect(screen.queryByText('Instructions')).not.toBeInTheDocument();
  });

  it('should render correctly when instructions are shown', () => {
    render(<QuizSidebar {...defaultProps} showInstructions={true} />);
    
    // The collapse button should not be visible
    expect(screen.queryByLabelText('Collapse sidebar')).not.toBeInTheDocument();
    expect(screen.queryByTestId('chevron-left')).not.toBeInTheDocument();
    
    // The questions and instructions button should not be visible
    expect(screen.queryByText('Instructions')).not.toBeInTheDocument();
  });

  it('should call setIsOpen when toggle button is clicked', () => {
    render(<QuizSidebar {...defaultProps} />);
    
    // Click the toggle button
    fireEvent.click(screen.getByLabelText('Collapse sidebar'));
    
    // Check if setIsOpen was called with the correct argument
    expect(defaultProps.setIsOpen).toHaveBeenCalledWith(false);
  });

  it('should call toggleInstructions when instructions button is clicked', () => {
    render(<QuizSidebar {...defaultProps} />);
    
    // Click the instructions button
    fireEvent.click(screen.getByText('Instructions'));
    
    // Check if toggleInstructions was called
    expect(defaultProps.toggleInstructions).toHaveBeenCalled();
  });

  it('should call currentQuestionSetter with correct index when question button is clicked', () => {
    render(<QuizSidebar {...defaultProps} />);
    
    // Click the second question button (index 1)
    fireEvent.click(screen.getByText('2'));
    
    // Check if currentQuestionSetter was called with the correct index
    expect(defaultProps.currentQuestionSetter).toHaveBeenCalledWith(1);
  });

  it('should disable buttons when quiz is submitted', () => {
    render(<QuizSidebar {...defaultProps} isSubmitted={true} />);
    
    // Check if the toggle button is disabled
    expect(screen.getByLabelText('Collapse sidebar')).toBeDisabled();
    
    // Check if question buttons are disabled
    const questionButtons = screen.getAllByRole('button').filter(
      button => button.textContent === '1' || button.textContent === '2' || button.textContent === '3'
    );
    
    questionButtons.forEach(button => {
      expect(button).toBeDisabled();
    });
  });

  it('should use getQuestionButtonClass for each question', () => {
    render(<QuizSidebar {...defaultProps} />);
    
    // Check if getQuestionButtonClass was called for each question with the correct arguments
    expect(getQuestionButtonClass).toHaveBeenCalledTimes(3);
    expect(getQuestionButtonClass).toHaveBeenNthCalledWith(
      1, 0, defaultProps.currentQuestionIndex, defaultProps.selectedAnswers, defaultProps.visitedQuestions
    );
    expect(getQuestionButtonClass).toHaveBeenNthCalledWith(
      2, 1, defaultProps.currentQuestionIndex, defaultProps.selectedAnswers, defaultProps.visitedQuestions
    );
    expect(getQuestionButtonClass).toHaveBeenNthCalledWith(
      3, 2, defaultProps.currentQuestionIndex, defaultProps.selectedAnswers, defaultProps.visitedQuestions
    );
  });

  it('should apply correct width class based on isOpen prop', () => {
    const { rerender } = render(<QuizSidebar {...defaultProps} />);
    
    const sidebarOpen = screen.getByTestId('quiz-sidebar');
    expect(sidebarOpen).toHaveClass('w-64');
  
    rerender(<QuizSidebar {...defaultProps} isOpen={false} />);
    const sidebarClosed = screen.getByTestId('quiz-sidebar');
    expect(sidebarClosed).toHaveClass('w-16');
  });
  

  it('should have correct button positions based on isOpen prop', () => {
    const { rerender } = render(<QuizSidebar {...defaultProps} />);
    
    // When open, the button should be positioned at top-right
    const buttonOpen = screen.getByLabelText('Collapse sidebar');
    expect(buttonOpen).toHaveClass('absolute top-4 right-4 z-50');
    
    // When closed, the button should be positioned at center-right
    rerender(<QuizSidebar {...defaultProps} isOpen={false} />);
    const buttonClosed = screen.getByLabelText('Expand sidebar');
    expect(buttonClosed).toHaveClass('absolute top-10 transform -translate-y-1/2');
  });

  it('should apply cursor-not-allowed class when isSubmitted is true', () => {
    render(<QuizSidebar {...defaultProps} isSubmitted={true} />);
    
    const toggleButton = screen.getByLabelText('Collapse sidebar');
    expect(toggleButton).toHaveClass('cursor-not-allowed');
    expect(toggleButton).toHaveClass('opacity-50');
  });

  it('should not apply cursor-not-allowed class when isSubmitted is false', () => {
    render(<QuizSidebar {...defaultProps} />);
    
    const toggleButton = screen.getByLabelText('Collapse sidebar');
    expect(toggleButton).not.toHaveClass('cursor-not-allowed');
    expect(toggleButton).not.toHaveClass('opacity-50');
  });
});