import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter } from 'react-router-dom';
import QuestionBank from './QuestionBank';
import questionsReducer, {
  fetchCoursesAndTopics,
  fetchQuestionsByCourse,
  addQuestions,
  updateQuestion,
  toggleQuestionStatus,
  setCurrentCourse, // Import setCurrentCourse
} from '../../../redux/questionsSlice';
import { toast } from 'react-toastify';

// Mock react-toastify
vi.mock('react-toastify', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

// Mock the Loader component
vi.mock('../../../Components/Loader/Loader', () => ({
  default: () => <div>Loading...</div>,
}));

// Mock the icons
vi.mock('react-icons/fi', () => ({
  FiPlusSquare: () => <span>Plus Icon</span>,
}));

// Mock child components
vi.mock('./AddQuestionTemplate/AddQuestionTemplate', () => ({
  default: ({ isOpen, onClose, submitQuestions }) => (
    isOpen ? (
      <div data-testid="add-question-modal">
        <button onClick={onClose}>Close</button>
        <button
          onClick={() =>
            submitQuestions([
              {
                courseID: '1',
                topic: '1',
                questionText: 'New Question',
                questionType: '1',
                options: [{ optionContent: 'Option 1', isCorrect: true }],
              },
            ])
          }
        >
          Submit Question
        </button>
      </div>
    ) : null
  ),
}));

vi.mock('./QuestionFilters/QuestionFilters', () => ({
  default: ({
    courses,
    selectedCourse,
    handleCourseChange,
    resetFilters,
    setActiveView,
    handleSearchChange,
    topics,
    handleTopicChange,
  }) => (
    <div data-testid="question-filters">
      <select
        data-testid="course-select"
        value={selectedCourse}
        onChange={handleCourseChange}
      >
        <option value="">Select Course</option>
        {courses.map((course) => (
          <option key={course.courseID} value={course.courseID}>
            {course.courseName}
          </option>
        ))}
      </select>
      <select data-testid="topic-select" onChange={handleTopicChange}>
        <option value="">Select Topic</option>
        {topics.map((topic) => (
          <option key={topic.topicID} value={topic.topicID}>
            {topic.topicName}
          </option>
        ))}
      </select>
      <button data-testid="reset-filters" onClick={resetFilters}>
        Reset Filters
      </button>
      <button
        data-testid="set-active-view"
        onClick={() => setActiveView('active')}
      >
        Active View
      </button>
      <input
        data-testid="search-input"
        onChange={(e) => handleSearchChange(e.target.value)}
      />
    </div>
  ),
}));

vi.mock('./QuestionsTable', () => ({
  default: ({ filteredQuestions, handleView, handleEdit, openStatusConfirmationModal }) => (
    <div data-testid="questions-table">
      {filteredQuestions.map((q) => (
        <div key={q.questionID} data-testid={`question-${q.questionID}`}>
          <span>{q.questionText}</span>
          <button
            data-testid={`view-question-${q.questionID}`}
            onClick={() => handleView(q)}
          >
            View
          </button>
          <button
            data-testid={`edit-question-${q.questionID}`}
            onClick={() => handleEdit(q.questionID)}
          >
            Edit
          </button>
          <button
            data-testid={`toggle-status-${q.questionID}`}
            onClick={() => openStatusConfirmationModal(q.questionID, q.isActive)}
          >
            Toggle Status
          </button>
        </div>
      ))}
    </div>
  ),
}));

vi.mock('./ViewQuestionModal', () => ({
  default: ({ showViewModal, closeViewModal, currentQuestion }) => (
    showViewModal && currentQuestion ? (
      <div data-testid="view-question-modal">
        <span data-testid="modal-question-text">{currentQuestion.questionText}</span>
        <button onClick={closeViewModal}>Close</button>
      </div>
    ) : null
  ),
}));

vi.mock('./EditQuestionTemplate', () => ({
  default: ({ isOpen, onClose, questionToEdit, onSubmitEdit }) => (
    isOpen && questionToEdit ? (
      <div data-testid="edit-question-modal">
        <span>{questionToEdit.questionText}</span>
        <button onClick={onClose}>Close</button>
        <button
          onClick={() =>
            onSubmitEdit({
              question: { ...questionToEdit, questionText: 'Updated Question' },
              options: questionToEdit.options,
            })
          }
        >
          Submit Edit
        </button>
      </div>
    ) : null
  ),
}));

vi.mock('./StatusConfirmationModal', () => ({
  default: ({ showStatusModal, closeStatusModal, handleStatusConfirm }) => (
    showStatusModal ? (
      <div data-testid="status-confirmation-modal">
        <button onClick={closeStatusModal}>Cancel</button>
        <button
          onClick={() => handleStatusConfirm('Status change comment')}
        >
          Confirm
        </button>
      </div>
    ) : null
  ),
}));

// Mock Redux thunks while preserving the default export
vi.mock('../../../redux/questionsSlice', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    default: actual.default, // Preserve the default export (questionsReducer)
    fetchCoursesAndTopics: vi.fn().mockImplementation(() => ({
      type: 'questions/fetchCoursesAndTopics/fulfilled',
      payload: {
        courses: [{ courseID: '1', courseName: 'Course 1' }],
        topics: [{ topicID: '1', topicName: 'Topic 1', courseID: '1' }],
        questionTypes: [{ questionTypeID: '1', questionTypeDescription: 'Multiple Choice' }],
      },
      unwrap: () => Promise.resolve({
        courses: [{ courseID: '1', courseName: 'Course 1' }],
        topics: [{ topicID: '1', topicName: 'Topic 1', courseID: '1' }],
        questionTypes: [{ questionTypeID: '1', questionTypeDescription: 'Multiple Choice' }],
      }).catch((err) => {
        console.error('fetchCoursesAndTopics error:', err);
        throw err;
      }),
    })),
    fetchQuestionsByCourse: vi.fn().mockImplementation(() => ({
      type: 'questions/fetchQuestionsByCourse/fulfilled',
      payload: {
        courseID: '1',
        questions: [
          {
            questionID: '1',
            questionText: 'Sample Question',
            isActive: true,
            courseID: '1',
            topicID: '1',
            topicName: 'Topic 1',
            questionTypeID: '1',
            questionTypeDescription: 'Multiple Choice',
            options: [{ optionID: '1', optionContent: 'Option 1', isCorrect: true }],
            createdBy: 'User',
            createdDate: '2023-01-01',
          },
        ],
        fromCache: false,
      },
      unwrap: () => Promise.resolve({
        courseID: '1',
        questions: [
          {
            questionID: '1',
            questionText: 'Sample Question',
            isActive: true,
            courseID: '1',
            topicID: '1',
            topicName: 'Topic 1',
            questionTypeID: '1',
            questionTypeDescription: 'Multiple Choice',
            options: [{ optionID: '1', optionContent: 'Option 1', isCorrect: true }],
            createdBy: 'User',
            createdDate: '2023-01-01',
          },
        ],
        fromCache: false,
      }).catch((err) => {
        console.error('fetchQuestionsByCourse error:', err);
        throw err;
      }),
    })),
    addQuestions: vi.fn().mockImplementation(() => ({
      type: 'questions/addQuestions/fulfilled',
      payload: {
        courseID: '1',
        newQuestions: [
          {
            questionID: '2',
            questionText: 'New Question',
            isActive: true,
            courseID: '1',
            topicID: '1',
            topicName: 'Topic 1',
            questionTypeID: '1',
            questionTypeDescription: 'Multiple Choice',
            options: [{ optionContent: 'Option 1', isCorrect: true }],
            createdBy: 'Test User',
            createdDate: new Date().toISOString(),
            updatedBy: 'Test User',
            updatedDate: new Date().toISOString(),
          },
        ],
      },
      unwrap: () => Promise.resolve({
        courseID: '1',
        newQuestions: [
          {
            questionID: '2',
            questionText: 'New Question',
            isActive: true,
            courseID: '1',
            topicID: '1',
            topicName: 'Topic 1',
            questionTypeID: '1',
            questionTypeDescription: 'Multiple Choice',
            options: [{ optionContent: 'Option 1', isCorrect: true }],
            createdBy: 'Test User',
            createdDate: new Date().toISOString(),
            updatedBy: 'Test User',
            updatedDate: new Date().toISOString(),
          },
        ],
      }).catch((err) => {
        console.error('addQuestions error:', err);
        throw err;
      }),
    })),
    updateQuestion: vi.fn().mockImplementation(() => ({
      type: 'questions/updateQuestion/fulfilled',
      payload: {
        questionID: '1',
        oldCourseID: '1',
        newCourseID: '1',
        oldTopicID: '1',
        newTopicID: '1',
        oldQuestionTypeID: '1',
        newQuestionTypeID: '1',
        courseChanged: false,
        topicChanged: false,
        typeChanged: false,
        updatedData: {
          questionID: '1',
          questionText: 'Updated Question',
          isActive: true,
          courseID: '1',
          topicID: '1',
          topicName: 'Topic 1',
          questionTypeID: '1',
          questionTypeDescription: 'Multiple Choice',
          options: [{ optionID: '1', optionContent: 'Option 1', isCorrect: true }],
        },
      },
      unwrap: () => Promise.resolve({
        questionID: '1',
        oldCourseID: '1',
        newCourseID: '1',
        oldTopicID: '1',
        newTopicID: '1',
        oldQuestionTypeID: '1',
        newQuestionTypeID: '1',
        courseChanged: false,
        topicChanged: false,
        typeChanged: false,
        updatedData: {
          questionID: '1',
          questionText: 'Updated Question',
          isActive: true,
          courseID: '1',
          topicID: '1',
          topicName: 'Topic 1',
          questionTypeID: '1',
          questionTypeDescription: 'Multiple Choice',
          options: [{ optionID: '1', optionContent: 'Option 1', isCorrect: true }],
        },
      }).catch((err) => {
        console.error('updateQuestion error:', err);
        throw err;
      }),
    })),
    toggleQuestionStatus: vi.fn().mockImplementation(() => ({
      type: 'questions/toggleQuestionStatus/fulfilled',
      payload: {
        questionID: '1',
        newStatus: false,
        courseID: '1',
        comment: 'Status change comment',
        updatedBy: 'Test User',
        updatedDate: new Date().toISOString(),
      },
      unwrap: () => Promise.resolve({
        questionID: '1',
        newStatus: false,
        courseID: '1',
        comment: 'Status change comment',
        updatedBy: 'Test User',
        updatedDate: new Date().toISOString(),
      }).catch((err) => {
        console.error('toggleQuestionStatus error:', err);
        throw err;
      }),
    })),
    setCurrentCourse: vi.fn().mockImplementation((courseID) => ({
      type: 'questions/setCurrentCourse',
      payload: courseID,
    })),
  };
});

