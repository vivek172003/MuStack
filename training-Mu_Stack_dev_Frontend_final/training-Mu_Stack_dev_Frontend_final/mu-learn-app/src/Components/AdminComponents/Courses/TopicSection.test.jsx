/* eslint-disable no-unused-vars */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as reactRedux from 'react-redux';
import TopicSection from './TopicSection';
import { fetchTopicDetails } from '../../../redux/courseSlice';

// Mock the dependencies
vi.mock('react-redux', () => ({
  useDispatch: vi.fn(),
}));

vi.mock('./TopicItem', () => ({
  default: ({ topic, index, topics, setTopics, errors }) => (
    <div data-testid={`topic-item-${index}`} className="topic-item-mock">
      <div data-testid={`topic-name-${index}`}>{topic.topicName}</div>
      <button 
        data-testid={`remove-topic-${index}`} 
        onClick={() => {
          const newTopics = [...topics];
          newTopics.splice(index, 1);
          setTopics(newTopics);
        }}
      >
        Remove
      </button>
    </div>
  )
}));

vi.mock('./CustomDropDown', () => ({
  default: ({ options, value, onChange, placeholder, error }) => (
    <div className="custom-dropdown-mock">
      <select 
        data-testid="custom-dropdown"
        value={value} 
        onChange={onChange}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && <div data-testid="dropdown-error">{error}</div>}
    </div>
  )
}));

