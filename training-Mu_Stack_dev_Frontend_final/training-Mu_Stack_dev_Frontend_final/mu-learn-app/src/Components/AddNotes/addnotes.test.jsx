/* eslint-disable react/prop-types */
/* eslint-disable react/react-in-jsx-scope */
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Provider } from 'react-redux';
import configureStore from 'redux-mock-store';
import AddNotes from './AddNotes';
import * as NotesSlice from '../../redux/NotesSlice';
import * as inputValidation from '../../inputvalidation';
import { toast } from 'react-toastify';

// Mock icons
vi.mock('../../assets/AssetsImport', () => ({
  FaTimes: () => <div data-testid="fa-times" />,
  FaLock: () => <div data-testid="fa-lock" />,
  FaRegSquarePlus: () => <div data-testid="fa-plus-square" />,
  FaAngleDown: ({ className }) => <div data-testid="fa-angle-down" className={className} />,
  CheckCircle: () => <div data-testid="check-circle" />,
}));

// Mock toast
vi.mock('react-toastify', () => ({
  toast: {
    error: vi.fn(),
    warning: vi.fn(),
    success: vi.fn(),
  },
}));

// Mock console.error
const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

// Setup Redux mock store without middleware
const mockStore = configureStore([]);

describe('AddNotes Component', () => {
  let store;
  const onNoteAdded = vi.fn();
  const initialState = {
    courses: {
      isEnrolled: false,
      selectedCourse: null,
      selectedTopic: null,
    },
    auth: {
      user: {
        sessionID: '123',
        functions: [{ functionID: 25 }],
      },
    },
    topics: {
      topicsByCourse: {},
      loading: false,
      error: null,
    },
    notes: {
      loading: false,
      error: null,
    },
  };

  beforeEach(() => {
    store = mockStore(initialState);
    store.dispatch = vi.fn().mockImplementation((action) => {
      if (typeof action === 'function') {
        // Simulate thunk behavior for async actions
        return action(store.dispatch, store.getState);
      }
      return Promise.resolve(action);
    });
    vi.clearAllMocks();
  });

  afterEach(() => {
    consoleErrorSpy.mockClear();
  });

  it('renders loading state when loading is true', () => {
    store = mockStore({
      ...initialState,
      topics: { ...initialState.topics, loading: true },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('renders not enrolled message when isEnrolled is false', () => {
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    expect(screen.getByTestId('fa-lock')).toBeInTheDocument();
    expect(
      screen.getByText('Please enroll in a course to add personal notes')
    ).toBeInTheDocument();
  });

  it('renders Add Note button when user has permission', () => {
    store = mockStore({
      ...initialState,
      courses: { ...initialState.courses, isEnrolled: true },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    expect(screen.getByText('Add Note')).toBeInTheDocument();
    expect(screen.getByTestId('fa-plus-square')).toBeInTheDocument();
  });

  it('does not render Add Note button when user lacks permission', () => {
    store = mockStore({
      ...initialState,
      auth: {
        user: {
          sessionID: '123',
          functions: [{ functionID: 999 }],
        },
      },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    expect(screen.queryByText('Add Note')).not.toBeInTheDocument();
  });

  it('opens editing mode when Add Note is clicked and user is enrolled', () => {
    store = mockStore({
      ...initialState,
      courses: { ...initialState.courses, isEnrolled: true },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    expect(screen.getByPlaceholderText('Note Title')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Write your note...')).toBeInTheDocument();
    expect(screen.getByTestId('fa-times')).toBeInTheDocument();
  });

  it('shows warning when Add Note is clicked and user is not enrolled', () => {
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    expect(toast.warning).toHaveBeenCalledWith(
      'Please enroll in a course to add notes',
      expect.any(Object)
    );
    expect(screen.queryByPlaceholderText('Note Title')).not.toBeInTheDocument();
  });

  it('updates title and clears error on title change', () => {
    store = mockStore({
      ...initialState,
      courses: { ...initialState.courses, isEnrolled: true },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    const titleInput = screen.getByPlaceholderText('Note Title');
    fireEvent.change(titleInput, { target: { value: '  Test Title  ' } });
    expect(titleInput.value).toBe('Test Title');
  });

  it('updates content and clears error on content change', () => {
    store = mockStore({
      ...initialState,
      courses: { ...initialState.courses, isEnrolled: true },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    const contentInput = screen.getByPlaceholderText('Write your note...');
    fireEvent.change(contentInput, { target: { value: '  Test Content  ' } });
    expect(contentInput.value).toBe('Test Content');
  });

  it('toggles topic dropdown when clicked', () => {
    store = mockStore({
      ...initialState,
      courses: {
        ...initialState.courses,
        isEnrolled: true,
        selectedCourse: { courseID: 1, courseName: 'Course 1' },
      },
      topics: {
        ...initialState.topics,
        topicsByCourse: {
          1: [
            { topicId: 101, topicName: 'Topic 1', isActive: true },
            { topicId: 102, topicName: 'Topic 2', isActive: true },
          ],
        },
      },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    const topicButton = screen.getByText('Select Topic');
    fireEvent.click(topicButton);
    expect(screen.getByText('Topic 1')).toBeInTheDocument();
    expect(screen.getByText('Topic 2')).toBeInTheDocument();
    fireEvent.click(topicButton);
    expect(screen.queryByText('Topic 1')).not.toBeInTheDocument();
  });

  it('selects a topic from dropdown', () => {
    store = mockStore({
      ...initialState,
      courses: {
        ...initialState.courses,
        isEnrolled: true,
        selectedCourse: { courseID: 1, courseName: 'Course 1' },
      },
      topics: {
        ...initialState.topics,
        topicsByCourse: {
          1: [{ topicId: 101, topicName: 'Topic 1', isActive: true }],
        },
      },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    fireEvent.click(screen.getByText('Select Topic'));
    fireEvent.click(screen.getByText('Topic 1'));
    expect(screen.getByText('Topic 1')).toBeInTheDocument();
  });

  it('disables topic dropdown when no course is selected', () => {
    store = mockStore({
      ...initialState,
      courses: { ...initialState.courses, isEnrolled: true },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    const topicButton = screen.getByText('Select Topic');
    expect(topicButton).toHaveClass('opacity-50 cursor-not-allowed');
  });

  it('validates title and shows error on invalid input', () => {
    vi.spyOn(inputValidation, 'validateForumText1').mockReturnValue({
      valid: false,
      message: 'Title too short',
    });
    store = mockStore({
      ...initialState,
      courses: { ...initialState.courses, isEnrolled: true },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    const titleInput = screen.getByPlaceholderText('Note Title');
    fireEvent.change(titleInput, { target: { value: 'Test' } });
    fireEvent.click(screen.getByTestId('check-circle'));
    expect(toast.error).toHaveBeenCalledWith('Title too short', expect.any(Object));
    expect(screen.getByText('Title too short')).toBeInTheDocument();
  });

  it('validates content and shows error on invalid input', () => {
    vi.spyOn(inputValidation, 'validateForumTextDescription').mockReturnValue({
      valid: false,
      message: 'Content too short',
    });
    store = mockStore({
      ...initialState,
      courses: { ...initialState.courses, isEnrolled: true },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    const contentInput = screen.getByPlaceholderText('Write your note...');
    fireEvent.change(contentInput, { target: { value: 'Test' } });
    fireEvent.click(screen.getByTestId('check-circle'));
    expect(toast.error).toHaveBeenCalledWith('Content too short', expect.any(Object));
    expect(screen.getByText('Content too short')).toBeInTheDocument();
  });

  it('saves note successfully and calls onNoteAdded', async () => {
    vi.spyOn(inputValidation, 'validateForumText1').mockReturnValue({
      valid: true,
      normalizedText: 'Test Title',
    });
    vi.spyOn(inputValidation, 'validateForumTextDescription').mockReturnValue({
      valid: true,
      normalizedText: 'Test Content',
    });
    vi.spyOn(NotesSlice, 'createNote').mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({
        responseBody: { noteId: 1 },
      }),
    });
    store = mockStore({
      ...initialState,
      courses: {
        ...initialState.courses,
        isEnrolled: true,
        selectedCourse: { courseID: 1, courseName: 'Course 1' },
        selectedTopic: { topicID: 101 },
      },
      topics: {
        ...initialState.topics,
        topicsByCourse: {
          1: [{ topicId: 101, topicName: 'Topic 1', isActive: true }],
        },
      },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    fireEvent.click(screen.getByText('Select Topic'));
    fireEvent.click(screen.getByText('Topic 1'));
    fireEvent.change(screen.getByPlaceholderText('Note Title'), {
      target: { value: 'Test Title' },
    });
    fireEvent.change(screen.getByPlaceholderText('Write your note...'), {
      target: { value: 'Test Content' },
    });
    fireEvent.click(screen.getByTestId('check-circle'));
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Note created successfully!', expect.any(Object));
      expect(onNoteAdded).toHaveBeenCalledWith(
        expect.objectContaining({
          noteId: 1,
          title: 'Test Title',
          content: 'Test Content',
          topic: 'Topic 1',
          course: 'Course 1',
          topicID: 101,
          courseId: 1,
        })
      );
    });
  });

  it('handles save failure and shows error', async () => {
    vi.spyOn(inputValidation, 'validateForumText1').mockReturnValue({
      valid: true,
      normalizedText: 'Test Title',
    });
    vi.spyOn(inputValidation, 'validateForumTextDescription').mockReturnValue({
      valid: true,
      normalizedText: 'Test Content',
    });
    vi.spyOn(NotesSlice, 'createNote').mockReturnValue({
      unwrap: vi.fn().mockRejectedValue(new Error('Failed')),
    });
    store = mockStore({
      ...initialState,
      courses: {
        ...initialState.courses,
        isEnrolled: true,
        selectedCourse: { courseID: 1, courseName: 'Course 1' },
        selectedTopic: { topicID: 101 },
      },
      topics: {
        ...initialState.topics,
        topicsByCourse: {
          1: [{ topicId: 101, topicName: 'Topic 1', isActive: true }],
        },
      },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    fireEvent.click(screen.getByText('Select Topic'));
    fireEvent.click(screen.getByText('Topic 1'));
    fireEvent.change(screen.getByPlaceholderText('Note Title'), {
      target: { value: 'Test Title' },
    });
    fireEvent.change(screen.getByPlaceholderText('Write your note...'), {
      target: { value: 'Test Content' },
    });
    fireEvent.click(screen.getByTestId('check-circle'));
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to create note', expect.any(Object));
    });
  });

  it('shows warning when no sessionID', () => {
    store = mockStore({
      ...initialState,
      auth: { user: null },
      courses: { ...initialState.courses, isEnrolled: true },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    fireEvent.click(screen.getByTestId('check-circle'));
    expect(toast.error).toHaveBeenCalledWith(
      'Session expired. Please log in again.',
      expect.any(Object)
    );
  });

  it('shows warning when no course selected', () => {
    store = mockStore({
      ...initialState,
      courses: { ...initialState.courses, isEnrolled: true },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    fireEvent.click(screen.getByTestId('check-circle'));
    expect(toast.warning).toHaveBeenCalledWith(
      'No enrolled course found. Please enroll in a course.',
      expect.any(Object)
    );
  });

  it('shows warning when no topic selected', () => {
    store = mockStore({
      ...initialState,
      courses: {
        ...initialState.courses,
        isEnrolled: true,
        selectedCourse: { courseID: 1, courseName: 'Course 1' },
      },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    fireEvent.click(screen.getByTestId('check-circle'));
    expect(toast.warning).toHaveBeenCalledWith(
      'Please select a topic for your note.',
      expect.any(Object)
    );
  });

  it('resets form when close button is clicked', () => {
    store = mockStore({
      ...initialState,
      courses: {
        ...initialState.courses,
        isEnrolled: true,
        selectedCourse: { courseID: 1, courseName: 'Course 1' },
      },
      topics: {
        ...initialState.topics,
        topicsByCourse: {
          1: [{ topicId: 101, topicName: 'Topic 1', isActive: true }],
        },
      },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    fireEvent.click(screen.getByText('Select Topic'));
    fireEvent.click(screen.getByText('Topic 1'));
    fireEvent.change(screen.getByPlaceholderText('Note Title'), {
      target: { value: 'Test Title' },
    });
    fireEvent.change(screen.getByPlaceholderText('Write your note...'), {
      target: { value: 'Test Content' },
    });
    fireEvent.click(screen.getByTestId('fa-times'));
    expect(screen.queryByPlaceholderText('Note Title')).not.toBeInTheDocument();
    expect(screen.getByText('Add Note')).toBeInTheDocument();
  });

  it('logs topics error when present', () => {
    store = mockStore({
      ...initialState,
      topics: { ...initialState.topics, error: 'Topics fetch failed' },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      'Failed to load topics: Topics fetch failed'
    );
  });

  it('logs notes error when present', () => {
    store = mockStore({
      ...initialState,
      notes: { ...initialState.notes, error: 'Note operation failed' },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      'Note operation failed: Note operation failed'
    );
  });

  it('syncs selected topic when topic exists in course', () => {
    store = mockStore({
      ...initialState,
      courses: {
        ...initialState.courses,
        isEnrolled: true,
        selectedCourse: { courseID: 1, courseName: 'Course 1' },
        selectedTopic: { topicID: 101 },
      },
      topics: {
        ...initialState.topics,
        topicsByCourse: {
          1: [{ topicId: 101, topicName: 'Topic 1', isActive: true }],
        },
      },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    expect(screen.getByText('Topic 1')).toBeInTheDocument();
  });

  it('does not sync selected topic when topic does not exist in course', () => {
    store = mockStore({
      ...initialState,
      courses: {
        ...initialState.courses,
        isEnrolled: true,
        selectedCourse: { courseID: 1, courseName: 'Course 1' },
        selectedTopic: { topicID: 999 },
      },
      topics: {
        ...initialState.topics,
        topicsByCourse: {
          1: [{ topicId: 101, topicName: 'Topic 1', isActive: true }],
        },
      },
    });
    render(
      <Provider store={store}>
        <AddNotes onNoteAdded={onNoteAdded} />
      </Provider>
    );
    fireEvent.click(screen.getByText('Add Note'));
    expect(screen.getByText('Select Topic')).toBeInTheDocument();
  });
});