import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import CompactKnowledgeTestTemplate from './KnowledgeTestTemplate';
import knowledgeTestReducer from '../../redux/knowledgeTestSlice';
import { toast } from 'react-toastify';

// Mock react-toastify
vi.mock('react-toastify', () => ({
  toast: {
    error: vi.fn(),
  },
}));

// Mock assets import
vi.mock('../../assets/AssetsImport', () => ({
  CheckCircle: () => <span>CheckCircle</span>,
  XCircle: () => <span>XCircle</span>,
  ChevronLeft: () => <span>ChevronLeft</span>,
  ChevronRight: () => <span>ChevronRight</span>,
  ChevronDown: () => <span>ChevronDown</span>,
  RefreshCw: () => <span>RefreshCw</span>,
  Flag: () => <span>Flag</span>,
}));

// Mock Loader component
vi.mock('../Loader/Loader', () => ({
  default: () => <div>Loading...</div>,
}));

// Mock Redux actions
const mockDispatch = vi.fn();
vi.mock('react-redux', async () => {
  const actual = await vi.importActual('react-redux');
  return {
    ...actual,
    useDispatch: () => mockDispatch,
  };
});

// Mock knowledgeTestSlice actions
vi.mock('./knowledgeTestSlice', async () => {
  const actual = await vi.importActual('./knowledgeTestSlice');
  return {
    ...actual,
    fetchKnowledgeTestQuestions: vi.fn().mockImplementation(() => ({
      type: 'knowledgeTest/fetchKnowledgeTestQuestions/pending',
    })),
    submitKnowledgeTest: vi.fn().mockImplementation(() => ({
      type: 'knowledgeTest/submitTest/pending',
    })),
  };
});