vi.mock('../../../redux/questionsSlice', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    default: actual.default,
    fetchCoursesAndTopics: vi.fn().mockImplementation(() => ({
      type: 'questions/fetchCoursesAndTopics/fulfilled',
      payload: {
        courses: [{ courseID: '1', courseName: 'Course 1' }],
        topics: [{ topicID: '1', topicName: 'Topic 1', courseID: '1' }],
        questionTypes: [{ questionTypeID: '1', questionTypeDescription: 'Multiple Choice' }],
      },
      unwrap: () => Promise.resolve({
        courses: [{ courseID: '1', courseName: 'Course 1' }],
        topics: [{ topicID: '1', topicName: 'Topic 1', courseID: '1' }],
        questionTypes: [{ questionTypeID: '1', questionTypeDescription: 'Multiple Choice' }],
      }),
    })),
    fetchQuestionsByCourse: vi.fn().mockImplementation(() => ({
      type: 'questions/fetchQuestionsByCourse/fulfilled',
      payload: {
        courseID: '1',
        questions: [
          {
            questionID: '1',
            questionText: 'Sample Question',
            isActive: true,
            courseID: '1',
            topicID: '1',
            topicName: 'Topic 1',
            questionTypeID: '1',
            questionTypeDescription: 'Multiple Choice',
            options: [{ optionID: '1', optionContent: 'Option 1', isCorrect: true }],
            createdBy: 'User',
            createdDate: '2023-01-01',
          },
        ],
        fromCache: false,
      },
      unwrap: () => Promise.resolve({
        courseID: '1',
        questions: [
          {
            questionID: '1',
            questionText: 'Sample Question',
            isActive: true,
            courseID: '1',
            topicID: '1',
            topicName: 'Topic 1',
            questionTypeID: '1',
            questionTypeDescription: 'Multiple Choice',
            options: [{ optionID: '1', optionContent: 'Option 1', isCorrect: true }],
            createdBy: 'User',
            createdDate: '2023-01-01',
          },
        ],
        fromCache: false,
      }),
    })),
    addQuestions: vi.fn().mockImplementation(() => ({
      type: 'questions/addQuestions/fulfilled',
      payload: {
        courseID: '1',
        newQuestions: [
          {
            questionID: '2',
            questionText: 'New Question',
            isActive: true,
            courseID: '1',
            topicID: '1',
            topicName: 'Topic 1',
            questionTypeID: '1',
            questionTypeDescription: 'Multiple Choice',
            options: [{ optionContent: 'Option 1', isCorrect: true }],
            createdBy: 'Test User',
            createdDate: new Date().toISOString(),
            updatedBy: 'Test User',
            updatedDate: new Date().toISOString(),
          },
        ],
      },
      unwrap: () => Promise.resolve({
        courseID: '1',
        newQuestions: [
          {
            questionID: '2',
            questionText: 'New Question',
            isActive: true,
            courseID: '1',
            topicID: '1',
            topicName: 'Topic 1',
            questionTypeID: '1',
            questionTypeDescription: 'Multiple Choice',
            options: [{ optionContent: 'Option 1', isCorrect: true }],
            createdBy: 'Test User',
            createdDate: new Date().toISOString(),
            updatedBy: 'Test User',
            updatedDate: new Date().toISOString(),
          },
        ],
      }),
    })),
    updateQuestion: vi.fn().mockImplementation(() => ({
      type: 'questions/updateQuestion/fulfilled',
      payload: {
        questionID: '1',
        oldCourseID: '1',
        newCourseID: '1',
        oldTopicID: '1',
        newTopicID: '1',
        oldQuestionTypeID: '1',
        newQuestionTypeID: '1',
        courseChanged: false,
        topicChanged: false,
        typeChanged: false,
        updatedData: {
          questionID: '1',
          questionText: 'Updated Question',
          isActive: true,
          courseID: '1',
          topicID: '1',
          topicName: 'Topic 1',
          questionTypeID: '1',
          questionTypeDescription: 'Multiple Choice',
          options: [{ optionID: '1', optionContent: 'Option 1', isCorrect: true }],
        },
      },
      unwrap: () => Promise.resolve({
        questionID: '1',
        oldCourseID: '1',
        newCourseID: '1',
        oldTopicID: '1',
        newTopicID: '1',
        oldQuestionTypeID: '1',
        newQuestionTypeID: '1',
        courseChanged: false,
        topicChanged: false,
        typeChanged: false,
        updatedData: {
          questionID: '1',
          questionText: 'Updated Question',
          isActive: true,
          courseID: '1',
          topicID: '1',
          topicName: 'Topic 1',
          questionTypeID: '1',
          questionTypeDescription: 'Multiple Choice',
          options: [{ optionID: '1', optionContent: 'Option 1', isCorrect: true }],
        },
      }),
    })),
    toggleQuestionStatus: vi.fn().mockImplementation(() => ({
      type: 'questions/toggleQuestionStatus/fulfilled',
      payload: {
        questionID: '1',
        newStatus: false,
        courseID: '1',
        comment: 'Status change comment',
        updatedBy: 'Test User',
        updatedDate: new Date().toISOString(),
      },
      unwrap: () => Promise.resolve({
        questionID: '1',
        newStatus: false,
        courseID: '1',
        comment: 'Status change comment',
        updatedBy: 'Test User',
        updatedDate: new Date().toISOString(),
      }),
    })),
    setCurrentCourse: vi.fn().mockImplementation((courseID) => ({
      type: 'questions/setCurrentCourse',
      payload: courseID,
    })),
  };
});

