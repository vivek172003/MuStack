/* eslint-disable no-undef */
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ContentSection from './ContentSection';
// Mock the constants
vi.mock('./constants', () => ({
  programmingLanguages: ['JavaScript', 'Python', 'Java', 'C++', 'TypeScript']
}));

import { programmingLanguages } from './constants';

// Mock the CustomDropdown component
vi.mock('./CustomDropDown', () => ({
  default: ({ value, onChange, placeholder, error }) => {
    // Handle the case when placeholder might be an object with value/label properties
    const placeholderText = typeof placeholder === 'object' && placeholder !== null 
      ? placeholder.label || 'Select' 
      : placeholder || 'Select';
    
    return (
      <div data-testid="mock-dropdown">
        <select
          data-testid="dropdown-select"
          value={value || ''}
          onChange={onChange}
          className={error ? 'error' : ''}
        >
          <option value="">{placeholderText}</option>
          {programmingLanguages.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>
        {error && <span data-testid="dropdown-error">{error}</span>}
      </div>
    );
  }
}));

describe('ContentSection Component', () => {
  const mockSetTopics = vi.fn();
  const mockSetErrors = vi.fn();
  
  // Mock console.error to prevent React rendering errors from polluting the test output
  const originalConsoleError = console.error;
  beforeAll(() => {
    console.error = vi.fn();
  });
  
  afterAll(() => {
    console.error = originalConsoleError;
  });
  
  let defaultProps;
  
  beforeEach(() => {
    mockSetTopics.mockClear();
    mockSetErrors.mockClear();
    
    defaultProps = {
      content: {
        heading: 'Test Heading',
        contentPoints: ['Test point 1'],
        language: 'JavaScript',
        codeSnippets: ['console.log("Hello world")'],
      },
      topicIndex: 0,
      subtopicIndex: 0,
      contentIndex: 0,
      topics: [
        {
          subtopics: [
            {
              subtopicContent: [
                {
                  heading: 'Test Heading',
                  contentPoints: ['Test point 1'],
                  language: 'JavaScript',
                  codeSnippets: ['console.log("Hello world")'],
                },
              ],
            },
          ],
        },
      ],
      setTopics: mockSetTopics,
      errors: {},
      setErrors: mockSetErrors,
    };
  });

  it('renders correctly with provided props', () => {
    const { container } = render(<ContentSection {...defaultProps} />);
    
    // If render succeeds without throwing, we can consider it passing
    const headingInput = screen.getByPlaceholderText('Section Heading *');
    expect(headingInput).toBeInTheDocument();
    expect(headingInput).toHaveValue('Test Heading');
    
    const contentPointInput = screen.getByPlaceholderText('Content point *');
    expect(contentPointInput).toBeInTheDocument();
    expect(contentPointInput).toHaveValue('Test point 1');
    
    const codeSnippetInput = screen.getByPlaceholderText('Code snippet *');
    expect(codeSnippetInput).toBeInTheDocument();
    expect(codeSnippetInput).toHaveValue('console.log("Hello world")');
    
    expect(container.querySelector('div[data-testid="mock-dropdown"]')).toBeInTheDocument();
  });



  it('handles heading change correctly', () => {
    render(<ContentSection {...defaultProps} />);
    
    const input = screen.getByPlaceholderText('Section Heading *');
    fireEvent.change(input, { target: { value: 'New Heading' } });
    
    // Check if setTopics was called with updated heading
    expect(mockSetTopics).toHaveBeenCalled();
    const newTopics = mockSetTopics.mock.calls[0][0];
    expect(newTopics[0].subtopics[0].subtopicContent[0].heading).toBe('New Heading');
    
    // Check if setErrors was called
    expect(mockSetErrors).toHaveBeenCalled();
  });

  it('validates heading when empty', () => {
    render(<ContentSection {...defaultProps} />);
    
    const input = screen.getByPlaceholderText('Section Heading *');
    fireEvent.change(input, { target: { value: '' } });
    
    // Check if setErrors was called with the error
    expect(mockSetErrors).toHaveBeenCalled();
    const setErrorsCall = mockSetErrors.mock.calls[0][0];
    expect(setErrorsCall({})['content_0_0_0_heading']).toBe('Content section heading is required');
  });

  it('handles content point change correctly', () => {
    render(<ContentSection {...defaultProps} />);
    
    const textarea = screen.getByPlaceholderText('Content point *');
    fireEvent.change(textarea, { target: { value: 'Updated point' } });
    
    // Check if setTopics was called with updated point
    expect(mockSetTopics).toHaveBeenCalled();
    // We need to check the result of the function passed to setTopics
    const mockTopics = JSON.parse(JSON.stringify(defaultProps.topics));
    mockTopics[0].subtopics[0].subtopicContent[0].contentPoints[0] = 'Updated point';
    expect(JSON.stringify(mockSetTopics.mock.calls[0][0])).toBe(JSON.stringify(mockTopics));
    
    // Check if setErrors was called
    expect(mockSetErrors).toHaveBeenCalled();
  });

  it('validates content point when empty', () => {
    render(<ContentSection {...defaultProps} />);
    
    const textarea = screen.getByPlaceholderText('Content point *');
    fireEvent.change(textarea, { target: { value: '' } });
    
    // Check if setErrors was called with the error
    expect(mockSetErrors).toHaveBeenCalled();
    const setErrorsCall = mockSetErrors.mock.calls[0][0];
    expect(setErrorsCall({})['content_0_0_0_point_0']).toBe('Content point cannot be empty');
  });

  it('adds a new content point when button is clicked', () => {
    render(<ContentSection {...defaultProps} />);
    
    const addButton = screen.getByText('+ Add Point');
    fireEvent.click(addButton);
    
    expect(mockSetTopics).toHaveBeenCalled();
    const newTopics = mockSetTopics.mock.calls[0][0];
    expect(newTopics[0].subtopics[0].subtopicContent[0].contentPoints.length).toBe(2);
    expect(newTopics[0].subtopics[0].subtopicContent[0].contentPoints[1]).toBe('');
  });


  it('does not remove a content point when only one exists', () => {
    // First add a point and then try to remove it
    const { rerender } = render(<ContentSection {...defaultProps} />);
    
    // Simulate the updated topics with two points
    const updatedProps = {
      ...defaultProps,
      content: {
        ...defaultProps.content,
        contentPoints: ['Point 1', 'Point 2'],
      },
      topics: [
        {
          subtopics: [
            {
              subtopicContent: [
                {
                  heading: 'Test Heading',
                  contentPoints: ['Point 1', 'Point 2'],
                  language: 'JavaScript',
                  codeSnippets: ['console.log("Hello world")'],
                },
              ],
            },
          ],
        },
      ],
    };
    
    rerender(<ContentSection {...updatedProps} />);
    
    // Verify we have two points now
    expect(screen.getAllByPlaceholderText('Content point *').length).toBe(2);
    
    // Click remove button for the first point
    const removeButtons = screen.getAllByText('X');
    fireEvent.click(removeButtons[0]);
    
    // Check if setTopics was called to remove a point
    expect(mockSetTopics).toHaveBeenCalled();
    const newTopics = mockSetTopics.mock.calls[0][0];
    expect(newTopics[0].subtopics[0].subtopicContent[0].contentPoints.length).toBe(1);
    
    // Reset mock for next test
    mockSetTopics.mockClear();
    
    // Now simulate having just one point left
    const finalProps = {
      ...defaultProps,
      content: {
        ...defaultProps.content,
        contentPoints: ['Last Point'],
      },
      topics: [
        {
          subtopics: [
            {
              subtopicContent: [
                {
                  heading: 'Test Heading',
                  contentPoints: ['Last Point'],
                  language: 'JavaScript',
                  codeSnippets: ['console.log("Hello world")'],
                },
              ],
            },
          ],
        },
      ],
    };
    
    rerender(<ContentSection {...finalProps} />);
    
    // Verify we only have one point and no remove button
    expect(screen.getAllByPlaceholderText('Content point *').length).toBe(1);
    expect(screen.queryByText('X')).not.toBeInTheDocument();
  });

  it('handles language change correctly', () => {
    render(<ContentSection {...defaultProps} />);
    
    const select = screen.getByTestId('dropdown-select');
    fireEvent.change(select, { target: { value: 'Python' } });
    
    // Check if setTopics was called with updated language
    expect(mockSetTopics).toHaveBeenCalled();
    const newTopics = mockSetTopics.mock.calls[0][0];
    expect(newTopics[0].subtopics[0].subtopicContent[0].language).toBe('Python');
    
    // Check if setErrors was called
    expect(mockSetErrors).toHaveBeenCalled();
  });

  it('validates language when empty', () => {
    render(<ContentSection {...defaultProps} />);
    
    const select = screen.getByTestId('dropdown-select');
    fireEvent.change(select, { target: { value: '' } });
    
    // Check if setErrors was called with the error
    expect(mockSetErrors).toHaveBeenCalled();
    const setErrorsCall = mockSetErrors.mock.calls[0][0];
    expect(setErrorsCall({})['content_0_0_0_language']).toBe('Programming language is required');
  });

  it('handles code snippet change correctly', () => {
    render(<ContentSection {...defaultProps} />);
    
    const textarea = screen.getByPlaceholderText('Code snippet *');
    fireEvent.change(textarea, { target: { value: 'const x = 10;' } });
    
    // Check if setTopics was called with updated snippet
    expect(mockSetTopics).toHaveBeenCalled();
    
    // We need to verify the function passed to setTopics would set the correct value
    const mockTopics = JSON.parse(JSON.stringify(defaultProps.topics));
    mockTopics[0].subtopics[0].subtopicContent[0].codeSnippets[0] = 'const x = 10;';
    expect(JSON.stringify(mockSetTopics.mock.calls[0][0])).toBe(JSON.stringify(mockTopics));
    
    // Check if setErrors was called
    expect(mockSetErrors).toHaveBeenCalled();
  });

  it('validates code snippet when empty', () => {
    render(<ContentSection {...defaultProps} />);
    
    const textarea = screen.getByPlaceholderText('Code snippet *');
    fireEvent.change(textarea, { target: { value: '' } });
    
    // Check if setErrors was called with the error
    expect(mockSetErrors).toHaveBeenCalled();
    const setErrorsCall = mockSetErrors.mock.calls[0][0];
    expect(setErrorsCall({})['content_0_0_0_snippet_0']).toBe('Code snippet cannot be empty');
  });

  it('adds a new code snippet when button is clicked', () => {
    render(<ContentSection {...defaultProps} />);
    
    const addButton = screen.getByText('+ Add Code Snippet');
    fireEvent.click(addButton);
    
    expect(mockSetTopics).toHaveBeenCalled();
    const newTopics = mockSetTopics.mock.calls[0][0];
    expect(newTopics[0].subtopics[0].subtopicContent[0].codeSnippets.length).toBe(2);
    expect(newTopics[0].subtopics[0].subtopicContent[0].codeSnippets[1]).toBe('');
  });

  it('removes a code snippet when remove button is clicked', () => {
    const propsWithMultipleSnippets = {
      ...defaultProps,
      content: {
        ...defaultProps.content,
        codeSnippets: ['console.log("Hello")', 'const x = 5;'],
      },
      topics: [
        {
          subtopics: [
            {
              subtopicContent: [
                {
                  heading: 'Test Heading',
                  contentPoints: ['Test point 1'],
                  language: 'JavaScript',
                  codeSnippets: ['console.log("Hello")', 'const x = 5;'],
                },
              ],
            },
          ],
        },
      ],
    };
    
    render(<ContentSection {...propsWithMultipleSnippets} />);
    
    // There should be 2 textareas and 2 remove buttons (1 for points, 1 for snippets)
    expect(screen.getAllByPlaceholderText('Code snippet *').length).toBe(2);
    
    // Find the remove button for code snippets (should be next to the code snippet textarea)
    const removeButtons = screen.getAllByText('X');
    const codeSnippetRemoveButton = removeButtons[removeButtons.length - 1];
    fireEvent.click(codeSnippetRemoveButton);
    
    expect(mockSetTopics).toHaveBeenCalled();
    const newTopics = mockSetTopics.mock.calls[0][0];
    expect(newTopics[0].subtopics[0].subtopicContent[0].codeSnippets.length).toBe(1);
  });

  it('does not remove a code snippet when only one exists', () => {
    // First add a snippet and then try to remove it when only one exists
    const { rerender } = render(<ContentSection {...defaultProps} />);
    
    // Simulate the updated topics with two snippets
    const updatedProps = {
      ...defaultProps,
      content: {
        ...defaultProps.content,
        codeSnippets: ['console.log("Hello")', 'const x = 5;'],
      },
      topics: [
        {
          subtopics: [
            {
              subtopicContent: [
                {
                  heading: 'Test Heading',
                  contentPoints: ['Test point 1'],
                  language: 'JavaScript',
                  codeSnippets: ['console.log("Hello")', 'const x = 5;'],
                },
              ],
            },
          ],
        },
      ],
    };
    
    rerender(<ContentSection {...updatedProps} />);
    
    // Verify we have two snippets now
    expect(screen.getAllByPlaceholderText('Code snippet *').length).toBe(2);
    
    // Get all remove buttons and click the one for code snippets
    const removeButtons = screen.getAllByText('X');
    fireEvent.click(removeButtons[removeButtons.length - 1]);
    
    // Check if setTopics was called to remove a snippet
    expect(mockSetTopics).toHaveBeenCalled();
    const newTopics = mockSetTopics.mock.calls[0][0];
    expect(newTopics[0].subtopics[0].subtopicContent[0].codeSnippets.length).toBe(1);
    
    // Reset mock for next test
    mockSetTopics.mockClear();
    
    // Now simulate having just one snippet left
    const finalProps = {
      ...defaultProps,
      content: {
        ...defaultProps.content,
        codeSnippets: ['Last Snippet'],
      },
      topics: [
        {
          subtopics: [
            {
              subtopicContent: [
                {
                  heading: 'Test Heading',
                  contentPoints: ['Test point 1'],
                  language: 'JavaScript',
                  codeSnippets: ['Last Snippet'],
                },
              ],
            },
          ],
        },
      ],
    };
    
    rerender(<ContentSection {...finalProps} />);
    
    // Verify we have the correct number of remove buttons
    // There should be no remove button for the code snippet since there's only one
    const finalRemoveButtons = screen.queryAllByText('X');
    expect(finalRemoveButtons.length).toBe(0); // None for code snippets or content points
  });

  it('renders with multiple content points and snippets', () => {
    const propsWithMultiple = {
      ...defaultProps,
      content: {
        heading: 'Test Heading',
        contentPoints: ['Point 1', 'Point 2', 'Point 3'],
        language: 'JavaScript',
        codeSnippets: ['console.log("A")', 'console.log("B")', 'console.log("C")'],
      },
      topics: [
        {
          subtopics: [
            {
              subtopicContent: [
                {
                  heading: 'Test Heading',
                  contentPoints: ['Point 1', 'Point 2', 'Point 3'],
                  language: 'JavaScript',
                  codeSnippets: ['console.log("A")', 'console.log("B")', 'console.log("C")'],
                },
              ],
            },
          ],
        },
      ],
    };
    
    render(<ContentSection {...propsWithMultiple} />);
    
    // Check we have the right number of elements
    expect(screen.getAllByPlaceholderText('Content point *').length).toBe(3);
    expect(screen.getAllByPlaceholderText('Code snippet *').length).toBe(3);
    
    // Check for remove buttons (should be 2 for each, as we have 3 of each type)
    expect(screen.getAllByText('X').length).toBe(6);
  });

  it('renders with snippets error handling', () => {
    const propsWithSnippetsErrors = {
      ...defaultProps,
      errors: {
        'content_0_0_0_snippets': 'At least one code snippet is required',
      },
    };
    
    render(<ContentSection {...propsWithSnippetsErrors} />);
    
    expect(screen.getByText('At least one code snippet is required')).toBeInTheDocument();
  });

  it('renders with points error handling', () => {
    const propsWithPointsErrors = {
      ...defaultProps,
      errors: {
        'content_0_0_0_points': 'At least one content point is required',
      },
    };
    
    render(<ContentSection {...propsWithPointsErrors} />);
    
    expect(screen.getByText('At least one content point is required')).toBeInTheDocument();
  });
});