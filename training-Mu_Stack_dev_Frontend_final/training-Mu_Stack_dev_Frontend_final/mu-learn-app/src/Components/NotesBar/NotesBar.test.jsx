import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useSelector, useDispatch } from 'react-redux';
import { ToastContainer } from 'react-toastify';
import NotesBar from './NotesBar';
import {
  fetchNotesByCourse,
  deleteNote,
  updateNote,
} from '../../redux/NotesSlice';
import { fetchTopicsByCourse } from '../../redux/TopicsSlice';
import { validateForumText } from '../../inputvalidation';

// Mock dependencies
vi.mock('react-redux', () => ({
  useSelector: vi.fn(),
  useDispatch: vi.fn(),
}));

vi.mock('../../redux/NotesSlice', () => ({
  fetchNotesByCourse: vi.fn(),
  deleteNote: vi.fn(),
  updateNote: vi.fn(),
}));

vi.mock('../../redux/TopicsSlice', () => ({
  fetchTopicsByCourse: vi.fn(),
}));

vi.mock('lucide-react', () => ({
  ChevronRight: () => <span>ChevronRightIcon</span>,
  ChevronLeft: () => <span>ChevronLeftIcon</span>,
  NotebookPen: () => <span>NotebookPenIcon</span>,
}));

vi.mock('../../assets/AssetsImport', () => ({
  FaTrash: () => <span>FaTrashIcon</span>,
  FaEdit: () => <span>FaEditIcon</span>,
  FaEye: () => <span>FaEyeIcon</span>,
  FaTimes: () => <span>FaTimesIcon</span>,
  MdEdit: () => <span>MdEditIcon</span>,
}));

