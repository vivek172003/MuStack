import { render, screen, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import ViewQuestionModal from './ViewQuestionModal';

describe('ViewQuestionModal Component', () => {
  const mockProps = {
    showViewModal: true,
    currentQuestion: {
      questionID: '1',
      questionText: 'What is 2+2?',
      options: [
        { optionID: '1', optionContent: '4', isCorrect: true },
        { optionID: '2', optionContent: '5', isCorrect: false },
      ],
      questionTypeDescription: 'MCQ',
      topicName: 'Math',
      courseID: '1',
      createdByName: 'Admin',
      createdDate: '2023-01-01T00:00:00Z',
      isActive: true,
      comments: 'Test comment',
    },
    closeViewModal: vi.fn(),
    getQuestionTypeName: vi.fn(() => 'MCQ'),
    getTopicName: vi.fn(() => 'Math'),
    getCourseName: vi.fn(() => 'Course 1'),
    toggleQuestionStatus: vi.fn(),
    openStatusConfirmationModal: vi.fn(),
  };

  it('does not render when showViewModal is false', () => {
    render(<ViewQuestionModal {...mockProps} showViewModal={false} />);
    expect(screen.queryByText(/Question Details/i)).not.toBeInTheDocument();
  });

  it('does not render when currentQuestion is null', () => {
    render(<ViewQuestionModal {...mockProps} currentQuestion={null} />);
    expect(screen.queryByText(/Question Details/i)).not.toBeInTheDocument();
  });

  it('renders question details correctly', () => {
    render(<ViewQuestionModal {...mockProps} />);
    expect(screen.getByText(/Question Details/i)).toBeInTheDocument();
    expect(screen.getByText('What is 2+2?')).toBeInTheDocument();
    expect(screen.getByText('4 (Correct)')).toBeInTheDocument();
    expect(screen.getByText('MCQ')).toBeInTheDocument();
    expect(screen.getByText('Math')).toBeInTheDocument();
    expect(screen.getByText('Course 1')).toBeInTheDocument();
    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.getByText('Test comment')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('calls closeViewModal when Close button is clicked', () => {
    render(<ViewQuestionModal {...mockProps} />);
    const closeButton = screen.getByText(/Close/i);
    fireEvent.click(closeButton);
    expect(mockProps.closeViewModal).toHaveBeenCalled();
  });

  it('calls openStatusConfirmationModal when Mark as Inactive button is clicked', () => {
    render(<ViewQuestionModal {...mockProps} />);
    const statusButton = screen.getByText(/Mark as Inactive/i);
    fireEvent.click(statusButton);
    expect(mockProps.openStatusConfirmationModal).toHaveBeenCalledWith('1', true);
  });
});