describe('CompactKnowledgeTestTemplate', () => {
  let store;

  const initialState = {
    auth: {
      user: {
        sessionID: 'test-session',
        functions: [{ functionID: 53 }], // Includes SubmitKnowledgeTest permission
      },
    },
    courses: {
      selectedCourse: { courseID: '1' },
      selectedTopic: { topicID: '1' },
    },
    knowledgeTest: {
      questions: [
        {
          questionID: 'q1',
          questionText: 'What is 2+2?',
          options: [
            { optionID: 'o1', optionText: '3' },
            { optionID: 'o2', optionText: '4' },
          ],
        },
        {
          questionID: 'q2',
          questionText: 'What is the capital of France?',
          options: [
            { optionID: 'o3', optionText: 'Paris' },
            { optionID: 'o4', optionText: 'London' },
          ],
        },
      ],
      loading: false,
      error: null,
      submissionResult: null,
      score: 0,
      attemptSnapshot: [],
      questionsByCourseAndTopic: {
        '1': {
          '1': [
            {
              questionID: 'q1',
              questionText: 'What is 2+2?',
              options: [
                { optionID: 'o1', optionText: '3' },
                { optionID: 'o2', optionText: '4' },
              ],
            },
            {
              questionID: 'q2',
              questionText: 'What is the capital of France?',
              options: [
                { optionID: 'o3', optionText: 'Paris' },
                { optionID: 'o4', optionText: 'London' },
              ],
            },
          ],
        },
      },
      currentTopicID: '1',
      currentCourseID: '1',
    },
  };

  beforeEach(() => {
    vi.useFakeTimers();
    store = configureStore({
      reducer: {
        auth: (state = initialState.auth) => state,
        courses: (state = initialState.courses) => state,
        knowledgeTest: knowledgeTestReducer,
      },
      preloadedState: initialState,
    });
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const renderComponent = (customState = {}) => {
    const mergedState = {
      ...initialState,
      knowledgeTest: { ...initialState.knowledgeTest, ...customState },
    };
    store = configureStore({
      reducer: {
        auth: () => mergedState.auth,
        courses: () => mergedState.courses,
        knowledgeTest: knowledgeTestReducer,
      },
      preloadedState: mergedState,
    });
    return render(
      <Provider store={store}>
        <CompactKnowledgeTestTemplate />
      </Provider>
    );
  };

  it('renders loading state', () => {
    renderComponent({ loading: true });
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('renders error state when no questions are available', () => {
    renderComponent({ questions: [], error: 'No questions available' });
    expect(screen.getByText('No questions available')).toBeInTheDocument();
    expect(screen.getByText('No questions available for this topic.')).toBeInTheDocument();
  });

  it('renders question view with questions', () => {
    renderComponent();
    expect(screen.getByText('Question 1')).toBeInTheDocument();
    expect(screen.getByText('What is 2+2?')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
  });

  it('disables previous button on first question', () => {
    renderComponent();
    const prevButton = screen.getByText('Previous').closest('button');
    expect(prevButton).toHaveClass('bg-gray-700');
    expect(prevButton).toHaveClass('cursor-not-allowed');
  });

  it('disables next button on last question', () => {
    renderComponent();
    fireEvent.click(screen.getByText('Next').closest('button'));
    const nextButton = screen.getByText('Next').closest('button');
    expect(nextButton).toHaveClass('bg-gray-700');
    expect(nextButton).toHaveClass('cursor-not-allowed');
  });

  it('navigates to next question', () => {
    renderComponent();
    fireEvent.click(screen.getByText('Next').closest('button'));
    expect(screen.getByText('Question 2')).toBeInTheDocument();
    expect(screen.getByText('What is the capital of France?')).toBeInTheDocument();
  });

  it('navigates to previous question', () => {
    renderComponent();
    fireEvent.click(screen.getByText('Next').closest('button'));
    fireEvent.click(screen.getByText('Previous').closest('button'));
    expect(screen.getByText('Question 1')).toBeInTheDocument();
  });

  it('selects an option', () => {
    renderComponent();
    fireEvent.click(screen.getByText('4').closest('button'));
    expect(screen.getByText('4').closest('button')).toHaveClass('bg-gradient-to-r');
  });

  it('flags and unflags a question', () => {
    renderComponent();
    const flagButton = screen.getByText('Flag').closest('button');
    fireEvent.click(flagButton);
    expect(flagButton).toHaveClass('bg-yellow-500');
    fireEvent.click(flagButton);
    expect(flagButton).toHaveClass('bg-gray-700');
  });

  it('shows submit button when all questions are answered', () => {
    renderComponent();
    fireEvent.click(screen.getByText('4').closest('button'));
    fireEvent.click(screen.getByText('Next').closest('button'));
    fireEvent.click(screen.getByText('Paris').closest('button'));
    expect(screen.getByText('Submit Test')).toBeInTheDocument();
  });

  it('prevents submission if not all questions are answered', () => {
    renderComponent();
    fireEvent.click(screen.getByText('4').closest('button'));
    expect(screen.queryByText('Submit Test')).not.toBeInTheDocument();
  });

  it('submits the test when all questions are answered', async () => {
    renderComponent();
    mockDispatch.mockClear();
    fireEvent.click(screen.getByText('4').closest('button'));
    fireEvent.click(screen.getByText('Next').closest('button'));
    fireEvent.click(screen.getByText('Paris').closest('button'));
    fireEvent.click(screen.getByText('Submit Test').closest('button'));
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'knowledgeTest/submitTest/pending',
        })
      );
    });
  });

  it('displays summary view after submission', () => {
    renderComponent({
      submissionResult: { marksObtained: 3 },
      score: 3,
      questions: [
        ...initialState.knowledgeTest.questions,
        {
          questionID: 'q3',
          questionText: 'Dummy',
          options: [{ optionID: 'o5', optionText: 'Dummy' }],
        },
        {
          questionID: 'q4',
          questionText: 'Dummy',
          options: [{ optionID: 'o6', optionText: 'Dummy' }],
        },
        {
          questionID: 'q5',
          questionText: 'Dummy',
          options: [{ optionID: 'o7', optionText: 'Dummy' }],
        },
      ],
      attemptSnapshot: [
        {
          questionID: 'q1',
          correctOptionID: 'o2',
          selectedOptionID: 'o2',
          selectedOptionExplanation: 'Correct answer',
        },
        {
          questionID: 'q2',
          correctOptionID: 'o3',
          selectedOptionID: 'o4',
          selectedOptionExplanation: 'Incorrect answer',
        },
        {
          questionID: 'q3',
          correctOptionID: 'o5',
          selectedOptionID: 'o5',
        },
        {
          questionID: 'q4',
          correctOptionID: 'o6',
          selectedOptionID: 'o6',
        },
        {
          questionID: 'q5',
          correctOptionID: 'o7',
          selectedOptionID: 'o7',
        },
      ],
    });
    expect(screen.getByText('Quiz Results')).toBeInTheDocument();
    expect(screen.getByText('Good Work')).toBeInTheDocument();
    expect(screen.getByText('3 / 5')).toBeInTheDocument();
    expect(screen.getByText('60%')).toBeInTheDocument();
  });

  it('retakes the test', async () => {
    renderComponent({
      submissionResult: { marksObtained: 1 },
      score: 1,
      attemptSnapshot: [
        { questionID: 'q1', correctOptionID: 'o2', selectedOptionID: 'o2' },
      ],
    });
    mockDispatch.mockClear();
    fireEvent.click(screen.getByText('Retake').closest('button'));
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'knowledgeTest/loadQuestionsForTopic',
        })
      );
      expect(screen.getByText('Question 1')).toBeInTheDocument();
    });
  });

  it('displays timer and updates it', async () => {
    renderComponent();
    expect(screen.getByText('0:00')).toBeInTheDocument();
    vi.advanceTimersByTime(1000);
    expect(screen.getByText('0:01')).toBeInTheDocument();
  });

  it('shows navigation status for answered, unanswered, and flagged questions', () => {
    renderComponent();
    fireEvent.click(screen.getByText('4').closest('button')); // Answer q1
    fireEvent.click(screen.getByText('Flag').closest('button')); // Flag q1
    fireEvent.click(screen.getByText('Next').closest('button')); // Go to q2
    fireEvent.click(screen.getByText('Flag').closest('button')); // Flag q2
    fireEvent.click(screen.getByText('Previous').closest('button')); // Go back to q1
    const navButtons = screen.getAllByRole('button', { name: /[1-2]/ });
    expect(navButtons[0]).toHaveClass('bg-blue-500'); // Active question
    expect(navButtons[1]).toHaveClass('bg-yellow-500'); // Flagged and unanswered
  });

  it('handles topic change and clears test', async () => {
    renderComponent({ currentTopicID: '2' });
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'knowledgeTest/clearActiveTest',
        })
      );
    });
  });

  it('fetches questions when no cached questions exist', async () => {
    renderComponent({ questionsByCourseAndTopic: {} });
    mockDispatch.mockClear();
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'knowledgeTest/fetch0/fetchKnowledgeTestQuestions/pending',
        })
      );
    });
  });

  it('loads cached questions when available', async () => {
    renderComponent();
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'knowledgeTest/loadQuestionsForTopic',
        })
      );
    });
  });

  it('resets submitted state when questions change', () => {
    renderComponent({ submissionResult: { marksObtained: 1 } });
    expect(screen.getByText('Quiz Results')).toBeInTheDocument();
    renderComponent({ submissionResult: null });
    expect(screen.getByText('Question 1')).toBeInTheDocument();
  });

  it('hides submit button when user lacks permission', () => {
    const noPermissionState = {
      ...initialState,
      auth: {
        user: {
          sessionID: 'test-session',
          functions: [],
        },
      },
    };
    store = configureStore({
      reducer: {
        auth: () => noPermissionState.auth,
        courses: () => noPermissionState.courses,
        knowledgeTest: knowledgeTestReducer,
      },
      preloadedState: noPermissionState,
    });
    render(
      <Provider store={store}>
        <CompactKnowledgeTestTemplate />
      </Provider>
    );
    fireEvent.click(screen.getByText('4').closest('button'));
    fireEvent.click(screen.getByText('Next').closest('button'));
    fireEvent.click(screen.getByText('Paris').closest('button'));
    expect(screen.queryByText('Submit Test')).not.toBeInTheDocument();
  });

  it('displays explanation in summary view', () => {
    renderComponent({
      submissionResult: { marksObtained: 1 },
      score: 1,
      attemptSnapshot: [
        {
          questionID: 'q1',
          correctOptionID: 'o2',
          selectedOptionID: 'o2',
          selectedOptionExplanation: 'Correct answer',
        },
      ],
    });
    fireEvent.click(screen.getByText('ChevronDown').closest('summary'));
    expect(screen.getByText('Explanation:')).toBeInTheDocument();
    expect(screen.getByText('Correct answer')).toBeInTheDocument();
  });

  it('handles empty attempt snapshot in summary view', () => {
    renderComponent({
      submissionResult: { marksObtained: 0 },
      score: 0,
      attemptSnapshot: [],
    });
    expect(screen.getByTestId('attempt-snapshot')).toBeEmptyDOMElement();
  });

  it('clears active test on component unmount', () => {
    const { unmount } = renderComponent();
    unmount();
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'knowledgeTest/clearActiveTest',
      })
    );
  });

  it('displays correct result message based on percentage', () => {
    renderComponent({
      submissionResult: { marksObtained: 2 },
      score: 2,
      attemptSnapshot: [
        { questionID: 'q1', correctOptionID: 'o2', selectedOptionID: 'o2' },
        { questionID: 'q2', correctOptionID: 'o3', selectedOptionID: 'o3' },
      ],
    });
    expect(screen.getByText('Excellent!')).toBeInTheDocument();
  });

  it('updates progress bar based on answered questions', () => {
    renderComponent();
    fireEvent.click(screen.getByText('4').closest('button'));
    const progressBar = screen.getByTestId('progress-bar').firstChild;
    expect(progressBar).toHaveStyle('width: 50%');
  });

  it('handles missing user, course, or topic gracefully', () => {
    const noDataState = {
      ...initialState,
      auth: { user: null },
      courses: { selectedCourse: null, selectedTopic: null },
    };
    store = configureStore({
      reducer: {
        auth: () => noDataState.auth,
        courses: () => noDataState.courses,
        knowledgeTest: knowledgeTestReducer,
      },
      preloadedState: noDataState,
    });
    render(
      <Provider store={store}>
        <CompactKnowledgeTestTemplate />
      </Provider>
    );
    expect(mockDispatch).not.toHaveBeenCalled();
  });
});