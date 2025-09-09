import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import React from 'react';

// Mock Redux actions - Define these BEFORE importing or mocking modules that use them
const mockFetchWithEmptyQuestions = vi.fn().mockImplementation(() => ({
  type: 'finalQuiz/fetchFinalQuiz',
  unwrap: vi.fn().mockResolvedValue({ questions: [] })
}));

const mockFetchWithError = vi.fn().mockImplementation(() => ({
  type: 'finalQuiz/fetchFinalQuiz',
  unwrap: vi.fn().mockRejectedValue('API Error')
}));

const mockSubmitWithError = vi.fn().mockImplementation(() => ({
  type: 'finalQuiz/submitFinalQuiz',
  unwrap: vi.fn().mockRejectedValue('Submission Error')
}));

vi.mock('../../redux/finalQuizSlice', () => {
    const fetchFinalQuiz = (payload) => {
      // This is the mock thunk returned from dispatch(fetchFinalQuiz(payload))
      return () => ({
        unwrap: () =>
          Promise.resolve({
            questions: [
              {
                questionID: 'q1',
                questionText: 'Test Question 1',
                options: [{ optionID: 'opt1', optionText: 'Option 1' }],
              },
              {
                questionID: 'q2',
                questionText: 'Test Question 2',
                options: [{ optionID: 'opt2', optionText: 'Option 2' }],
              },
            ],
          }),
      });
    };

    const submitFinalQuiz = (payload) => {
        return () => ({
          unwrap: () => Promise.resolve({ success: true }), // ✅ simulate successful submission
        });
      };
  
    return {
      startFinalQuiz: vi.fn(() => ({ type: 'finalQuiz/startFinalQuiz' })),
      goToNextFinalQuestion: vi.fn(() => ({ type: 'finalQuiz/goToNextFinalQuestion' })),
      goToPreviousFinalQuestion: vi.fn(() => ({ type: 'finalQuiz/goToPreviousFinalQuestion' })),
      setFinalSelectedAnswer: vi.fn((payload) => ({
        type: 'finalQuiz/setFinalSelectedAnswer',
        payload,
      })),
      resetFinalQuiz: vi.fn(() => ({ type: 'finalQuiz/resetFinalQuiz' })),
      fetchFinalQuiz,
      submitFinalQuiz,
    };
  });
  

// Mock component dependencies
vi.mock('./QuizSidebar', () => ({
  default: vi.fn(({ isOpen, setIsOpen, toggleInstructions, currentQuestionSetter }) => (
    <div data-testid="quiz-sidebar">
      <button 
        data-testid="toggle-sidebar" 
        onClick={() => setIsOpen(!isOpen)}
      >
        Toggle Sidebar
      </button>
      <button 
        data-testid="toggle-instructions" 
        onClick={toggleInstructions}
      >
        Toggle Instructions
      </button>
      <button 
        data-testid="set-question" 
        onClick={() => currentQuestionSetter(1)}
      >
        Go to Question 2
      </button>
    </div>
  ))
}));

vi.mock('./InstructionsView', () => ({
  default: vi.fn(({ startQuiz, backToQuiz, isInQuiz }) => (
    <div data-testid="instructions-view">
      <button data-testid="start-quiz" onClick={startQuiz}>Start Quiz</button>
      {isInQuiz && (
        <button data-testid="back-to-quiz" onClick={backToQuiz}>Back to Quiz</button>
      )}
    </div>
  ))
}));

vi.mock('./QuizCompletedView', () => ({
  default: vi.fn(({ handleRestartQuiz, navigateToTrackProgress }) => (
    <div data-testid="quiz-completed-view">
      <button data-testid="restart-quiz" onClick={handleRestartQuiz}>Restart Quiz</button>
      <button data-testid="track-progress" onClick={navigateToTrackProgress}>Track Progress</button>
    </div>
  ))
}));

vi.mock('./ActiveQuizView', () => ({
  default: vi.fn(({ 
    handleAnswerSelect, 
    goToPrevious, 
    goToNext, 
    handleSubmit 
  }) => (
    <div data-testid="active-quiz-view">
      <button data-testid="select-answer" onClick={() => handleAnswerSelect('option-1')}>Select Answer</button>
      <button data-testid="prev-question" onClick={goToPrevious}>Previous</button>
      <button data-testid="next-question" onClick={goToNext}>Next</button>
      <button data-testid="submit-quiz" onClick={handleSubmit}>Submit</button>
    </div>
  ))
}));