describe('TopicSection Component', () => {
  const dispatchMock = vi.fn();
  
  const defaultProps = {
    topics: [],
    setTopics: vi.fn(),
    allTopics: [
      { topicID: '1', topicName: 'Topic 1' },
      { topicID: '2', topicName: 'Topic 2' }
    ],
    errors: {},
    setErrors: vi.fn(),
    touched: {},
    setTouched: vi.fn(),
    setConfirmModal: vi.fn(),
    setConfirmAction: vi.fn(),
    setConfirmMessage: vi.fn()
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(reactRedux.useDispatch).mockReturnValue(dispatchMock);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it('renders correctly with default props', () => {
    render(<TopicSection {...defaultProps} />);
    
    expect(screen.getByText('+ Add Topic')).toBeInTheDocument();
    expect(screen.getByText('OR')).toBeInTheDocument();
    expect(screen.getByText('Topics *')).toBeInTheDocument();
    expect(screen.getByTestId('custom-dropdown')).toBeInTheDocument();
  });

  it('shows error message when topics error exists and topics array is empty', () => {
    const props = {
      ...defaultProps,
      errors: { topics: 'At least one topic is required' }
    };

    render(<TopicSection {...props} />);
    
    expect(screen.getByText('At least one topic is required')).toBeInTheDocument();
    expect(screen.getByTestId('dropdown-error')).toBeInTheDocument();
  });

  it('shows subtopics error when it exists', () => {
    const props = {
      ...defaultProps,
      errors: { subtopics: 'At least one subtopic is required' }
    };

    render(<TopicSection {...props} />);
    
    expect(screen.getByText('At least one subtopic is required')).toBeInTheDocument();
  });

  it('adds a new empty topic when Add Topic button is clicked', async () => {
    const setTopicsMock = vi.fn();
    const setErrorsMock = vi.fn();
    
    const props = {
      ...defaultProps,
      setTopics: setTopicsMock,
      setErrors: setErrorsMock,
      errors: { topics: 'At least one topic is required' }
    };

    render(<TopicSection {...props} />);
    
    const addButton = screen.getByText('+ Add Topic');
    await userEvent.click(addButton);
    
    expect(setTopicsMock).toHaveBeenCalledWith([
      {
        topicName: '',
        comments: '',
        isActive: true,
        isOpen: true,
        subtopics: []
      }
    ]);
    
    expect(setErrorsMock).toHaveBeenCalled();
  });

  it('renders topic items for each topic in the array', () => {
    const props = {
      ...defaultProps,
      topics: [
        { topicName: 'Topic One', comments: '', isActive: true, isOpen: true, subtopics: [] },
        { topicName: 'Topic Two', comments: '', isActive: true, isOpen: true, subtopics: [] }
      ]
    };

    render(<TopicSection {...props} />);
    
    expect(screen.getByTestId('topic-item-0')).toBeInTheDocument();
    expect(screen.getByTestId('topic-item-1')).toBeInTheDocument();
    expect(screen.getByTestId('topic-name-0')).toHaveTextContent('Topic One');
    expect(screen.getByTestId('topic-name-1')).toHaveTextContent('Topic Two');
  });

  it('allows removing a topic through the TopicItem component', async () => {
    const setTopicsMock = vi.fn();
    
    const props = {
      ...defaultProps,
      topics: [
        { topicName: 'Topic One', comments: '', isActive: true, isOpen: true, subtopics: [] },
        { topicName: 'Topic Two', comments: '', isActive: true, isOpen: true, subtopics: [] }
      ],
      setTopics: setTopicsMock
    };

    render(<TopicSection {...props} />);
    
    const removeButton = screen.getByTestId('remove-topic-0');
    await userEvent.click(removeButton);
    
    expect(setTopicsMock).toHaveBeenCalledWith([
      { topicName: 'Topic Two', comments: '', isActive: true, isOpen: true, subtopics: [] }
    ]);
  });

  it('selects a topic from the dropdown and adds it to topics', async () => {
    const setTopicsMock = vi.fn();
    const setErrorsMock = vi.fn();
    
    const topicDetailsResponse = {
      comments: 'Topic details',
      isActive: true,
      subtopics: [
        {
          subtopicID: '101',
          subtopicName: 'Subtopic 1',
          isActive: true,
          comments: 'Subtopic comment',
          subtopicContent: [
            {
              heading: 'Heading 1',
              codeSnippet: 'console.log("test")',
              language: 'javascript',
              content: ['Point 1', 'Point 2']
            }
          ]
        }
      ]
    };
    
    // Mock successful dispatch and unwrap
    dispatchMock.mockReturnValue({
      unwrap: () => Promise.resolve(topicDetailsResponse)
    });

    const props = {
      ...defaultProps,
      setTopics: setTopicsMock,
      setErrors: setErrorsMock
    };

    render(<TopicSection {...props} />);
    
    const dropdown = screen.getByTestId('custom-dropdown');
    fireEvent.change(dropdown, { target: { value: '1' } });
    
    await waitFor(() => {
      expect(dispatchMock).toHaveBeenCalledWith(fetchTopicDetails({ topicId: 1 }));
      expect(setTopicsMock).toHaveBeenCalledWith([
        {
          topicID: '1',
          topicName: 'Topic 1',
          comments: 'Topic details',
          isActive: true,
          isOpen: false,
          subtopics: [{
            subtopicID: '101',
            subtopicName: 'Subtopic 1',
            isActive: true,
            comments: 'Subtopic comment',
            subtopicContent: [{
              heading: 'Heading 1',
              codeSnippets: 'console.log("test")',
              language: 'javascript',
              contentPoints: ['Point 1', 'Point 2']
            }]
          }]
        }
      ]);
      expect(setErrorsMock).toHaveBeenCalled();
    });
  });

  it('handles cached response from fetchTopicDetails', async () => {
    const setTopicsMock = vi.fn();
    const setErrorsMock = vi.fn();
    
    const topicDetailsResponse = {
      cacheKey: 'topic-1',
      data: {
        comments: 'Topic details',
        isActive: true,
        subtopics: [
          {
            subtopicID: '101',
            subtopicName: 'Subtopic 1',
            isActive: true,
            comments: 'Subtopic comment',
            subtopicContent: [
              {
                heading: 'Heading 1',
                codeSnippet: 'console.log("test")',
                language: 'javascript',
                content: ['Point 1', 'Point 2']
              }
            ]
          }
        ]
      }
    };
    
    dispatchMock.mockReturnValue({
      unwrap: () => Promise.resolve(topicDetailsResponse)
    });

    const props = {
      ...defaultProps,
      setTopics: setTopicsMock,
      setErrors: setErrorsMock
    };

    render(<TopicSection {...props} />);
    
    const dropdown = screen.getByTestId('custom-dropdown');
    fireEvent.change(dropdown, { target: { value: '1' } });
    
    await waitFor(() => {
      expect(dispatchMock).toHaveBeenCalledWith(fetchTopicDetails({ topicId: 1 }));
      expect(setTopicsMock).toHaveBeenCalledWith([
        {
          topicID: '1',
          topicName: 'Topic 1',
          comments: 'Topic details',
          isActive: true,
          isOpen: false,
          subtopics: [{
            subtopicID: '101',
            subtopicName: 'Subtopic 1',
            isActive: true,
            comments: 'Subtopic comment',
            subtopicContent: [{
              heading: 'Heading 1',
              codeSnippets: 'console.log("test")',
              language: 'javascript',
              contentPoints: ['Point 1', 'Point 2']
            }]
          }]
        }
      ]);
    });
  });

  it('handles error in fetchTopicDetails', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    
    dispatchMock.mockReturnValue({
      unwrap: () => Promise.reject(new Error('API Error'))
    });

    render(<TopicSection {...defaultProps} />);
    
    const dropdown = screen.getByTestId('custom-dropdown');
    
    try {
      fireEvent.change(dropdown, { target: { value: '1' } });
      
      await waitFor(() => {
        expect(dispatchMock).toHaveBeenCalledWith(fetchTopicDetails({ topicId: 1 }));
      });
    } catch (error) {
      expect(error.message).toBe('API Error');
    }

    consoleErrorSpy.mockRestore();
  });

  it('does nothing when empty value is selected in dropdown', async () => {
    const setTopicsMock = vi.fn();
    
    const props = {
      ...defaultProps,
      setTopics: setTopicsMock
    };

    render(<TopicSection {...props} />);
    
    const dropdown = screen.getByTestId('custom-dropdown');
    fireEvent.change(dropdown, { target: { value: '' } });
    
    await waitFor(() => {
      expect(dispatchMock).not.toHaveBeenCalled();
      expect(setTopicsMock).not.toHaveBeenCalled();
    });
  });
});