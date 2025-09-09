import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import ErrorDisplay from './ErrorDisplay';

describe('ErrorDisplay', () => {
  // Mock props that will be reused across tests
  const mockError = 'Something went wrong!';
  const mockOnDismiss = vi.fn();

  it('renders the component correctly', () => {
    render(<ErrorDisplay error={mockError} onDismiss={mockOnDismiss} />);
    
    // Check if error title is displayed
    expect(screen.getByText('Error')).toBeInTheDocument();
    
    // Check if error message is displayed
    expect(screen.getByText(mockError)).toBeInTheDocument();
    
    // Check if dismiss button is displayed
    expect(screen.getByText('Dismiss')).toBeInTheDocument();
  });

  it('calls onDismiss when dismiss button is clicked', () => {
    render(<ErrorDisplay error={mockError} onDismiss={mockOnDismiss} />);
    
    // Find and click the dismiss button
    const dismissButton = screen.getByText('Dismiss');
    fireEvent.click(dismissButton);
    
    // Verify that onDismiss was called
    expect(mockOnDismiss).toHaveBeenCalledTimes(1);
  });

  it('renders with a long error message', () => {
    const longError = 'This is a very long error message that should still be properly displayed in the component. ' +
      'It contains multiple sentences and should wrap properly within the container without causing any layout issues. ' +
      'Testing with long text ensures that the component handles different error lengths appropriately.';
    
    render(<ErrorDisplay error={longError} onDismiss={mockOnDismiss} />);
    
    // Check if the long error message is displayed
    expect(screen.getByText(longError)).toBeInTheDocument();
  });

  it('has the correct styling', () => {
    const { container } = render(<ErrorDisplay error={mockError} onDismiss={mockOnDismiss} />);
    
    // Check that the main container has correct classes
    const mainDiv = container.firstChild;
    expect(mainDiv).toHaveClass('flex');
    expect(mainDiv).toHaveClass('bg-gray-900');
    expect(mainDiv).toHaveClass('rounded-2xl');
    expect(mainDiv).toHaveClass('text-white');
    
    // Check that the error box has the red background
    const errorBox = mainDiv.firstChild;
    expect(errorBox).toHaveClass('bg-red-500');
    expect(errorBox).toHaveClass('rounded-md');
    
    // Check that the dismiss button has correct styling
    const dismissButton = screen.getByText('Dismiss');
    expect(dismissButton).toHaveClass('bg-white');
    expect(dismissButton).toHaveClass('text-red-500');
    expect(dismissButton).toHaveClass('rounded');
    expect(dismissButton).toHaveClass('cursor-pointer');
  });

  it('renders with HTML entities in error message', () => {
    const errorWithHtml = 'Error: Expected ">" but found "&gt;"';
    
    render(<ErrorDisplay error={errorWithHtml} onDismiss={mockOnDismiss} />);
    
    // Check if the error message with HTML entities is displayed correctly
    expect(screen.getByText(errorWithHtml)).toBeInTheDocument();
  });

  it('renders with special characters in error message', () => {
    const errorWithSpecialChars = 'Error: Invalid characters: !@#$%^&*()_+{}[]|\\:;"\'<>,.?/';
    
    render(<ErrorDisplay error={errorWithSpecialChars} onDismiss={mockOnDismiss} />);
    
    // Check if the error message with special characters is displayed correctly
    expect(screen.getByText(errorWithSpecialChars)).toBeInTheDocument();
  });

  it('renders with multiline error message', () => {
    const multilineError = 'Line 1\nLine 2\nLine 3';
    
    render(<ErrorDisplay error={multilineError} onDismiss={mockOnDismiss} />);
    
    // Check if the multiline error message is displayed
    // This uses a regex to match text across line breaks
    expect(screen.getByText(/Line 1.*Line 2.*Line 3/s)).toBeInTheDocument();
  });

  it('preserves whitespace in error message', () => {
    const errorWithWhitespace = '  Error with  multiple   spaces   ';
  
    const { container } = render(<ErrorDisplay error={errorWithWhitespace} onDismiss={mockOnDismiss} />);
  
    const paragraph = container.querySelector('p');
    expect(paragraph).toBeInTheDocument();
    expect(paragraph.textContent).toBe(errorWithWhitespace);
  });
  

  it('handles empty error message', () => {
    render(<ErrorDisplay error="" onDismiss={mockOnDismiss} />);
    
    // There should still be an Error heading
    expect(screen.getByText('Error')).toBeInTheDocument();
    
    // The paragraph should be empty or have no content
    const paragraphs = screen.getAllByText('');
    expect(paragraphs.length).toBeGreaterThan(0);
  });

  it('renders with custom test id', () => {
    const { container } = render(
      <div data-testid="custom-error-container">
        <ErrorDisplay error={mockError} onDismiss={mockOnDismiss} />
      </div>
    );
    
    // Check if the component renders within a custom container
    const customContainer = screen.getByTestId('custom-error-container');
    expect(customContainer).toContainElement(container.firstChild);
  });

  it('is accessible with keyboard navigation', () => {
    render(<ErrorDisplay error={mockError} onDismiss={mockOnDismiss} />);
    
    // Find dismiss button and check it's focusable
    const dismissButton = screen.getByText('Dismiss');
    dismissButton.focus();
    expect(document.activeElement).toBe(dismissButton);
    
    // Test enter key press triggers onDismiss
    fireEvent.keyDown(dismissButton, { key: 'Enter', code: 'Enter' });
    expect(mockOnDismiss).toHaveBeenCalledTimes(1);
  });
});