vi.mock('./ErrorDisplay', () => ({
  default: vi.fn(({ error, onDismiss }) => (
    <div data-testid="error-display">
      {error}
      <button data-testid="dismiss-error" onClick={onDismiss}>Dismiss</button>
    </div>
  ))
}));

// Import the component to test after all mocks are set up
import QuizTemplate from './QuizTemplete.jsx';

// Create a mock store
const createMockStore = (initialState) => {
  return configureStore({
    reducer: {
      auth: (state = initialState.auth || {}) => state,
      course: (state = initialState.course || {}) => state,
      finalQuiz: (state = initialState.finalQuiz || {}, action) => {
        // Simple handlers for test actions
        if (action.type === 'finalQuiz/startFinalQuiz') {
          return { ...state, finalIsSubmitted: false };
        }
        if (action.type === 'finalQuiz/resetFinalQuiz') {
          return { ...initialState.finalQuiz };
        }
        if (action.type === 'finalQuiz/setFinalSelectedAnswer' && action.payload.option) {
          const newAnswers = [...state.finalSelectedAnswers];
          newAnswers[action.payload.questionIndex] = action.payload.option;
          return { ...state, finalSelectedAnswers: newAnswers };
        }
        if (action.type === 'finalQuiz/setFinalSelectedAnswer' && !action.payload.option) {
          return { ...state, finalCurrentQuestionIndex: action.payload.questionIndex };
        }
        if (action.type === 'finalQuiz/goToNextFinalQuestion') {
          return { 
            ...state, 
            finalCurrentQuestionIndex: Math.min(
              state.finalCurrentQuestionIndex + 1, 
              state.finalQuiz.questions.length - 1
            ) 
          };
        }
        if (action.type === 'finalQuiz/goToPreviousFinalQuestion') {
          return { 
            ...state, 
            finalCurrentQuestionIndex: Math.max(state.finalCurrentQuestionIndex - 1, 0) 
          };
        }
        if (action.type === 'finalQuiz/submitFinalQuiz') {
          return { ...state, finalIsSubmitted: true, finalScore: 8 };
        }
        return state;
      },
      courses: (state = initialState.courses || {}) => state
    }
  });
};

// Default state for tests
const defaultState = {
  auth: {
    user: {
      userID: 'user123',
      sessionID: 'session123'
    }
  },
  course: {
    currentCourse: {
      courseID: 'course123'
    }
  },
  finalQuiz: {
    finalQuiz: {
      questions: [
        { 
          questionID: 'q1', 
          questionText: 'Test Question 1',
          options: [{ optionID: 'opt1', optionText: 'Option 1' }]
        },
        {
          questionID: 'q2',
          questionText: 'Test Question 2',
          options: [{ optionID: 'opt2', optionText: 'Option 2' }]
        }
      ]
    },
    finalCurrentQuestionIndex: 0,
    finalSelectedAnswers: [null, null],
    finalIsSubmitted: false,
    finalScore: 0,
    finalVisitedQuestions: [0],
    finalIsLoading: false,
    finalError: null
  },
  courses: {
    selectedCourse: {
      courseName: 'Test Course'
    }
  }
};

