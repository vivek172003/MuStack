/* eslint-disable no-unused-vars */
/* eslint-disable react/react-in-jsx-scope */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SubtopicItem from './SubtopicItem';
import { ChevronDown, ChevronUp } from "../../../assets/AssetsImport";

// Mock the imports
vi.mock('../../../assets/AssetsImport', () => ({
  ChevronDown: () => <div data-testid="chevron-down">ChevronDown</div>,
  ChevronUp: () => <div data-testid="chevron-up">ChevronUp</div>
}));

// Mock ContentSection component
vi.mock('./ContentSection', () => ({
  default: ({ content, topicIndex, subtopicIndex, contentIndex, topics, setTopics, errors, setErrors }) => (
    <div data-testid={`content-section-${topicIndex}-${subtopicIndex}-${contentIndex}`}>
      ContentSection
    </div>
  )
}));

describe('SubtopicItem Component', () => {
  let mockProps;
  
  beforeEach(() => {
    mockProps = {
      subtopic: {
        subtopicName: 'Test Subtopic',
        isOpen: false,
        subtopicContent: [
          {
            heading: 'Test Heading',
            contentPoints: ['Test Point'],
            language: 'javascript',
            codeSnippets: ['console.log("test")']
          }
        ]
      },
      topicIndex: 0,
      subtopicIndex: 1,
      topics: [
        {
          topicName: 'Test Topic',
          subtopics: [
            { subtopicName: 'First Subtopic', isOpen: false },
            {
              subtopicName: 'Test Subtopic',
              isOpen: false,
              subtopicContent: [
                {
                  heading: 'Test Heading',
                  contentPoints: ['Test Point'],
                  language: 'javascript',
                  codeSnippets: ['console.log("test")']
                }
              ]
            },
          ]
        }
      ],
      setTopics: vi.fn(),
      errors: {},
      setErrors: vi.fn(),
      touched: {},
      setTouched: vi.fn()
    };
  });

  it('renders correctly with initial props', () => {
    render(<SubtopicItem {...mockProps} />);
    
    expect(screen.getByText('Test Subtopic')).toBeInTheDocument();
    expect(screen.getByText('Remove')).toBeInTheDocument();
    expect(screen.getByTestId('chevron-down')).toBeInTheDocument();
  });

  it('toggles the accordion when clicked', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SubtopicItem {...mockProps} />);
    
    // Initial state: accordion is closed
    expect(screen.getByTestId('chevron-down')).toBeInTheDocument();
    
    // Click to open
    await user.click(screen.getByText('Test Subtopic'));
    
    // Check if setTopics was called correctly
    expect(mockProps.setTopics).toHaveBeenCalledTimes(1);
    expect(mockProps.setTopics).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({
        subtopics: expect.arrayContaining([
          expect.anything(),
          expect.objectContaining({ isOpen: true })
        ])
      })
    ]));
    
    // Mock the state update
    mockProps.subtopic.isOpen = true;
    rerender(<SubtopicItem {...mockProps} />);
    
    // Accordion should be open
    expect(screen.getByTestId('chevron-up')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Subtopic Name *')).toBeInTheDocument();
  });
  
  it('handles subtopic name change', async () => {
    const user = userEvent.setup();
    mockProps.subtopic.isOpen = true;
    render(<SubtopicItem {...mockProps} />);
    
    const input = screen.getByPlaceholderText('Subtopic Name *');
    await user.clear(input);
    await user.type(input, 'Updated Subtopic Name');
    
    expect(mockProps.setTopics).toHaveBeenCalled();
    expect(mockProps.setTopics).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({
        subtopics: expect.arrayContaining([
          expect.anything(),
          expect.objectContaining({ subtopicName: 'Updated Subtopic Name' })
        ])
      })
    ]));
  });

  it('validates subtopic name when empty', async () => {
    const user = userEvent.setup();
    mockProps.subtopic.isOpen = true;
    render(<SubtopicItem {...mockProps} />);
    
    const input = screen.getByPlaceholderText('Subtopic Name *');
    await user.clear(input);
    
    expect(mockProps.setErrors).toHaveBeenCalledWith(expect.objectContaining({
      "subtopic_0_1_name": "Subtopic name is required"
    }));
  });

  it('clears validation error when subtopic name is provided', async () => {
    const user = userEvent.setup();
    mockProps.subtopic.isOpen = true;
    mockProps.errors = { "subtopic_0_1_name": "Subtopic name is required" };
    render(<SubtopicItem {...mockProps} />);
    
    const input = screen.getByPlaceholderText('Subtopic Name *');
    await user.type(input, 'Valid Name');
    
    expect(mockProps.setErrors).toHaveBeenCalledWith(expect.objectContaining({
      "subtopic_0_1_name": ""
    }));
  });

  it('removes the subtopic when remove button is clicked', async () => {
    const user = userEvent.setup();
    render(<SubtopicItem {...mockProps} />);
    
    await user.click(screen.getByText('Remove'));
    
    expect(mockProps.setTopics).toHaveBeenCalledTimes(1);
    // Check if the subtopic was removed
    const newTopics = [...mockProps.topics];
    newTopics[0].subtopics.splice(mockProps.subtopicIndex, 1);
    expect(mockProps.setTopics).toHaveBeenCalledWith(newTopics);
  });

  it('adds a content section when the add button is clicked', async () => {
    const user = userEvent.setup();
    mockProps.subtopic.isOpen = true;
    render(<SubtopicItem {...mockProps} />);
    
    await user.click(screen.getByText('+ Add Content Section'));
    
    expect(mockProps.setTopics).toHaveBeenCalledTimes(1);
    
    // Check if a new content section was added
    const newTopics = [...mockProps.topics];
    const newContentSection = {
      heading: "",
      contentPoints: [""],
      language: "",
      codeSnippets: [""],
    };
    newTopics[0].subtopics[1].subtopicContent.push(newContentSection);
    expect(mockProps.setTopics).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({
        subtopics: expect.arrayContaining([
          expect.anything(),
          expect.objectContaining({
            subtopicContent: expect.arrayContaining([
              expect.anything(),
              expect.objectContaining(newContentSection)
            ])
          })
        ])
      })
    ]));
  });

  it('adds a content section to a subtopic without any content', async () => {
    const user = userEvent.setup();
    mockProps.subtopic.isOpen = true;
    mockProps.subtopic.subtopicContent = undefined; // No content initially
    
    render(<SubtopicItem {...mockProps} />);
    
    await user.click(screen.getByText('+ Add Content Section'));
    
    expect(mockProps.setTopics).toHaveBeenCalledTimes(1);
    // Check if a new content array with one section was created
    const newTopics = [...mockProps.topics];
    newTopics[0].subtopics[1].subtopicContent = [{
      heading: "",
      contentPoints: [""],
      language: "",
      codeSnippets: [""],
    }];
    expect(mockProps.setTopics).toHaveBeenCalledWith(expect.objectContaining(newTopics));
  });

  it('renders content sections when subtopic is open', () => {
    mockProps.subtopic.isOpen = true;
    render(<SubtopicItem {...mockProps} />);
    
    expect(screen.getByTestId('content-section-0-1-0')).toBeInTheDocument();
  });

  it('toggles accordion with Enter key', async () => {
    const user = userEvent.setup();
    render(<SubtopicItem {...mockProps} />);
    
    const accordionButton = screen.getByText('Test Subtopic').closest('button');
    accordionButton.focus();
    await user.keyboard('{Enter}');
    
    expect(mockProps.setTopics).toHaveBeenCalledTimes(1);
  });

  it('removes subtopic with Enter key on remove button', async () => {
    const user = userEvent.setup();
    render(<SubtopicItem {...mockProps} />);
    
    const removeButton = screen.getByText('Remove');
    removeButton.focus();
    await user.keyboard('{Enter}');
    
    expect(mockProps.setTopics).toHaveBeenCalledTimes(1);
  });

  it('displays validation error message when there is one', () => {
    mockProps.subtopic.isOpen = true;
    mockProps.errors = { "subtopic_0_1_name": "Subtopic name is required" };
    
    render(<SubtopicItem {...mockProps} />);
    
    expect(screen.getByText('Subtopic name is required')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Subtopic Name *')).toHaveClass('border-red-500');
  });

  it('shows the default name when subtopicName is empty', () => {
    mockProps.subtopic.subtopicName = ''; // Empty name
    
    render(<SubtopicItem {...mockProps} />);
    
    expect(screen.getByText('Subtopic 2')).toBeInTheDocument(); // index + 1
  });

  it('stops event propagation when clicking remove button', async () => {
    const user = userEvent.setup();
    render(<SubtopicItem {...mockProps} />);
    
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
    expect(mockProps.setTopics).toHaveBeenCalled();
  });
  
  it('stops event propagation when clicking accordion button', async () => {
    render(<SubtopicItem {...mockProps} />);
    
    // Create a spy on stopPropagation
    const stopPropagationSpy = vi.fn();
    
    // Get the accordion button and simulate a click with a mocked event
    const accordionButton = screen.getByText('Test Subtopic').closest('button');
    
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