// ... (createStore and other parts remain unchanged)

describe('QuestionBank Component', () => {
  let store;

  beforeEach(() => {
    store = createStore();
    vi.clearAllMocks();
  });

  it('renders without crashing', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );
    await waitFor(() => {
      expect(screen.getByText((content, element) => 
        element.tagName.toLowerCase() === 'h1' && content.includes('Question') && content.includes('Bank')
      )).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('displays "Please select a course" when no course is selected', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );
    await waitFor(() => {
      expect(screen.getByText(/Please select a course to load questions/i)).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('fetches questions when a course is selected', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });
    await waitFor(() => {
      expect(screen.getByTestId('questions-table')).toBeInTheDocument();
      expect(screen.getByTestId('question-1')).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('opens and closes AddQuestionTemplate modal', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.click(screen.getByText(/Add Question/i));
    await waitFor(() => {
      expect(screen.getByTestId('add-question-modal')).toBeInTheDocument();
    }, { timeout: 5000 });
    fireEvent.click(screen.getByText('Close'));
    await waitFor(() => {
      expect(screen.queryByTestId('add-question-modal')).not.toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('submits new questions', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.click(screen.getByText(/Add Question/i));
    await waitFor(() => {
      expect(screen.getByTestId('add-question-modal')).toBeInTheDocument();
    }, { timeout: 5000 });
    fireEvent.click(screen.getByText('Submit Question'));
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('1 questions added successfully!');
    }, { timeout: 5000 });
  }, 10000);

  it('views a question', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });
    await waitFor(() => {
      expect(screen.getByTestId('question-1')).toBeInTheDocument();
    }, { timeout: 5000 });
    fireEvent.click(screen.getByTestId('view-question-1'));
    await waitFor(() => {
      expect(screen.getByTestId('view-question-modal')).toBeInTheDocument();
      expect(screen.getByTestId('modal-question-text')).toHaveTextContent('Sample Question');
    }, { timeout: 5000 });
    fireEvent.click(screen.getByText('Close'));
    await waitFor(() => {
      expect(screen.queryByTestId('view-question-modal')).not.toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('edits a question', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });
    await waitFor(() => {
      expect(screen.getByTestId('question-1')).toBeInTheDocument();
    }, { timeout: 5000 });
    fireEvent.click(screen.getByTestId('edit-question-1'));
    await waitFor(() => {
      expect(screen.getByTestId('edit-question-modal')).toBeInTheDocument();
    }, { timeout: 5000 });
    fireEvent.click(screen.getByText('Submit Edit'));
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Question updated successfully!');
    }, { timeout: 5000 });
  }, 10000);

  it('handles error when editing a question', async () => {
    vi.mocked(updateQuestion).mockImplementation(() => ({
      type: 'questions/updateQuestion/rejected',
      error: { message: 'Failed to update question' },
      unwrap: () => Promise.reject({ message: 'Failed to update question' }),
    }));

    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );

    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });

    await waitFor(() => {
      expect(screen.getByTestId('question-1')).toBeInTheDocument();
    }, { timeout: 5000 });

    fireEvent.click(screen.getByTestId('edit-question-1'));

    await waitFor(() => {
      expect(screen.getByTestId('edit-question-modal')).toBeInTheDocument();
    }, { timeout: 5000 });

    fireEvent.click(screen.getByText('Submit Edit'));

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to update question');
    }, { timeout: 5000 });
  }, 10000);

  it('toggles question status', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });
    await waitFor(() => {
      expect(screen.getByTestId('question-1')).toBeInTheDocument();
    }, { timeout: 5000 });
    fireEvent.click(screen.getByTestId('toggle-status-1'));
    await waitFor(() => {
      expect(screen.getByTestId('status-confirmation-modal')).toBeInTheDocument();
    }, { timeout: 5000 });
    fireEvent.click(screen.getByText('Confirm'));
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Question deactivated successfully');
    }, { timeout: 5000 });
  }, 10000);

  it('resets filters', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });
    await waitFor(() => {
      expect(screen.getByTestId('course-select').value).toBe('1');
    }, { timeout: 5000 });
    fireEvent.click(screen.getByTestId('reset-filters'));
    await waitFor(() => {
      expect(screen.getByTestId('course-select').value).toBe('');
    }, { timeout: 5000 });
  }, 10000);
});

