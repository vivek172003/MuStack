import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import ImportResultsPopup from './ImportResultsPopup';
import '@testing-library/jest-dom';

// Mock Lucide React icons
vi.mock('lucide-react', () => ({
  CheckCircle: () => <div data-testid="check-circle-icon">CheckCircle</div>,
  AlertCircle: () => <div data-testid="alert-circle-icon">AlertCircle</div>,
  X: () => <div data-testid="x-icon">X</div>,
  Info: () => <div data-testid="info-icon">Info</div>,
}));

describe('ImportResultsPopup', () => {
  // Mock function for closePopup
  const mockClosePopup = vi.fn();
  
  // Reset mocks before each test
  beforeEach(() => {
    mockClosePopup.mockReset();
  });

  it('renders successful import with courses, topics, and subtopics', () => {
    const mockResultPopup = {
      data: {
        statusCode: 200,
        responseBody: {
          message: 'Import successful',
          courses: [
            {
              id: '1',
              courseName: 'Mathematics',
              topics: [
                {
                  id: '101',
                  topicName: 'Algebra',
                  subtopics: [
                    { id: '1001', subtopicName: 'Linear Equations' },
                    { id: '1002', subtopicName: 'Quadratic Equations' },
                  ],
                },
                {
                  id: '102',
                  topicName: 'Geometry',
                  subtopics: [
                    { id: '1003', subtopicName: 'Triangles' },
                  ],
                },
              ],
            },
          ],
        },
      },
    };

    render(<ImportResultsPopup resultPopup={mockResultPopup} closePopup={mockClosePopup} />);

    // Check title
    expect(screen.getByText('Import Results')).toBeInTheDocument();
    
    // Check success message
    expect(screen.getByText('Import successful')).toBeInTheDocument();
    expect(screen.getByTestId('check-circle-icon')).toBeInTheDocument();
    
    // Check course name
    expect(screen.getByText('Mathematics')).toBeInTheDocument();
    
    // Check topics
    expect(screen.getByText('Topics:')).toBeInTheDocument();
    expect(screen.getByText('Algebra')).toBeInTheDocument();
    expect(screen.getByText('Geometry')).toBeInTheDocument();
    
    // Check subtopics - using getAllByText to handle multiple subtopics sections
    expect(screen.getAllByText('Subtopics:')[0]).toBeInTheDocument();
    expect(screen.getByText('Linear Equations')).toBeInTheDocument();
    expect(screen.getByText('Quadratic Equations')).toBeInTheDocument();
    expect(screen.getByText('Triangles')).toBeInTheDocument();
  });

  it('renders successful import with topics but no subtopics', () => {
    const mockResultPopup = {
      data: {
        statusCode: 200,
        responseBody: {
          message: 'Import successful',
          courses: [
            {
              id: '1',
              courseName: 'Physics',
              topics: [
                {
                  id: '101',
                  topicName: 'Mechanics',
                  subtopics: [],
                },
              ],
            },
          ],
        },
      },
    };

    render(<ImportResultsPopup resultPopup={mockResultPopup} closePopup={mockClosePopup} />);

    // Check course and topic render
    expect(screen.getByText('Physics')).toBeInTheDocument();
    expect(screen.getByText('Mechanics')).toBeInTheDocument();
    
    // Check no subtopics message
    expect(screen.getByText('No subtopics added')).toBeInTheDocument();
  });

  it('renders successful import with courses but no topics', () => {
    const mockResultPopup = {
      data: {
        statusCode: 200,
        responseBody: {
          message: 'Import successful',
          courses: [
            {
              id: '1',
              courseName: 'Chemistry',
              topics: [],
            },
          ],
        },
      },
    };

    render(<ImportResultsPopup resultPopup={mockResultPopup} closePopup={mockClosePopup} />);

    // Check course renders
    expect(screen.getByText('Chemistry')).toBeInTheDocument();
    
    // Check no topics message
    expect(screen.getByText('No topics added')).toBeInTheDocument();
  });

  it('renders failed imports section for successful status with failures', () => {
    const mockResultPopup = {
      data: {
        statusCode: 200,
        responseBody: {
          message: 'Import partially successful',
          courses: [
            {
              id: '1',
              courseName: 'Biology',
              topics: [],
            },
          ],
          failed: [
            {
              id: '2',
              courseTitle: 'Chemistry',
              reason: 'Duplicate course name',
              recommendedFix: 'Change the course name and try again',
            },
          ],
        },
      },
    };

    render(<ImportResultsPopup resultPopup={mockResultPopup} closePopup={mockClosePopup} />);

    // Check successful and failed sections
    expect(screen.getByText('Successfully Imported Courses')).toBeInTheDocument();
    expect(screen.getByText('Failed Imports')).toBeInTheDocument();
    
    // Check failed item content
    expect(screen.getByText('Chemistry:')).toBeInTheDocument();
    expect(screen.getByText('Duplicate course name')).toBeInTheDocument();
    expect(screen.getByText('Change the course name and try again')).toBeInTheDocument();
  });

  it('renders validation errors for failed status (security issues)', () => {
    const mockResultPopup = {
      data: {
        statusCode: 400,
        responseBody: {
          message: 'Validation failed',
          failed: [
            {
              reason: 'Potential security threat detected',
            },
            {
              courseTitle: 'Physics',
              reason: 'Contains potentially unsafe content',
            },
          ],
        },
      },
    };

    render(<ImportResultsPopup resultPopup={mockResultPopup} closePopup={mockClosePopup} />);

    // Check error title
    expect(screen.getByText('Validation Results')).toBeInTheDocument();
    expect(screen.getByText('Security Issues Detected')).toBeInTheDocument();
    
    // Check alert icon
    expect(screen.getByTestId('alert-circle-icon')).toBeInTheDocument();
    
    // Check error messages
    expect(screen.getByText('Potential security threat detected')).toBeInTheDocument();
    expect(screen.getByText('Physics:')).toBeInTheDocument();
    expect(screen.getByText('Contains potentially unsafe content')).toBeInTheDocument();
  });

  it('handles empty courses array', () => {
    const mockResultPopup = {
      data: {
        statusCode: 200,
        responseBody: {
          message: 'Import successful but no courses found',
          courses: [],
        },
      },
    };

    render(<ImportResultsPopup resultPopup={mockResultPopup} closePopup={mockClosePopup} />);

    // Success message should be shown but no "Successfully Imported Courses" section
    expect(screen.getByText('Import successful but no courses found')).toBeInTheDocument();
    expect(screen.queryByText('Successfully Imported Courses')).not.toBeInTheDocument();
  });

  it('handles undefined courses', () => {
    const mockResultPopup = {
      data: {
        statusCode: 200,
        responseBody: {
          message: 'Import processed',
        },
      },
    };

    render(<ImportResultsPopup resultPopup={mockResultPopup} closePopup={mockClosePopup} />);

    // Success message should be shown but no "Successfully Imported Courses" section
    expect(screen.getByText('Import processed')).toBeInTheDocument();
    expect(screen.queryByText('Successfully Imported Courses')).not.toBeInTheDocument();
  });

  it('handles undefined failed array', () => {
    const mockResultPopup = {
      data: {
        statusCode: 200,
        responseBody: {
          message: 'Import successful',
          courses: [
            {
              courseName: 'History',
              topics: [],
            },
          ],
        },
      },
    };

    render(<ImportResultsPopup resultPopup={mockResultPopup} closePopup={mockClosePopup} />);

    // Should show courses but no "Failed Imports" section
    expect(screen.getByText('History')).toBeInTheDocument();
    expect(screen.queryByText('Failed Imports')).not.toBeInTheDocument();
  });

  it('closes the popup when the close button is clicked', () => {
    const mockResultPopup = {
      data: {
        statusCode: 200,
        responseBody: {
          message: 'Import successful',
          courses: [],
        },
      },
    };

    render(<ImportResultsPopup resultPopup={mockResultPopup} closePopup={mockClosePopup} />);

    // Click the X button
    fireEvent.click(screen.getByTestId('x-icon'));
    expect(mockClosePopup).toHaveBeenCalledTimes(1);
    
    // Click the Close button at the bottom
    fireEvent.click(screen.getByText('Close'));
    expect(mockClosePopup).toHaveBeenCalledTimes(2);
  });

  it('handles courses and topics without IDs', () => {
    const mockResultPopup = {
      data: {
        statusCode: 200,
        responseBody: {
          message: 'Import successful',
          courses: [
            {
              courseName: 'Art',
              topics: [
                {
                  topicName: 'Drawing',
                  subtopics: [
                    { subtopicName: 'Pencil Sketching' },
                  ],
                },
              ],
            },
          ],
        },
      },
    };

    render(<ImportResultsPopup resultPopup={mockResultPopup} closePopup={mockClosePopup} />);

    // Should render without errors even when IDs are missing
    expect(screen.getByText('Art')).toBeInTheDocument();
    expect(screen.getByText('Drawing')).toBeInTheDocument();
    expect(screen.getByText('Pencil Sketching')).toBeInTheDocument();
  });

  it('handles failed items without courseTitle', () => {
    const mockResultPopup = {
      data: {
        statusCode: 400,
        responseBody: {
          message: 'Validation failed',
          failed: [
            {
              reason: 'File format not supported',
            },
          ],
        },
      },
    };

    render(<ImportResultsPopup resultPopup={mockResultPopup} closePopup={mockClosePopup} />);

    // Should render failed reason without course title
    expect(screen.getByText('File format not supported')).toBeInTheDocument();
    // Ensure we don't have any unexpected ":"
    expect(screen.queryByText(/:/)).not.toBeInTheDocument();
  });

  it('renders multiple courses correctly', () => {
    const mockResultPopup = {
      data: {
        statusCode: 200,
        responseBody: {
          message: 'Import successful',
          courses: [
            {
              id: '1',
              courseName: 'English',
              topics: [],
            },
            {
              id: '2',
              courseName: 'Science',
              topics: [],
            },
          ],
        },
      },
    };

    render(<ImportResultsPopup resultPopup={mockResultPopup} closePopup={mockClosePopup} />);

    // Check both courses render
    expect(screen.getByText('English')).toBeInTheDocument();
    expect(screen.getByText('Science')).toBeInTheDocument();
    expect(screen.getAllByText('No topics added')).toHaveLength(2);
  });
});