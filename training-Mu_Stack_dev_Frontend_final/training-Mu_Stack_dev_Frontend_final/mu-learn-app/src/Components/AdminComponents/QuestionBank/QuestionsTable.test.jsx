import { render, screen, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import QuestionsTable, { QuestionRow } from './QuestionsTable';

describe('QuestionsTable Component', () => {
  const mockProps = {
    filteredQuestions: [
      {
        questionID: '1',
        questionText: 'What is 2+2?',
        isActive: true,
        options: [
          { optionID: '1', optionContent: '4', isCorrect: true },
          { optionID: '2', optionContent: '5', isCorrect: false },
        ],
        topicID: '1',
        questionTypeID: '1',
      },
    ],
    getCorrectAnswer: vi.fn(() => '4'),
    getQuestionTypeName: vi.fn(() => 'MCQ'),
    getTopicName: vi.fn(() => 'Math'),
    toggleQuestionStatus: vi.fn(),
    handleView: vi.fn(),
    handleEdit: vi.fn(),
    questionTypeLoading: false,
    openStatusConfirmationModal: vi.fn(),
  };

  it('renders table with questions', () => {
    render(<QuestionsTable {...mockProps} />);
    expect(screen.getByText('What is 2+2?')).toBeInTheDocument();
    expect(screen.getByText('MCQ')).toBeInTheDocument();
    expect(screen.getByText('Math')).toBeInTheDocument();
  });

  it('displays no questions message when filteredQuestions is empty', () => {
    render(<QuestionsTable {...mockProps} filteredQuestions={[]} />);
    expect(screen.getByText(/No questions found/i)).toBeInTheDocument();
  });

  it('displays loading message when questionTypeLoading is true', () => {
    render(<QuestionsTable {...mockProps} questionTypeLoading={true} />);
    expect(screen.getByText(/Loading questions/i)).toBeInTheDocument();
  });
});

describe('QuestionRow Component', () => {
  const mockProps = {
    question: {
      questionID: '1',
      questionText: 'What is 2+2?',
      isActive: true,
      options: [
        { optionID: '1', optionContent: '4', isCorrect: true },
        { optionID: '2', optionContent: '5', isCorrect: false },
      ],
      topicID: '1',
    },
    getQuestionTypeName: vi.fn(() => 'MCQ'),
    getTopicName: vi.fn(() => 'Math'),
    handleView: vi.fn(),
    handleEdit: vi.fn(),
  };

  it('renders question row correctly', () => {
    render(<QuestionRow {...mockProps} />);
    expect(screen.getByText('What is 2+2?')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('MCQ')).toBeInTheDocument();
    expect(screen.getByText('Math')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('toggles show more/less for long question text', () => {
    const longQuestion = {
      ...mockProps.question,
      questionText: 'A'.repeat(150),
    };
    render(<QuestionRow {...mockProps} question={longQuestion} />);
    const showMore = screen.getByText(/Show more/i);
    fireEvent.click(showMore);
    expect(screen.getByText(/Show less/i)).toBeInTheDocument();
  });

  it('calls handleView when view button is clicked', () => {
    render(<QuestionRow {...mockProps} />);
    const viewButton = screen.getByTitle('View');
    fireEvent.click(viewButton);
    expect(mockProps.handleView).toHaveBeenCalledWith(mockProps.question);
  });

  it('calls handleEdit when edit button is clicked', () => {
    render(<QuestionRow {...mockProps} />);
    const editButton = screen.getByTitle('Edit');
    fireEvent.click(editButton);
    expect(mockProps.handleEdit).toHaveBeenCalledWith('1');
  });
});