vi.mock('react-toastify', () => ({
  ToastContainer: () => <div data-testid="toast-container" />,
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

vi.mock('../../Components', () => ({
  FilterNotesByCourse: ({ onCourseSelect }) => (
    <div data-testid="filter-notes-by-course">
      <button onClick={() => onCourseSelect('1')}>Select Course 1</button>
    </div>
  ),
  FilterNotesByTopic: ({ onTopicSelect, onClearTopic, selectedTopic }) => (
    <div data-testid="filter-notes-by-topic">
      <button onClick={() => onTopicSelect({ topicId: '101', topicName: 'Topic 1' })}>
        Select Topic 1
      </button>
      {selectedTopic && (
        <button onClick={onClearTopic}>Clear Topic</button>
      )}
    </div>
  ),
  AddNotes: () => <div data-testid="add-notes">Add Notes</div>,
}));

vi.mock('../../inputvalidation', () => ({
  validateForumText: vi.fn(),
}));

describe('NotesBar', () => {
  const mockDispatch = vi.fn();
  const mockUser = {
    sessionID: '123',
    functions: [
      { functionID: 54 }, // NotesAccess
      { functionID: 55 }, // UpdateNotes
      { functionID: 56 }, // DeleteNotes
    ],
  };
  const mockNotes = [
    {
      noteId: '1',
      courseID: '1',
      courseName: 'Course 1',
      topicID: '101',
      topicName: 'Topic 1',
      title: 'Note 1',
      content: 'Content of Note 1',
    },
    {
      noteId: '2',
      courseID: '1',
      courseName: 'Course 1',
      topicID: '101',
      topicName: 'Topic 1',
      title: 'Note 2',
      content: 'Content of Note 2',
    },
  ];
  const mockTopics = [
    { topicId: '101', topicName: 'Topic 1', isActive: true },
    { topicId: '102', topicName: 'Topic 2', isActive: true },
  ];
  const mockState = {
    auth: { user: mockUser },
    courses: {
      isEnrolled: true,
      selectedCourse: { courseID: '1', courseName: 'Course 1' },
    },
    notes: {
      notesByCourse: { '1': mockNotes },
      loading: false,
      error: null,
      message: '',
    },
    topics: {
      topicsByCourse: { '1': mockTopics },
      loading: false,
      error: null,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    useDispatch.mockReturnValue(mockDispatch);
    useSelector.mockImplementation((selector) => selector(mockState));
    fetchNotesByCourse.mockReturnValue({ type: 'fetchNotesByCourse' });
    fetchTopicsByCourse.mockReturnValue({ type: 'fetchTopicsByCourse' });
    deleteNote.mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) });
    updateNote.mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) });
    validateForumText.mockImplementation((text) => ({
      valid: text.trim().length > 0,
      message: text.trim().length === 0 ? 'Field cannot be empty' : '',
      normalizedText: text.trim(),
    }));
  });

  it('renders collapsed sidebar when isOpen is false', () => {
    render(<NotesBar isOpen={false} setIsOpen={vi.fn()} />);

    expect(screen.getByText('NotebookPenIcon')).toBeInTheDocument();
    expect(screen.getByText('ChevronLeftIcon')).toBeInTheDocument();
    expect(screen.queryByTestId('filter-notes-by-course')).not.toBeInTheDocument();
  });

  it('renders expanded sidebar when isOpen is true', () => {
    render(<NotesBar isOpen={true} setIsOpen={vi.fn()} />);

    const header = screen.getByText((content, element) =>
      element.textContent.includes('Personal') && element.textContent.includes('Notes')
    );
    expect(header).toBeInTheDocument();
    expect(screen.getByText(/Filter Notes/)).toBeInTheDocument();
    expect(screen.getByTestId('filter-notes-by-course')).toBeInTheDocument();
    expect(screen.getByTestId('add-notes')).toBeInTheDocument();
    expect(screen.getByText('ChevronRightIcon')).toBeInTheDocument();
  });

  it('does not render notes content when NotesAccess is false', () => {
    const noAccessState = {
      ...mockState,
      auth: {
        user: {
          ...mockUser,
          functions: [], // No NotesAccess
        },
      },
    };
    useSelector.mockImplementation((selector) => selector(noAccessState));

    render(<NotesBar isOpen={true} setIsOpen={vi.fn()} />);

    expect(screen.queryByText('Your Notes')).not.toBeInTheDocument();
    expect(screen.queryByTestId('add-notes')).not.toBeInTheDocument();
  });

  it('toggles sidebar when clicking the toggle button', () => {
    const setIsOpen = vi.fn();
    render(<NotesBar isOpen={true} setIsOpen={setIsOpen} />);

    const toggleButton = screen.getByLabelText('Collapse sidebar');
    fireEvent.click(toggleButton);
    expect(setIsOpen).toHaveBeenCalledWith(false);

    render(<NotesBar isOpen={false} setIsOpen={setIsOpen} />);
    const expandButton = screen.getByLabelText('Expand sidebar');
    fireEvent.click(expandButton);
    expect(setIsOpen).toHaveBeenCalledWith(true);
  });

  it('fetches notes and topics when course is selected', async () => {
    render(<NotesBar isOpen={true} setIsOpen={vi.fn()} />);

    const selectCourseButton = screen.getByText('Select Course 1');
    fireEvent.click(selectCourseButton);

    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalledWith(fetchNotesByCourse({ courseId: '1', sessionID: '123' }));
      expect(mockDispatch).toHaveBeenCalledWith(fetchTopicsByCourse({ courseId: '1', sessionID: '123' }));
    });

    expect(screen.getByTestId('filter-notes-by-topic')).toBeInTheDocument();
  });

  it('filters notes by topic when topic is selected', async () => {
    render(<NotesBar isOpen={true} setIsOpen={vi.fn()} />);

    fireEvent.click(screen.getByText('Select Course 1'));
    fireEvent.click(screen.getByText('Select Topic 1'));

    await waitFor(() => {
      expect(screen.getByText('Note 1')).toBeInTheDocument();
      expect(screen.getByText('Note 2')).toBeInTheDocument();
    });
  });

  it('clears topic filter when clear topic is clicked', async () => {
    render(<NotesBar isOpen={true} setIsOpen={vi.fn()} />);

    fireEvent.click(screen.getByText('Select Course 1'));
    fireEvent.click(screen.getByText('Select Topic 1'));
    fireEvent.click(screen.getByText('Clear Topic'));

    await waitFor(() => {
      expect(screen.getByText('Note 1')).toBeInTheDocument();
      expect(screen.getByText('Note 2')).toBeInTheDocument();
    });
  });

  it('displays loading state when notes are loading', () => {
    const loadingState = {
      ...mockState,
      notes: { ...mockState.notes, loading: true },
    };
    useSelector.mockImplementation((selector) => selector(loadingState));

    render(<NotesBar isOpen={true} setIsOpen={vi.fn()} />);

    const spinner = screen.getByTestId('notes-loading-spinner');
    expect(spinner).toHaveClass('animate-spin');
  });

  it('displays empty state when no notes are available', () => {
    const emptyState = {
      ...mockState,
      notes: { ...mockState.notes, notesByCourse: { '1': [] } },
    };
    useSelector.mockImplementation((selector) => selector(emptyState));

    render(<NotesBar isOpen={true} setIsOpen={vi.fn()} />);

    expect(screen.getByText('No notes found for this course.')).toBeInTheDocument();
    expect(screen.getByText('NotebookPenIcon')).toBeInTheDocument();
  });

  it('displays view modal when clicking view note', () => {
    render(<NotesBar isOpen={true} setIsOpen={vi.fn()} />);

    const viewButton = screen.getByLabelText('View note Note 1');
    fireEvent.click(viewButton);

    const viewModal = screen.getByText('View Note').closest('.fixed');
    const modal = within(viewModal);
    expect(modal.getByText('Course 1')).toBeInTheDocument();
    expect(modal.getByText('Topic 1')).toBeInTheDocument();
    expect(modal.getByText('Note 1')).toBeInTheDocument();
    expect(modal.getByText('Content of Note 1')).toBeInTheDocument();
  });

  it('disables edit and delete buttons in view modal when not enrolled', () => {
    const notEnrolledState = {
      ...mockState,
      courses: { ...mockState.courses, isEnrolled: false },
    };
    useSelector.mockImplementation((selector) => selector(notEnrolledState));

    render(<NotesBar isOpen={true} setIsOpen={vi.fn()} />);

    fireEvent.click(screen.getByLabelText('View note Note 1'));

    const editButton = screen.getByLabelText('Edit note');
    const deleteButton = screen.getByLabelText('Delete note');
    expect(editButton).toHaveClass('cursor-not-allowed');
    expect(deleteButton).toHaveClass('cursor-not-allowed');
  });

  it('opens edit modal from view modal when enrolled', () => {
    render(<NotesBar isOpen={true} setIsOpen={vi.fn()} />);

    fireEvent.click(screen.getByLabelText('View note Note 1'));
    fireEvent.click(screen.getByLabelText('Edit note'));

    expect(screen.getByText('Edit Note')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Note 1')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Content of Note 1')).toBeInTheDocument();
  });

  it('validates and updates note in edit modal', async () => {
    render(<NotesBar isOpen={true} setIsOpen={vi.fn()} />);

    fireEvent.click(screen.getByLabelText('View note Note 1'));
    fireEvent.click(screen.getByLabelText('Edit note'));

    const titleInput = screen.getByLabelText('Note title');
    const contentInput = screen.getByLabelText('Note content');

    fireEvent.change(titleInput, { target: { value: 'Updated Note' } });
    fireEvent.change(contentInput, { target: { value: 'Updated Content' } });

    const saveButton = screen.getByLabelText('Save changes');
    expect(saveButton).not.toBeDisabled();

    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(updateNote).toHaveBeenCalledWith({
        updatedNote: {
          noteId: '1',
          noteTitle: 'Updated Note',
          content: 'Updated Content',
          courseID: '1',
          courseName: 'Course 1',
          topicID: '101',
          topicName: 'Topic 1',
          title: 'Updated Note',
        },
        sessionID: '123',
      });
      expect(screen.queryByText('Edit Note')).not.toBeInTheDocument();
    });
  });

  it('shows validation errors in edit modal when fields are empty', () => {
    render(<NotesBar isOpen={true} setIsOpen={vi.fn()} />);

    fireEvent.click(screen.getByLabelText('View note Note 1'));
    fireEvent.click(screen.getByLabelText('Edit note'));

    const titleInput = screen.getByLabelText('Note title');
    fireEvent.change(titleInput, { target: { value: '' } });

    expect(screen.getByText('Field cannot be empty')).toBeInTheDocument();
    expect(screen.getByLabelText('Save changes')).toBeDisabled();
  });

  it('opens delete confirmation modal and deletes note', async () => {
    render(<NotesBar isOpen={true} setIsOpen={vi.fn()} />);

    fireEvent.click(screen.getByLabelText('View note Note 1'));
    fireEvent.click(screen.getByLabelText('Delete note'));

    expect(screen.getByText('Confirm Delete')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Confirm delete'));

    await waitFor(() => {
      expect(deleteNote).toHaveBeenCalledWith({ noteId: '1', sessionID: '123' });
      expect(screen.queryByText('Confirm Delete')).not.toBeInTheDocument();
    });
  });

  it('closes modals when clicking cancel or close', () => {
    render(<NotesBar isOpen={true} setIsOpen={vi.fn()} />);

    // View Modal
    fireEvent.click(screen.getByLabelText('View note Note 1'));
    fireEvent.click(screen.getByLabelText('Close view modal'));
    expect(screen.queryByText('View Note')).not.toBeInTheDocument();

    // Edit Modal
    fireEvent.click(screen.getByLabelText('View note Note 1'));
    fireEvent.click(screen.getByLabelText('Edit note'));
    fireEvent.click(screen.getByLabelText('Close edit modal'));
    expect(screen.queryByText('Edit Note')).not.toBeInTheDocument();

    // Delete Modal
    fireEvent.click(screen.getByLabelText('View note Note 1'));
    fireEvent.click(screen.getByLabelText('Delete note'));
    fireEvent.click(screen.getByLabelText('Cancel delete'));
    expect(screen.queryByText('Confirm Delete')).not.toBeInTheDocument();
  });

  it('displays toast for errors', () => {
    const errorState = {
      ...mockState,
      notes: { ...mockState.notes, error: 'Failed to fetch notes' },
    };
    useSelector.mockImplementation((selector) => selector(errorState));

    render(<NotesBar isOpen={true} setIsOpen={vi.fn()} />);

    expect(require('react-toastify').toast.error).toHaveBeenCalledWith(
      'Failed to load notes: Failed to fetch notes'
    );
  });
});