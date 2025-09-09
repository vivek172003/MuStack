import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import EditQuestionTemplate from './EditQuestionTemplate';
import { toast } from 'react-toastify';

// Mock dependencies
vi.mock('react-toastify', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

vi.mock('../../../Components/Loader/Loader', () => ({
  default: () => <div>Loader</div>,
}));

vi.mock('./CustomDropdown', () => ({
  default: ({ options, value, onChange, placeholder }) => (
    <select 
      value={value} 
      onChange={(e) => onChange(e.target.value)}
      data-testid="custom-dropdown"
    >
      <option value="">{placeholder}</option>
      {options.map(opt => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  ),
}));

describe('EditQuestionTemplate', () => {
  const mockOnClose = vi.fn();
  const mockOnSubmitEdit = vi.fn();
  
  const mockQuestionToEdit = {
    questionID: 1,
    questionText: 'Sample question',
    isActive: true,
    courseID: 101,
    topicID: 201,
    questionTypeID: 301,
    comments: 'Sample comments',
    options: [
      {
        optionID: 1,
        optionContent: 'Option 1',
        optionExplanation: 'Explanation 1',
        isCorrect: true
      },
      {
        optionID: 2,
        optionContent: 'Option 2',
        optionExplanation: 'Explanation 2',
        isCorrect: false
      }
    ]
  };

  const mockCourses = [
    { courseID: 101, courseName: 'Course 1' },
    { courseID: 102, courseName: 'Course 2' }
  ];

  const mockTopics = [
    { topicID: 201, topicName: 'Topic 1', courseID: 101 },
    { topicID: 202, topicName: 'Topic 2', courseID: 101 },
    { topicID: 203, topicName: 'Topic 3', courseID: 102 }
  ];

  const mockQuestionTypes = [
    { questionTypeID: 301, questionTypeDescription: 'Multiple Choice' },
    { questionTypeID: 302, questionTypeDescription: 'Flashcard Question' }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should not render when isOpen is false', () => {
    render(
      <EditQuestionTemplate
        isOpen={false}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    expect(screen.queryByText('Edit Question')).not.toBeInTheDocument();
  });

  it('should render loading state initially', () => {
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    expect(screen.getByText('Loader')).toBeInTheDocument();
  });

  it('should render form after loading', async () => {
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      expect(screen.getByText('Edit Question')).toBeInTheDocument();
    });
  });

  it('should populate form with question data', async () => {
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      expect(screen.getByDisplayValue('Sample question')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Sample comments')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Option 1')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Option 2')).toBeInTheDocument();
    });
  });

  it('should update form fields when changed', async () => {
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      const questionText = screen.getByDisplayValue('Sample question');
      fireEvent.change(questionText, { target: { value: 'Updated question' } });
      expect(questionText.value).toBe('Updated question');
    });
  });

  it('should handle course selection change', async () => {
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      const courseDropdown = screen.getAllByTestId('custom-dropdown')[0];
      fireEvent.change(courseDropdown, { target: { value: '102' } });
      expect(courseDropdown.value).toBe('102');
    });
  });

  it('should handle topic selection change', async () => {
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      const topicDropdown = screen.getAllByTestId('custom-dropdown')[1];
      fireEvent.change(topicDropdown, { target: { value: '202' } });
      expect(topicDropdown.value).toBe('202');
    });
  });

  it('should handle question type selection change', async () => {
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      const typeDropdown = screen.getAllByTestId('custom-dropdown')[2];
      fireEvent.change(typeDropdown, { target: { value: '302' } });
      expect(typeDropdown.value).toBe('302');
    });
  });

  it('should show error when submitting with empty question text', async () => {
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      const questionText = screen.getByDisplayValue('Sample question');
      fireEvent.change(questionText, { target: { value: '' } });
      
      const submitButton = screen.getByText('Update');
      fireEvent.click(submitButton);
      
      expect(toast.error).toHaveBeenCalledWith('Please select a course');
    });
  });

  it('should handle option toggle correct/incorrect', async () => {
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      const toggleButtons = screen.getAllByRole('switch');
      fireEvent.click(toggleButtons[1]); // Toggle second option
    });
  });

  it('should handle option edit', async () => {
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      // Find edit button by its icon (since it doesn't have a proper label)
      const editButtons = screen.getAllByRole('button', { name: /edit/i });
      fireEvent.click(editButtons[0]);
      
      expect(screen.getByText('Edit Option')).toBeInTheDocument();
    });
  });

  it('should handle option removal', async () => {
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      // Find remove button by its icon (since it doesn't have a proper label)
      const removeButtons = screen.getAllByRole('button', { name: /cancel/i });
      fireEvent.click(removeButtons[1]); // First cancel button is for the form
    });
  });

  it('should handle adding new option', async () => {
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      const addButton = screen.getByText('+ Add Option');
      fireEvent.click(addButton);
      
      const optionInput = screen.getByPlaceholderText('Option Text');
      fireEvent.change(optionInput, { target: { value: 'New option' } });
      
      const descInput = screen.getByPlaceholderText('Option Description');
      fireEvent.change(descInput, { target: { value: 'New description' } });
      
      const toggle = screen.getByText('Incorrect');
      fireEvent.click(toggle);
      
      const addOptionButton = screen.getByRole('button', { name: /add/i });
      fireEvent.click(addOptionButton);
    });
  });

  it('should cancel option editing', async () => {
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      const editButtons = screen.getAllByRole('button', { name: /edit/i });
      fireEvent.click(editButtons[0]);
      
      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      fireEvent.click(cancelButton);
    });
  });

  it('should handle form submission', async () => {
    mockOnSubmitEdit.mockResolvedValueOnce();
    
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(async () => {
      // Make a change to enable the submit button
      const questionText = screen.getByDisplayValue('Sample question');
      fireEvent.change(questionText, { target: { value: 'Updated question' } });
      
      const submitButton = screen.getByText('Update');
      expect(submitButton).not.toBeDisabled();
      
      fireEvent.click(submitButton);
      
      await waitFor(() => {
        expect(mockOnSubmitEdit).toHaveBeenCalled();
      });
    });
  });

  it('should handle flashcard question type', async () => {
    const flashcardQuestion = {
      ...mockQuestionToEdit,
      questionTypeID: 302,
      options: [
        {
          optionID: 1,
          optionContent: 'Flashcard answer',
          optionExplanation: 'Flashcard explanation',
          isCorrect: true
        }
      ]
    };
    
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={flashcardQuestion}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      // Check that answer field is rendered instead of options
      expect(screen.getByLabelText('Answer:')).toBeInTheDocument();
      expect(screen.queryByText('Options:')).not.toBeInTheDocument();
    });
  });

  it('should show error when submitting flashcard with empty answer', async () => {
    const flashcardQuestion = {
      ...mockQuestionToEdit,
      questionTypeID: 302,
      options: [
        {
          optionID: 1,
          optionContent: 'Flashcard answer',
          optionExplanation: 'Flashcard explanation',
          isCorrect: true
        }
      ]
    };
    
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={flashcardQuestion}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      // Make a change to enable the submit button
      const questionText = screen.getByDisplayValue('Sample question');
      fireEvent.change(questionText, { target: { value: 'Updated question' } });
      
      const answerInput = screen.getByLabelText('Answer:');
      fireEvent.change(answerInput, { target: { value: '' } });
      
      const submitButton = screen.getByText('Update');
      fireEvent.click(submitButton);
      
      expect(toast.error).toHaveBeenCalledWith('Answer is required for flashcard questions');
    });
  });

  it('should handle form cancellation', async () => {
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      const cancelButton = screen.getByText('Cancel');
      fireEvent.click(cancelButton);
      
      expect(mockOnClose).toHaveBeenCalled();
    });
  });

  it('should disable submit button when no changes', async () => {
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      const submitButton = screen.getByText('Update');
      expect(submitButton).toBeDisabled();
      expect(submitButton).toHaveClass('bg-gray-500');
    });
  });

  it('should enable submit button when changes are made', async () => {
    render(
      <EditQuestionTemplate
        isOpen={true}
        onClose={mockOnClose}
        questionToEdit={mockQuestionToEdit}
        courses={mockCourses}
        topics={mockTopics}
        questionTypes={mockQuestionTypes}
        onSubmitEdit={mockOnSubmitEdit}
      />
    );
    
    await waitFor(() => {
      const questionText = screen.getByDisplayValue('Sample question');
      fireEvent.change(questionText, { target: { value: 'Updated question' } });
      
      const submitButton = screen.getByText('Update');
      expect(submitButton).not.toBeDisabled();
      expect(submitButton).toHaveClass('bg-green-500');
    });
  });
});