const createStore = () =>
  configureStore({
    reducer: {
      questions: questionsReducer,
      auth: (state = { user: { sessionID: 'mock-session', userID: '1', employeeName: 'Test User' } }) => state,
    },
    preloadedState: {
      questions: {
        courses: [{ courseID: '1', courseName: 'Course 1' }],
        topics: [{ topicID: '1', topicName: 'Topic 1', courseID: '1' }],
        questionTypes: [{ questionTypeID: '1', questionTypeDescription: 'Multiple Choice' }],
        questionsByCourse: {
          '1': [
            {
              questionID: '1',
              questionText: 'Sample Question',
              isActive: true,
              courseID: '1',
              topicID: '1',
              topicName: 'Topic 1',
              questionTypeID: '1',
              questionTypeDescription: 'Multiple Choice',
              options: [{ optionID: '1', optionContent: 'Option 1', isCorrect: true }],
              createdBy: 'User',
              createdDate: '2023-01-01',
            },
          ],
        },
        loading: false,
        error: null,
        metadataLoaded: true,
        currentCourseID: null,
      },
    },
  });

describe('QuestionBank Component - Additional Tests', () => {
  let store;

  beforeEach(() => {
    store = createStore();
    vi.clearAllMocks();
  });

  it('displays no questions message when course has no questions', async () => {
    vi.mocked(fetchQuestionsByCourse).mockImplementation(() => ({
      type: 'questions/fetchQuestionsByCourse/fulfilled',
      payload: {
        courseID: '1',
        questions: [],
        fromCache: false,
      },
      unwrap: () => Promise.resolve({
        courseID: '1',
        questions: [],
        fromCache: false,
      }),
    }));

    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );

    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });

    await waitFor(() => {
      expect(screen.getByText(/No questions available for this course/i)).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('handles error when fetching courses and topics fails', async () => {
    vi.mocked(fetchCoursesAndTopics).mockImplementation(() => ({
      type: 'questions/fetchCoursesAndTopics/rejected',
      error: { message: 'Unknown error occurred' }, // Updated to match actual error
      unwrap: () => Promise.reject(new Error('Unknown error occurred')),
    }));

    store = configureStore({
      reducer: {
        questions: questionsReducer,
        auth: (state = { user: { sessionID: 'mock-session', userID: '1', employeeName: 'Test User' } }) => state,
      },
      preloadedState: {
        questions: {
          courses: [],
          topics: [],
          questionTypes: [],
          questionsByCourse: {},
          loading: false,
          error: 'Unknown error occurred', // Updated to match actual error
          metadataLoaded: false,
          currentCourseID: null,
        },
      },
    });

    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Unknown error occurred/i)).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('filters questions by topic', async () => {
    store = configureStore({
      reducer: {
        questions: questionsReducer,
        auth: (state = { user: { sessionID: 'mock-session', userID: '1', employeeName: 'Test User' } }) => state,
      },
      preloadedState: {
        questions: {
          courses: [{ courseID: '1', courseName: 'Course 1' }],
          topics: [
            { topicID: '1', topicName: 'Topic 1', courseID: '1' },
            { topicID: '2', topicName: 'Topic 2', courseID: '1' },
          ],
          questionTypes: [{ questionTypeID: '1', questionTypeDescription: 'Multiple Choice' }],
          questionsByCourse: {
            '1': [
              {
                questionID: '1',
                questionText: 'Question Topic 1',
                isActive: true,
                courseID: '1',
                topicID: '1',
                topicName: 'Topic 1',
                questionTypeID: '1',
                options: [{ optionID: '1', optionContent: 'Option 1', isCorrect: true }],
              },
              {
                questionID: '2',
                questionText: 'Question Topic 2',
                isActive: true,
                courseID: '1',
                topicID: '2',
                topicName: 'Topic 2',
                questionTypeID: '1',
                options: [{ optionID: '2', optionContent: 'Option 2', isCorrect: true }],
              },
            ],
          },
          loading: false,
          error: null,
          metadataLoaded: true,
          currentCourseID: null,
        },
      },
    });

    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );

    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });

    fireEvent.change(screen.getByTestId('topic-select'), {
      target: { value: '1' },
    });

    await waitFor(() => {
      expect(screen.getByTestId('question-1')).toBeInTheDocument();
      expect(screen.queryByTestId('question-2')).not.toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('filters questions by search text', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );

    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });

    fireEvent.change(screen.getByTestId('search-input'), {
      target: { value: 'Sample' },
    });

    await waitFor(() => {
      expect(screen.getByTestId('question-1')).toBeInTheDocument();
    }, { timeout: 5000 });

    fireEvent.change(screen.getByTestId('search-input'), {
      target: { value: 'Nonexistent' },
    });

    await waitFor(() => {
      expect(screen.queryByTestId('question-1')).not.toBeInTheDocument();
      expect(screen.getByText(/Showing 0 questions for course "Course 1"/i)).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('does not fetch questions if already loaded', async () => {
    store = configureStore({
      reducer: {
        questions: questionsReducer,
        auth: (state = { user: { sessionID: 'mock-session', userID: '1', employeeName: 'Test User' } }) => state,
      },
      preloadedState: {
        questions: {
          courses: [{ courseID: '1', courseName: 'Course 1' }],
          topics: [{ topicID: '1', topicName: 'Topic 1', courseID: '1' }],
          questionTypes: [{ questionTypeID: '1', questionTypeDescription: 'Multiple Choice' }],
          questionsByCourse: {
            '1': [
              {
                questionID: '1',
                questionText: 'Sample Question',
                isActive: true,
                courseID: '1',
                topicID: '1',
                topicName: 'Topic 1',
                questionTypeID: '1',
                options: [{ optionID: '1', optionContent: 'Option 1', isCorrect: true }],
              },
            ],
          },
          loading: false,
          error: null,
          metadataLoaded: true,
          currentCourseID: '1',
        },
      },
    });

    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );

    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });

    await waitFor(() => {
      expect(fetchQuestionsByCourse).not.toHaveBeenCalled();
      expect(screen.getByTestId('question-1')).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('handles course change after updating question to a new course', async () => {
    vi.mocked(updateQuestion).mockImplementation(() => ({
      type: 'questions/updateQuestion/fulfilled',
      payload: {
        questionID: '1',
        oldCourseID: '1',
        newCourseID: '2',
        oldTopicID: '1',
        newTopicID: '1',
        oldQuestionTypeID: '1',
        newQuestionTypeID: '1',
        courseChanged: true,
        topicChanged: false,
        typeChanged: false,
        updatedData: {
          questionID: '1',
          questionText: 'Updated Question',
          isActive: true,
          courseID: '2',
          topicID: '1',
          topicName: 'Topic 1',
          questionTypeID: '1',
          options: [{ optionID: '1', optionContent: 'Option 1', isCorrect: true }],
        },
      },
      unwrap: () => Promise.resolve({
        questionID: '1',
        oldCourseID: '1',
        newCourseID: '2',
        oldTopicID: '1',
        newTopicID: '1',
        oldQuestionTypeID: '1',
        newQuestionTypeID: '1',
        courseChanged: true,
        topicChanged: false,
        typeChanged: false,
        updatedData: {
          questionID: '1',
          questionText: 'Updated Question',
          isActive: true,
          courseID: '2',
          topicID: '1',
          topicName: 'Topic 1',
          questionTypeID: '1',
          options: [{ optionID: '1', optionContent: 'Option 1', isCorrect: true }],
        },
      }),
    }));

    store = configureStore({
      reducer: {
        questions: questionsReducer,
        auth: (state = { user: { sessionID: 'mock-session', userID: '1', employeeName: 'Test User' } }) => state,
      },
      preloadedState: {
        questions: {
          courses: [
            { courseID: '1', courseName: 'Course 1' },
            { courseID: '2', courseName: 'Course 2' },
          ],
          topics: [{ topicID: '1', topicName: 'Topic 1', courseID: '1' }],
          questionTypes: [{ questionTypeID: '1', questionTypeDescription: 'Multiple Choice' }],
          questionsByCourse: {
            '1': [
              {
                questionID: '1',
                questionText: 'Sample Question',
                isActive: true,
                courseID: '1',
                topicID: '1',
                topicName: 'Topic 1',
                questionTypeID: '1',
                options: [{ optionID: '1', optionContent: 'Option 1', isCorrect: true }],
              },
            ],
          },
          loading: false,
          error: null,
          metadataLoaded: true,
          currentCourseID: null,
        },
      },
    });

    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );

    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });

    await waitFor(() => {
      expect(screen.getByTestId('question-1')).toBeInTheDocument();
    }, { timeout: 5000 });

    fireEvent.click(screen.getByTestId('edit-question-1'));
    fireEvent.click(screen.getByText('Submit Edit'));

    await waitFor(() => {
      expect(screen.getByTestId('course-select').value).toBe('2');
    }, { timeout: 5000 });
  }, 10000);

  it('calls setCurrentCourse when course is changed', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );

    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });

    await waitFor(() => {
      expect(vi.mocked(setCurrentCourse)).toHaveBeenCalledWith('1');
    }, { timeout: 5000 });
  }, 10000);

  it('handles missing user session', async () => {
    store = configureStore({
      reducer: {
        questions: questionsReducer,
        auth: (state = { user: null }) => state,
      },
      preloadedState: {
        questions: {
          courses: [],
          topics: [],
          questionTypes: [],
          questionsByCourse: {},
          loading: false,
          error: null,
          metadataLoaded: false,
          currentCourseID: null,
        },
      },
    });

    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(fetchCoursesAndTopics).not.toHaveBeenCalled();
      expect(fetchQuestionsByCourse).not.toHaveBeenCalled();
      expect(screen.getByText(/Please select a course to load questions/i)).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('tests getCorrectAnswer with no correct option', async () => {
    store = configureStore({
      reducer: {
        questions: questionsReducer,
        auth: (state = { user: { sessionID: 'mock-session', userID: '1', employeeName: 'Test User' } }) => state,
      },
      preloadedState: {
        questions: {
          courses: [{ courseID: '1', courseName: 'Course 1' }],
          topics: [{ topicID: '1', topicName: 'Topic 1', courseID: '1' }],
          questionTypes: [{ questionTypeID: '1', questionTypeDescription: 'Multiple Choice' }],
          questionsByCourse: {
            '1': [
              {
                questionID: '1',
                questionText: 'Sample Question',
                isActive: true,
                courseID: '1',
                topicID: '1',
                topicName: 'Topic 1',
                questionTypeID: '1',
                options: [{ optionID: '1', optionContent: 'Option 1', isCorrect: false }],
              },
            ],
          },
          loading: false,
          error: null,
          metadataLoaded: true,
          currentCourseID: null,
        },
      },
    });

    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );

    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });

    fireEvent.click(screen.getByTestId('view-question-1'));

    await waitFor(() => {
      expect(screen.getByTestId('view-question-modal')).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('cancels status change in StatusConfirmationModal', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );

    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });

    fireEvent.click(screen.getByTestId('toggle-status-1'));

    await waitFor(() => {
      expect(screen.getByTestId('status-confirmation-modal')).toBeInTheDocument();
    }, { timeout: 5000 });

    fireEvent.click(screen.getByText('Cancel'));

    await waitFor(() => {
      expect(screen.queryByTestId('status-confirmation-modal')).not.toBeInTheDocument();
      expect(toggleQuestionStatus).not.toHaveBeenCalled();
    }, { timeout: 5000 });
  }, 10000);
});

