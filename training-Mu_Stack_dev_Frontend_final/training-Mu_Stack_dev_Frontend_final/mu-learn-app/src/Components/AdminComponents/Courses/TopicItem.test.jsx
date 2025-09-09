/* eslint-disable react/react-in-jsx-scope */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TopicItem from './TopicItem';


// Mock the imports
vi.mock('../../../assets/AssetsImport', () => ({
  ChevronDown: () => <div data-testid="chevron-down">ChevronDown</div>,
  ChevronUp: () => <div data-testid="chevron-up">ChevronUp</div>
}));

// Mock SubtopicItem component
vi.mock('./SubtopicItem', () => ({
  // eslint-disable-next-line no-unused-vars
  default: ({ subtopic, topicIndex, subtopicIndex, topics, setTopics, errors, setErrors, touched, setTouched }) => (
    <div data-testid={`subtopic-item-${topicIndex}-${subtopicIndex}`}>
      SubtopicItem: {subtopic.subtopicName || `Subtopic ${subtopicIndex + 1}`}
    </div>
  )
}));

describe('TopicItem Component', () => {
  let mockProps;
  
  beforeEach(() => {
    mockProps = {
      topic: {
        topicName: 'Test Topic',
        isOpen: false,
        comments: 'Test comments',
        subtopics: [
          { subtopicName: 'Subtopic 1', isOpen: false },
          { subtopicName: 'Subtopic 2', isOpen: true }
        ]
      },
      index: 0,
      topics: [
        {
          topicName: 'Test Topic',
          isOpen: false,
          comments: 'Test comments',
          subtopics: [
            { subtopicName: 'Subtopic 1', isOpen: false },
            { subtopicName: 'Subtopic 2', isOpen: true }
          ]
        },
        {
          topicName: 'Second Topic',
          isOpen: true,
          comments: 'More comments',
          subtopics: []
        }
      ],
      setTopics: vi.fn(),
      errors: {},
      setErrors: vi.fn(),
      touched: {},
      setTouched: vi.fn(),
      setConfirmModal: vi.fn(),
      setConfirmAction: vi.fn(),
      setConfirmMessage: vi.fn()
    };
  });

  it('renders correctly with initial props', () => {
    render(<TopicItem {...mockProps} />);
    
    expect(screen.getByText('Test Topic')).toBeInTheDocument();
    expect(screen.getByText('Remove')).toBeInTheDocument();
    expect(screen.getByTestId('chevron-down')).toBeInTheDocument();
  });

  it('toggles the accordion when clicked', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<TopicItem {...mockProps} />);
    
    // Initial state: accordion is closed
    expect(screen.getByTestId('chevron-down')).toBeInTheDocument();
    
    // Click to open
    await user.click(screen.getByText('Test Topic'));
    
    // Check if setTopics was called correctly
    expect(mockProps.setTopics).toHaveBeenCalledTimes(1);
    expect(mockProps.setTopics).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({ isOpen: true }),
      expect.anything()
    ]));
    
    // Mock the state update
    mockProps.topic.isOpen = true;
    rerender(<TopicItem {...mockProps} />);
    
    // Accordion should be open
    expect(screen.getByTestId('chevron-up')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Topic Name *')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Comments (optional)')).toBeInTheDocument();
    expect(screen.getByText('Subtopics')).toBeInTheDocument();
  });
  
  it('handles topic name change', async () => {
    const user = userEvent.setup();
    mockProps.topic.isOpen = true;
    render(<TopicItem {...mockProps} />);
    
    const input = screen.getByPlaceholderText('Topic Name *');
    await user.clear(input);
    await user.type(input, 'Updated Topic Name');
    
    expect(mockProps.setTopics).toHaveBeenCalled();
    expect(mockProps.setTopics).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({ topicName: 'Updated Topic Name' }),
      expect.anything()
    ]));
  });

  it('validates topic name when empty', async () => {
    const user = userEvent.setup();
    mockProps.topic.isOpen = true;
    render(<TopicItem {...mockProps} />);
    
    const input = screen.getByPlaceholderText('Topic Name *');
    await user.clear(input);
    
    expect(mockProps.setErrors).toHaveBeenCalledWith(expect.objectContaining({
      "topic_0_name": "Topic name is required"
    }));
  });

  it('clears validation error when topic name is provided', async () => {
    const user = userEvent.setup();
    mockProps.topic.isOpen = true;
    mockProps.errors = { "topic_0_name": "Topic name is required" };
    render(<TopicItem {...mockProps} />);
    
    const input = screen.getByPlaceholderText('Topic Name *');
    await user.clear(input);
    await user.type(input, 'Valid Name');
    
    expect(mockProps.setErrors).toHaveBeenCalledWith(expect.objectContaining({
      "topic_0_name": ""
    }));
  });

  it('handles comments change', async () => {
    const user = userEvent.setup();
    mockProps.topic.isOpen = true;
    render(<TopicItem {...mockProps} />);
    
    const textarea = screen.getByPlaceholderText('Comments (optional)');
    await user.clear(textarea);
    await user.type(textarea, 'New comments here');
    
    expect(mockProps.setTopics).toHaveBeenCalled();
    expect(mockProps.setTopics).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({ comments: 'New comments here' }),
      expect.anything()
    ]));
  });

  it('initiates topic removal with confirmation', async () => {
    const user = userEvent.setup();
    render(<TopicItem {...mockProps} />);
    
    await user.click(screen.getByText('Remove'));
    
    expect(mockProps.setConfirmMessage).toHaveBeenCalledWith("Are you sure you want to remove this topic?");
    expect(mockProps.setConfirmAction).toHaveBeenCalled();
    expect(mockProps.setConfirmModal).toHaveBeenCalledWith(true);
    
    // Get the actual removal function
    const removalFunction = mockProps.setConfirmAction.mock.calls[0][0]();
    
    // Test the removal function
    removalFunction();
    
    // Check if topic was removed
    expect(mockProps.setTopics).toHaveBeenCalledWith([
      {
        topicName: 'Second Topic',
        isOpen: true,
        comments: 'More comments',
        subtopics: []
      }
    ]);
    
    // Check if errors were updated properly
    expect(mockProps.setErrors).toHaveBeenCalled();
  });

  it('handles topic removal error reassignment', () => {
    mockProps.errors = {
      "topic_0_name": "Error for topic 0",
      "topic_1_name": "Error for topic 1"
    };
    
    render(<TopicItem {...mockProps} />);
    
    fireEvent.click(screen.getByText('Remove'));
    
    // Get and execute the removal function
    const removalFunction = mockProps.setConfirmAction.mock.calls[0][0]();
    removalFunction();
    
    // Check if errors were reassigned correctly
    expect(mockProps.setErrors).toHaveBeenCalledWith(expect.objectContaining({
      "topic_0_name": "Error for topic 1" // Error for topic 1 is now assigned to topic 0
    }));
    expect(mockProps.setErrors.mock.calls[0][0]).not.toHaveProperty("topic_1_name");
  });

  it('adds "at least one topic required" error when removing the last topic', () => {
    mockProps.topics = [mockProps.topic]; // Only one topic
    
    render(<TopicItem {...mockProps} />);
    
    fireEvent.click(screen.getByText('Remove'));
    
    // Get and execute the removal function
    const removalFunction = mockProps.setConfirmAction.mock.calls[0][0]();
    removalFunction();
    
    // Check if "at least one topic" error was added
    expect(mockProps.setErrors).toHaveBeenCalledWith(expect.objectContaining({
      topics: "At least one topic is required"
    }));
  });

  it('adds a subtopic when the add button is clicked', async () => {
    const user = userEvent.setup();
    mockProps.topic.isOpen = true;
    render(<TopicItem {...mockProps} />);
    
    await user.click(screen.getByText('+ Add Subtopic'));
    
    expect(mockProps.setTopics).toHaveBeenCalledTimes(1);
    
    // Check if a new subtopic was added
    const expectedSubtopic = {
      subtopicName: "",
      isActive: true,
      isOpen: true,
      subtopicContent: []
    };
    
    expect(mockProps.setTopics).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({
        subtopics: expect.arrayContaining([
          expect.anything(), 
          expect.anything(),
          expect.objectContaining(expectedSubtopic)
        ])
      }),
      expect.anything()
    ]));
  });

  it('adds a subtopics array if it does not exist', async () => {
    const user = userEvent.setup();
    mockProps.topic.isOpen = true;
    mockProps.topic.subtopics = undefined; // No subtopics initially
    
    render(<TopicItem {...mockProps} />);
    
    await user.click(screen.getByText('+ Add Subtopic'));
    
    expect(mockProps.setTopics).toHaveBeenCalledTimes(1);
    
    // Check if a new subtopics array was created with one subtopic
    const expectedSubtopic = {
      subtopicName: "",
      isActive: true,
      isOpen: true,
      subtopicContent: []
    };
    
    expect(mockProps.setTopics).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({
        subtopics: [expectedSubtopic]
      }),
      expect.anything()
    ]));
  });

  it('renders subtopics when topic is open', () => {
    mockProps.topic.isOpen = true;
    render(<TopicItem {...mockProps} />);
    
    expect(screen.getByTestId('subtopic-item-0-0')).toBeInTheDocument();
    expect(screen.getByTestId('subtopic-item-0-1')).toBeInTheDocument();
  });

  it('toggles accordion with Enter key', async () => {
    const user = userEvent.setup();
    render(<TopicItem {...mockProps} />);
    
    const accordionButton = screen.getByText('Test Topic').closest('button');
    accordionButton.focus();
    await user.keyboard('{Enter}');
    
    expect(mockProps.setTopics).toHaveBeenCalledTimes(1);
  });

  it('initiates removal with Enter key on remove button', async () => {
    const user = userEvent.setup();
    render(<TopicItem {...mockProps} />);
    
    const removeButton = screen.getByText('Remove');
    removeButton.focus();
    await user.keyboard('{Enter}');
    
    expect(mockProps.setConfirmMessage).toHaveBeenCalled();
    expect(mockProps.setConfirmAction).toHaveBeenCalled();
    expect(mockProps.setConfirmModal).toHaveBeenCalledWith(true);
  });

  it('displays validation error message when there is one', () => {
    mockProps.topic.isOpen = true;
    mockProps.errors = { "topic_0_name": "Topic name is required" };
    
    render(<TopicItem {...mockProps} />);
    
    expect(screen.getByText('Topic name is required')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Topic Name *')).toHaveClass('border-red-500');
  });

  it('shows the default name when topicName is empty', () => {
    mockProps.topic.topicName = ''; // Empty name
    
    render(<TopicItem {...mockProps} />);
    
    expect(screen.getByText('Topic 1')).toBeInTheDocument(); // index + 1
  });

  it('applies red border to topic container when there is a name error', () => {
    mockProps.errors = { "topic_0_name": "Topic name is required" };
    
    render(<TopicItem {...mockProps} />);
    
    const topicContainer = screen.getByText('Test Topic').closest('div.mb-4');
    expect(topicContainer).toHaveClass('border-red-500');
  });

  it('stops event propagation when clicking remove button', () => {
    render(<TopicItem {...mockProps} />);
    
    // Create a spy on stopPropagation
    const stopPropagationSpy = vi.fn();
    
    // Get the remove button and simulate a click with a mocked event
    const removeButton = screen.getByText('Remove');
    
    // Override the click handler temporarily
    const originalClick = removeButton.onclick;
    removeButton.onclick = (e) => {
      e.stopPropagation = stopPropagationSpy;
      originalClick(e);
    };
    
    fireEvent.click(removeButton);
    
    expect(stopPropagationSpy).toHaveBeenCalled();
    expect(mockProps.setConfirmMessage).toHaveBeenCalled();
  });
  
  it('stops event propagation when clicking accordion button', () => {
    render(<TopicItem {...mockProps} />);
    
    // Create a spy on stopPropagation
    const stopPropagationSpy = vi.fn();
    
    // Get the accordion button and simulate a click with a mocked event
    const accordionButton = screen.getByText('Test Topic').closest('button');
    
    // Override the click handler temporarily
    const originalClick = accordionButton.onclick;
    accordionButton.onclick = (e) => {
      e.stopPropagation = stopPropagationSpy;
      originalClick(e);
    };
    
    fireEvent.click(accordionButton);
    
    expect(stopPropagationSpy).toHaveBeenCalled();
    expect(mockProps.setTopics).toHaveBeenCalled();
  });
});