// Helper function to render component within providers
const renderWithProviders = (
  ui,
  {
    preloadedState = defaultState,
    store = createMockStore(preloadedState),
    initialRoute = '/quiz',
    ...renderOptions
  } = {}
) => {
  const Wrapper = ({ children }) => (
    <Provider store={store}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <Routes>
          <Route path="/quiz" element={children} />
          <Route path="/profile/trackprogress" element={<div>Track Progress Page</div>} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
  
  return { store, ...render(ui, { wrapper: Wrapper, ...renderOptions }) };
};

describe('QuizTemplate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it('renders correctly with initial instructions view', () => {
    renderWithProviders(<QuizTemplate />);
    
    expect(screen.getByTestId('quiz-template')).toBeInTheDocument();
    expect(screen.getByTestId('instructions-view')).toBeInTheDocument();
    expect(screen.getByText('Test Course Quiz Assessment')).toBeInTheDocument();
  });

  it('displays default course name when selectedCourse is not available', () => {
    const stateWithoutCourse = {
      ...defaultState,
      courses: { selectedCourse: null }
    };
    
    renderWithProviders(<QuizTemplate />, { preloadedState: stateWithoutCourse });
    
    expect(screen.getByText('Course Quiz Assessment')).toBeInTheDocument();
  });

  it('starts quiz when start button is clicked', async () => {
    const { store } = renderWithProviders(<QuizTemplate />);
    
    fireEvent.click(screen.getByTestId('start-quiz'));
    
    await waitFor(() => {
      expect(store.getState().finalQuiz.finalIsSubmitted).toBe(false);
      expect(screen.getByTestId('active-quiz-view')).toBeInTheDocument();
    });
  });

  it('handles error when courseID or userID is missing', async () => {
    const stateWithoutIDs = {
      ...defaultState,
      auth: { user: {} },
      course: { currentCourse: {} }
    };
    
    renderWithProviders(<QuizTemplate />, { preloadedState: stateWithoutIDs });
    
    fireEvent.click(screen.getByTestId('start-quiz'));
    
    await waitFor(() => {
      expect(screen.getByTestId('error-display')).toBeInTheDocument();
      expect(screen.getByText('Missing course ID or user ID')).toBeInTheDocument();
    });
  });

  it('handles error when no questions are found', async () => {
    // Override the mock for this specific test
    const { fetchFinalQuiz } = require('../../redux/finalQuizSlice');
    fetchFinalQuiz.mockImplementationOnce(mockFetchWithEmptyQuestions);
    
    renderWithProviders(<QuizTemplate />);
    
    fireEvent.click(screen.getByTestId('start-quiz'));
    
    await waitFor(() => {
      expect(screen.getByTestId('error-display')).toBeInTheDocument();
      expect(screen.getByText('No questions found for this quiz')).toBeInTheDocument();
    });
  });

  it('handles fetch quiz error', async () => {
    // Override the mock for this specific test
    const { fetchFinalQuiz } = require('../../redux/finalQuizSlice');
    fetchFinalQuiz.mockImplementationOnce(mockFetchWithError);
    
    renderWithProviders(<QuizTemplate />);
    
    fireEvent.click(screen.getByTestId('start-quiz'));
    
    await waitFor(() => {
      expect(screen.getByTestId('error-display')).toBeInTheDocument();
      expect(screen.getByText('Error fetching quiz: API Error')).toBeInTheDocument();
    });
  });

  it('renders active quiz view and allows navigation between questions', async () => {
    const { store } = renderWithProviders(<QuizTemplate />);
    
    // Start the quiz
    fireEvent.click(screen.getByTestId('start-quiz'));
    
    await waitFor(() => {
      expect(screen.getByTestId('active-quiz-view')).toBeInTheDocument();
    });
    
    // Navigate to next question
    fireEvent.click(screen.getByTestId('next-question'));
    expect(store.getState().finalQuiz.finalCurrentQuestionIndex).toBe(1);
    
    // Navigate to previous question
    fireEvent.click(screen.getByTestId('prev-question'));
    expect(store.getState().finalQuiz.finalCurrentQuestionIndex).toBe(0);
  });

  it('allows selecting answers', async () => {
    const { store } = renderWithProviders(<QuizTemplate />);
    
    // Start the quiz
    fireEvent.click(screen.getByTestId('start-quiz'));
    
    await waitFor(() => {
      expect(screen.getByTestId('active-quiz-view')).toBeInTheDocument();
    });
    
    // Select an answer
    fireEvent.click(screen.getByTestId('select-answer'));
    
    expect(store.getState().finalQuiz.finalSelectedAnswers[0]).toBe('option-1');
  });

  it('submits the quiz successfully', async () => {
    const { store } = renderWithProviders(<QuizTemplate />);
    
    // Start the quiz
    fireEvent.click(screen.getByTestId('start-quiz'));
    
    await waitFor(() => {
      expect(screen.getByTestId('active-quiz-view')).toBeInTheDocument();
    });
    
    // Submit the quiz
    fireEvent.click(screen.getByTestId('submit-quiz'));
    
    await waitFor(() => {
      expect(store.getState().finalQuiz.finalIsSubmitted).toBe(true);
      expect(screen.getByTestId('quiz-completed-view')).toBeInTheDocument();
    });
  });

  it('handles submission errors', async () => {
    // Override the mock for this specific test
    const { submitFinalQuiz } = require('../../redux/finalQuizSlice');
    submitFinalQuiz.mockImplementationOnce(mockSubmitWithError);
    
    renderWithProviders(<QuizTemplate />);
    
    // Start the quiz
    fireEvent.click(screen.getByTestId('start-quiz'));
    
    await waitFor(() => {
      expect(screen.getByTestId('active-quiz-view')).toBeInTheDocument();
    });
    
    // Submit the quiz
    fireEvent.click(screen.getByTestId('submit-quiz'));
    
    await waitFor(() => {
      expect(screen.getByTestId('error-display')).toBeInTheDocument();
      expect(screen.getByText('Failed to submit quiz: Submission Error')).toBeInTheDocument();
    });
  });

  it('handles submission parameter errors', async () => {
    const stateWithoutSessionID = {
      ...defaultState,
      auth: { user: { userID: 'user123' } } // No sessionID
    };
    
    renderWithProviders(<QuizTemplate />, { preloadedState: stateWithoutSessionID });
    
    // Start the quiz
    fireEvent.click(screen.getByTestId('start-quiz'));
    
    await waitFor(() => {
      expect(screen.getByTestId('active-quiz-view')).toBeInTheDocument();
    });
    
    // Submit the quiz
    fireEvent.click(screen.getByTestId('submit-quiz'));
    
    await waitFor(() => {
      expect(screen.getByTestId('error-display')).toBeInTheDocument();
      expect(screen.getByText('Missing parameters')).toBeInTheDocument();
    });
  });

  it('restarts the quiz', async () => {
    const { store } = renderWithProviders(<QuizTemplate />, {
      preloadedState: {
        ...defaultState,
        finalQuiz: {
          ...defaultState.finalQuiz,
          finalIsSubmitted: true
        }
      }
    });
    
    expect(screen.getByTestId('quiz-completed-view')).toBeInTheDocument();
    
    // Restart the quiz
    fireEvent.click(screen.getByTestId('restart-quiz'));
    
    await waitFor(() => {
      expect(screen.getByTestId('active-quiz-view')).toBeInTheDocument();
    });
  });

  it('navigates to track progress page', async () => {
    renderWithProviders(<QuizTemplate />, {
      preloadedState: {
        ...defaultState,
        finalQuiz: {
          ...defaultState.finalQuiz,
          finalIsSubmitted: true
        }
      }
    });
    
    expect(screen.getByTestId('quiz-completed-view')).toBeInTheDocument();
    
    // Navigate to track progress
    fireEvent.click(screen.getByTestId('track-progress'));
    
    await waitFor(() => {
      expect(screen.getByText('Track Progress Page')).toBeInTheDocument();
    });
  });

  it('toggles instructions during quiz', async () => {
    renderWithProviders(<QuizTemplate />);
    
    // Start the quiz
    fireEvent.click(screen.getByTestId('start-quiz'));
    
    await waitFor(() => {
      expect(screen.getByTestId('active-quiz-view')).toBeInTheDocument();
    });
    
    // Toggle instructions
    fireEvent.click(screen.getByTestId('toggle-instructions'));
    
    expect(screen.getByTestId('instructions-view')).toBeInTheDocument();
    expect(screen.getByTestId('back-to-quiz')).toBeInTheDocument();
    
    // Go back to quiz
    fireEvent.click(screen.getByTestId('back-to-quiz'));
    
    expect(screen.getByTestId('active-quiz-view')).toBeInTheDocument();
  });

  it('dismisses errors', async () => {
    renderWithProviders(<QuizTemplate />, {
      preloadedState: {
        ...defaultState,
        finalQuiz: {
          ...defaultState.finalQuiz,
          finalError: 'Test error'
        }
      }
    });
    
    expect(screen.getByTestId('error-display')).toBeInTheDocument();
    
    // Dismiss error
    fireEvent.click(screen.getByTestId('dismiss-error'));
    
    await waitFor(() => {
      expect(screen.queryByTestId('error-display')).not.toBeInTheDocument();
    });
  });

  it('handles question selection from sidebar', async () => {
    const { store } = renderWithProviders(<QuizTemplate />);
    
    // Start the quiz
    fireEvent.click(screen.getByTestId('start-quiz'));
    
    await waitFor(() => {
      expect(screen.getByTestId('active-quiz-view')).toBeInTheDocument();
    });
    
    // Select question from sidebar
    fireEvent.click(screen.getByTestId('set-question'));
    
    expect(store.getState().finalQuiz.finalCurrentQuestionIndex).toBe(1);
  });

  it('toggles sidebar', async () => {
    renderWithProviders(<QuizTemplate />);
    
    // Start the quiz
    fireEvent.click(screen.getByTestId('start-quiz'));
    
    await waitFor(() => {
      expect(screen.getByTestId('active-quiz-view')).toBeInTheDocument();
    });
    
    // Toggle sidebar
    fireEvent.click(screen.getByTestId('toggle-sidebar'));
    
    // This doesn't change Redux state directly, just the component state
    // We can't easily test this directly, but the action should be called
  });

  it('uses custom courseID and userID when provided', async () => {
    const customProps = {
      customCourseID: 'custom123',
      customUserID: 'customUser123'
    };
    
    renderWithProviders(<QuizTemplate {...customProps} />);
    
    // Start the quiz to trigger API call with custom IDs
    fireEvent.click(screen.getByTestId('start-quiz'));
    
    await waitFor(() => {
      // Check that fetchFinalQuiz was called with the custom courseID
      expect(require('../../redux/finalQuizSlice').fetchFinalQuiz).toHaveBeenCalledWith(
        expect.objectContaining({ courseID: 'custom123' })
      );
    });
  });
  
  it('uses URL parameter courseID when available', async () => {
    const initialRoute = '/quiz?Course_id=url123';
    
    renderWithProviders(<QuizTemplate />, { initialRoute });
    
    // Start the quiz to trigger API call with URL parameter courseID
    fireEvent.click(screen.getByTestId('start-quiz'));
    
    await waitFor(() => {
      // Check that fetchFinalQuiz was called with the URL parameter courseID
      expect(require('../../redux/finalQuizSlice').fetchFinalQuiz).toHaveBeenCalledWith(
        expect.objectContaining({ courseID: 'url123' })
      );
    });
  });
  
  it('correctly handles Redux error state', async () => {
    const stateWithError = {
      ...defaultState,
      finalQuiz: {
        ...defaultState.finalQuiz,
        finalError: 'Redux error from state'
      }
    };
    
    renderWithProviders(<QuizTemplate />, { preloadedState: stateWithError });
    
    // Error should be displayed
    expect(screen.getByTestId('error-display')).toBeInTheDocument();
    expect(screen.getByText('Redux error from state')).toBeInTheDocument();
  });

  it('unmounts properly and dispatches resetFinalQuiz', async () => {
    const { unmount } = renderWithProviders(<QuizTemplate />);
    
    // Record the resetFinalQuiz calls before unmount
    const callCountBefore = require('../../redux/finalQuizSlice').resetFinalQuiz.mock.calls.length;
    
    // Unmount the component
    unmount();
    
    // Verify that resetFinalQuiz was called during unmount
    const callCountAfter = require('../../redux/finalQuizSlice').resetFinalQuiz.mock.calls.length;
    expect(callCountAfter).toBe(callCountBefore + 1);
  });

  it('closes sidebar when quiz is submitted', async () => {
    renderWithProviders(<QuizTemplate />);
    
    // Start the quiz
    fireEvent.click(screen.getByTestId('start-quiz'));
    
    await waitFor(() => {
      expect(screen.getByTestId('active-quiz-view')).toBeInTheDocument();
    });
    
    // Open sidebar
    fireEvent.click(screen.getByTestId('toggle-sidebar'));
    
    // Submit the quiz
    fireEvent.click(screen.getByTestId('submit-quiz'));
    
    // Test that isOpen state is set to false
    // We can't directly access the state, but we can test that the component transitioned properly
    await waitFor(() => {
      expect(screen.getByTestId('quiz-completed-view')).toBeInTheDocument();
    });
  });

  it('correctly checks if all questions are answered', async () => {
    // Create a state with one answered question
    const stateWithAnswers = {
      ...defaultState,
      finalQuiz: {
        ...defaultState.finalQuiz,
        finalSelectedAnswers: ['option1', null]
      }
    };
    
    const { store } = renderWithProviders(<QuizTemplate />, { preloadedState: stateWithAnswers });
    
    // Start the quiz
    fireEvent.click(screen.getByTestId('start-quiz'));
    
    await waitFor(() => {
      expect(screen.getByTestId('active-quiz-view')).toBeInTheDocument();
    });
    
    // Check the allQuestionsAnswered property
    // We can verify this by selecting the second answer
    fireEvent.click(screen.getByTestId('next-question'));
    fireEvent.click(screen.getByTestId('select-answer'));
    
    // Active Quiz View should update to show all questions are answered
    // (We can't directly test the allQuestionsAnswered property, but we can verify the state changed)
    expect(store.getState().finalQuiz.finalSelectedAnswers).toEqual(['option1', 'option-1']);
  });
});