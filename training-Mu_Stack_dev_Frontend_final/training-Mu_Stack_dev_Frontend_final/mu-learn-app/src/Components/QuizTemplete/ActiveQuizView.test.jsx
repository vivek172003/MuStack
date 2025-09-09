import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import ActiveQuizView from './ActiveQuizView';

describe('ActiveQuizView', () => {
  // Mock props that will be reused across tests
  const mockQuestions = [
    {
      questionText: 'What is React?',
      options: [
        { optionID: '1', optionText: 'A JavaScript library' },
        { optionID: '2', optionText: 'A programming language' },
        { optionID: '3', optionText: 'A database' },
        { optionID: '4', optionText: 'A server' }
      ]
    },
    {
      questionText: 'Which hook is used for side effects in React?',
      options: [
        { optionID: '1', optionText: 'useState' },
        { optionID: '2', optionText: 'useEffect' },
        { optionID: '3', optionText: 'useContext' },
        { optionID: '4', optionText: 'useReducer' }
      ]
    }
  ];

  const mockProps = {
    questions: mockQuestions,
    currentQuestionIndex: 0,
    selectedAnswers: [null, null],
    allQuestionsAnswered: false,
    handleAnswerSelect: vi.fn(),
    goToPrevious: vi.fn(),
    goToNext: vi.fn(),
    handleSubmit: vi.fn(),
    isLoading: false
  };

  beforeEach(() => {
    // Reset all mocks before each test
    vi.resetAllMocks();
  });

  it('renders the component correctly', () => {
    render(<ActiveQuizView {...mockProps} />);
    
    // Verify question counter is displayed correctly
    expect(screen.getByText('Question 1 of 2')).toBeInTheDocument();
    
    // Verify question text is displayed
    expect(screen.getByText('What is React?')).toBeInTheDocument();
    
    // Verify all options for the current question are displayed
    expect(screen.getByText('A JavaScript library')).toBeInTheDocument();
    expect(screen.getByText('A programming language')).toBeInTheDocument();
    expect(screen.getByText('A database')).toBeInTheDocument();
    expect(screen.getByText('A server')).toBeInTheDocument();
    
    // Verify answered questions count
    expect(screen.getByText('0/2 answered')).toBeInTheDocument();
  });

  it('displays correct "questions answered" status', () => {
    const propsWithSomeAnswered = {
      ...mockProps,
      selectedAnswers: ['1', null]
    };
    
    render(<ActiveQuizView {...propsWithSomeAnswered} />);
    expect(screen.getByText('1/2 answered')).toBeInTheDocument();
    
    // Test when all questions are answered
    const propsWithAllAnswered = {
      ...mockProps,
      selectedAnswers: ['1', '2'],
      allQuestionsAnswered: true
    };
    
    render(<ActiveQuizView {...propsWithAllAnswered} />);
    expect(screen.getByText('All questions answered')).toBeInTheDocument();
  });

  it('selects an answer when clicked', () => {
    render(<ActiveQuizView {...mockProps} />);
    
    const optionButton = screen.getByText('A JavaScript library');
    fireEvent.click(optionButton);
    
    expect(mockProps.handleAnswerSelect).toHaveBeenCalledWith('1');
    expect(mockProps.handleAnswerSelect).toHaveBeenCalledTimes(1);
  });

  it('displays selected answer with different styling', () => {
    const propsWithSelectedAnswer = {
      ...mockProps,
      selectedAnswers: ['1', null]
    };
    
    const { container } = render(<ActiveQuizView {...propsWithSelectedAnswer} />);
    
    // Find the selected option (should have purple background)
    const selectedOption = screen.getByText('A JavaScript library').closest('button');
    expect(selectedOption).toHaveClass('bg-purple-500');
    
    // Check that other options don't have the selected class
    const unselectedOption = screen.getByText('A programming language').closest('button');
    expect(unselectedOption).not.toHaveClass('bg-purple-500');
    expect(unselectedOption).toHaveClass('bg-gray-700');
  });

  it('navigates to the next question', () => {
    render(<ActiveQuizView {...mockProps} />);
    
    // Find and click the next button
    const nextButton = screen.getByText('Next');
    fireEvent.click(nextButton);
    
    expect(mockProps.goToNext).toHaveBeenCalledTimes(1);
  });

  it('navigates to the previous question', () => {
    const propsNotFirstQuestion = {
      ...mockProps,
      currentQuestionIndex: 1
    };
    
    render(<ActiveQuizView {...propsNotFirstQuestion} />);
    
    // Find and click the previous button
    const prevButton = screen.getByText('Previous');
    fireEvent.click(prevButton);
    
    expect(mockProps.goToPrevious).toHaveBeenCalledTimes(1);
  });

  it('renders the second question correctly', () => {
    const propsSecondQuestion = {
      ...mockProps,
      currentQuestionIndex: 1
    };
    
    render(<ActiveQuizView {...propsSecondQuestion} />);
    
    // Verify question counter is updated
    expect(screen.getByText('Question 2 of 2')).toBeInTheDocument();
    
    // Verify second question text is displayed
    expect(screen.getByText('Which hook is used for side effects in React?')).toBeInTheDocument();
    
    // Verify options for the second question
    expect(screen.getByText('useState')).toBeInTheDocument();
    expect(screen.getByText('useEffect')).toBeInTheDocument();
    expect(screen.getByText('useContext')).toBeInTheDocument();
    expect(screen.getByText('useReducer')).toBeInTheDocument();
  });

  it('handles submit when on the last question', () => {
    const propsLastQuestion = {
      ...mockProps,
      currentQuestionIndex: 1,
      allQuestionsAnswered: true
    };
    
    render(<ActiveQuizView {...propsLastQuestion} />);
    
    // Find and click the Submit button (which appears on the last question)
    const submitButton = screen.getByText('Submit Quiz');
    fireEvent.click(submitButton);
    
    expect(mockProps.handleSubmit).toHaveBeenCalledTimes(1);
  });

  it('disables Submit button when not all questions are answered', () => {
    const propsLastQuestion = {
      ...mockProps,
      currentQuestionIndex: 1, // Last question
      allQuestionsAnswered: false // Not all questions answered
    };
    
    render(<ActiveQuizView {...propsLastQuestion} />);
    
    // The Submit button should be disabled
    const submitButton = screen.getByText('Submit Quiz');
    expect(submitButton).toBeDisabled();
  });

  it('enables Submit button when all questions are answered', () => {
    const propsAllAnswered = {
      ...mockProps,
      currentQuestionIndex: 1, // Last question
      selectedAnswers: ['1', '2'],
      allQuestionsAnswered: true
    };
    
    render(<ActiveQuizView {...propsAllAnswered} />);
    
    // The Submit button should be enabled
    const submitButton = screen.getByText('Submit Quiz');
    expect(submitButton).not.toBeDisabled();
  });

  it('shows loading state when isLoading is true', () => {
    const propsLoading = {
      ...mockProps,
      isLoading: true,
      currentQuestionIndex: 1, // Last question
      allQuestionsAnswered: true
    };
    
    render(<ActiveQuizView {...propsLoading} />);
    
    // Check that the submit button is disabled during loading
    const submitButton = screen.getByText('Submitting...');
    expect(submitButton).toBeDisabled();
  });

  it('handles questions with long text', () => {
    const longTextQuestion = {
      ...mockProps,
      questions: [
        {
          questionText: 'This is a very long question text that should still display properly in the UI. This tests the overflow and wrapping capabilities of the question container to ensure that long questions are still readable and don\'t break the layout of the component.',
          options: mockQuestions[0].options
        },
        mockQuestions[1]
      ]
    };
    
    render(<ActiveQuizView {...longTextQuestion} />);
    
    // Verify the long question text is displayed
    expect(screen.getByText(/This is a very long question text/)).toBeInTheDocument();
  });

  it('handles options with long text', () => {
    const longTextOptions = {
      ...mockProps,
      questions: [
        {
          questionText: 'What is React?',
          options: [
            { optionID: '1', optionText: 'A JavaScript library for building user interfaces that allows developers to create reusable UI components and manage state efficiently in single-page applications.' },
            ...mockQuestions[0].options.slice(1)
          ]
        },
        mockQuestions[1]
      ]
    };
    
    render(<ActiveQuizView {...longTextOptions} />);
    
    // Verify the long option text is displayed
    expect(screen.getByText(/A JavaScript library for building user interfaces/)).toBeInTheDocument();
  });

  it('handles edge case with no questions', () => {
    const propsNoQuestions = {
      ...mockProps,
      questions: []
    };
    
    render(<ActiveQuizView {...propsNoQuestions} />);
    
    // Should display "Question 1 of 0" or similar
    expect(screen.getByText('Question 1 of 0')).toBeInTheDocument();
    
    // Should display "Loading question..." as there's no current question
    expect(screen.getByText('Loading question...')).toBeInTheDocument();
  });

  it('handles edge case with no options for a question', () => {
    const propsNoOptions = {
      ...mockProps,
      questions: [
        {
          questionText: 'What is React?',
          options: [] // No options
        }
      ]
    };
    
    render(<ActiveQuizView {...propsNoOptions} />);
    
    // Should display the question but no option buttons
    expect(screen.getByText('What is React?')).toBeInTheDocument();
    // No option buttons should be rendered
    expect(screen.queryByRole('button', { name: /JavaScript/i })).not.toBeInTheDocument();
  });
});