describe('QuestionBank Component', () => {
  let store;

  beforeEach(() => {
    store = createStore();
    vi.clearAllMocks();
  });

  it('renders without crashing', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );
    await waitFor(() => {
      expect(screen.getByText((content, element) => 
        element.tagName.toLowerCase() === 'h1' && content.includes('Question') && content.includes('Bank')
      )).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('displays "Please select a course" when no course is selected', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );
    await waitFor(() => {
      expect(screen.getByText(/Please select a course to load questions/i)).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('fetches questions when a course is selected', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });
    await waitFor(() => {
      expect(screen.getByTestId('questions-table')).toBeInTheDocument();
      expect(screen.getByTestId('question-1')).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('opens and closes AddQuestionTemplate modal', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.click(screen.getByText(/Add Question/i));
    await waitFor(() => {
      expect(screen.getByTestId('add-question-modal')).toBeInTheDocument();
    }, { timeout: 5000 });
    fireEvent.click(screen.getByText('Close'));
    await waitFor(() => {
      expect(screen.queryByTestId('add-question-modal')).not.toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('submits new questions', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.click(screen.getByText(/Add Question/i));
    await waitFor(() => {
      expect(screen.getByTestId('add-question-modal')).toBeInTheDocument();
    }, { timeout: 5000 });
    fireEvent.click(screen.getByText('Submit Question'));
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('1 questions added successfully!');
    }, { timeout: 5000 });
  }, 10000);

  it('views a question', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });
    await waitFor(() => {
      expect(screen.getByTestId('question-1')).toBeInTheDocument();
    }, { timeout: 5000 });
    fireEvent.click(screen.getByTestId('view-question-1'));
    await waitFor(() => {
      expect(screen.getByTestId('view-question-modal')).toBeInTheDocument();
      expect(screen.getByTestId('modal-question-text')).toHaveTextContent('Sample Question');
    }, { timeout: 5000 });
    fireEvent.click(screen.getByText('Close'));
    await waitFor(() => {
      expect(screen.queryByTestId('view-question-modal')).not.toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('edits a question', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <QuestionBank />
        </MemoryRouter>
      </Provider>
    );
    fireEvent.change(screen.getByTestId('course-select'), {
      target: { value: '1' },
    });
    await waitFor(() => {
      expect(screen.getByTestId('question-1')).toBeInTheDocument();
    }, { timeout: 5000 });
    fireEvent.click(screen.getByTestId('edit-question-1'));
    await waitFor(() => {
      expect(screen.getByTestId('edit-question-modal')).toBeInTheDocument();
    }, { timeout: 5000 });
    fireEvent.click(screen.getByText('Submit Edit'));
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Question updated successfully!');
    }, { timeout: 5000 });
  }, 10000);

  it('toggles question status', async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
        <QuestionBank />
      </MemoryRouter>
    </Provider>
  );
  fireEvent.change(screen.getByTestId('course-select'), {
    target: { value: '1' },
  });
  await waitFor(() => {
    expect(screen.getByTestId('question-1')).toBeInTheDocument();
  }, { timeout: 5000 });
  fireEvent.click(screen.getByTestId('toggle-status-1'));
  await waitFor(() => {
    expect(screen.getByTestId('status-confirmation-modal')).toBeInTheDocument();
  }, { timeout: 5000 });
  fireEvent.click(screen.getByText('Confirm'));
  await waitFor(() => {
    expect(toast.success).toHaveBeenCalledWith('Question deactivated successfully');
  }, { timeout: 5000 });
}, 10000);

it('resets filters', async () => {
  render(
    <Provider store={store}>
      <MemoryRouter>
        <QuestionBank />
      </MemoryRouter>
    </Provider>
  );
  fireEvent.change(screen.getByTestId('course-select'), {
    target: { value: '1' },
  });
  await waitFor(() => {
    expect(screen.getByTestId('course-select').value).toBe('1');
  }, { timeout: 5000 });
  fireEvent.click(screen.getByTestId('reset-filters'));
  await waitFor(() => {
    expect(screen.getByTestId('course-select').value).toBe('');
  }, { timeout: 5000 });
}, 10000);
});