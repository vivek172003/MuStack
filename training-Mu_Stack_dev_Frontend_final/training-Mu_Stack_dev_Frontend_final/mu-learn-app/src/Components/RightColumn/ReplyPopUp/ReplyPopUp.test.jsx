import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReplyPopup from './ReplyPopUp';
import '@testing-library/jest-dom';

// Mock the bad-words Filter class
vi.mock('bad-words', () => {
  return {
    Filter: vi.fn().mockImplementation(() => {
      return {
        isProfane: (text) => text.includes('badword'),
      };
    }),
  };
});

// Mock the assets imports
vi.mock('../../../assets/AssetsImport', () => ({
  FaTimes: () => <div data-testid="mock-fa-times">X</div>,
  FaPaperPlane: () => <div data-testid="mock-fa-paper-plane">📨</div>,
  FaExclamationCircle: () => <div data-testid="mock-fa-exclamation-circle">⚠️</div>,
}));

describe('ReplyPopup Component', () => {
  const mockQuery = {
    id: '123',
    title: 'Test Discussion Title',
  };
  const mockOnClose = vi.fn();
  const mockOnSubmit = vi.fn().mockResolvedValue(true);
  
  // Helper to render the component
  const renderComponent = (props = {}) => {
    return render(
      <ReplyPopup 
        query={mockQuery} 
        onClose={mockOnClose} 
        onSubmit={mockOnSubmit}
        {...props}
      />
    );
  };
  
  beforeEach(() => {
    vi.clearAllMocks();
  });
  
  it('should render correctly with the provided query', () => {
    renderComponent();
    
    expect(screen.getByText('Reply to Discussion')).toBeInTheDocument();
    expect(screen.getByText('Test Discussion Title')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Write your reply here...')).toBeInTheDocument();
    expect(screen.getByText('Cancel')).toBeInTheDocument();
    expect(screen.getByText('Submit Reply')).toBeInTheDocument();
  });
  
  it('should focus the textarea on mount', () => {
    const { container } = renderComponent();
    const textarea = container.querySelector('#replyTextarea');
    
    expect(document.activeElement).toBe(textarea);
  });
  
  it('should show "Untitled Question" when query title is not provided', () => {
    const queryWithoutTitle = { id: '123' };
    renderComponent({ query: queryWithoutTitle });
    
    expect(screen.getByText('Untitled Question')).toBeInTheDocument();
  });
  
  it('should show validation error when submitting with only special characters', async () => {
    render(
      <ReplyPopup
        query={{ id: '123', title: 'Test Discussion Title' }}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
      />
    );
      
    const textarea = screen.getByPlaceholderText('Write your reply here...');
    
    // Use fireEvent.change instead of userEvent.type for special characters
    // Ensure it's long enough to pass minimum length check (25 chars)
    fireEvent.change(textarea, { 
      target: { value: '!@#$%^&*()!@#$%^&*()!@#$%^&*()' } 
    });
    
    // Check the value was set properly
    expect(textarea.value.length).toBeGreaterThanOrEqual(25);
    
    const submitButton = screen.getByRole('button', { name: /Submit Reply/i });
    fireEvent.click(submitButton);
    
    // Wait for validation message to appear
    await waitFor(() => {
      // Look for partial text match or check for the error icon presence
      expect(screen.getByText(/cannot contain only special characters/i)).toBeInTheDocument();
    });
    
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });
  

  
  it('should show validation error when submitting with profane words', async () => {
    renderComponent();
    
    const textarea = screen.getByPlaceholderText('Write your reply here...');
    await userEvent.type(textarea, 'This reply contains badword which should not be allowed.');
    
    const submitButton = screen.getByText('Submit Reply');
    await userEvent.click(submitButton);
    
    expect(screen.getByText('Please remove inappropriate language.')).toBeInTheDocument();
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });
  
  it('should show validation error when text starts with a period', async () => {
    renderComponent();
    
    const textarea = screen.getByPlaceholderText('Write your reply here...');
    await userEvent.type(textarea, '.This reply starts with a period which is not allowed. It is longer than required length.');
    
    const submitButton = screen.getByText('Submit Reply');
    await userEvent.click(submitButton);
    
    expect(screen.getByText('Text cannot start with a period')).toBeInTheDocument();
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });
  
  it('should submit successfully when validation passes', async () => {
    renderComponent();
    
    const textarea = screen.getByPlaceholderText('Write your reply here...');
    const validText = 'This is a valid reply with sufficient length to meet the minimum requirements.';
    await userEvent.type(textarea, validText);
    
    const submitButton = screen.getByText('Submit Reply');
    await userEvent.click(submitButton);
    
    expect(mockOnSubmit).toHaveBeenCalledWith('123', validText);
    await waitFor(() => expect(mockOnClose).toHaveBeenCalled());
  });
  
  it('should close when clicking outside the popup', async () => {
    render(
      <ReplyPopup
        query={{ id: '123', title: 'Test Discussion Title' }}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
      />
    );
    
    // Get the backdrop element directly
    const backdropElement = document.querySelector('.fixed.inset-0.flex.items-center.justify-center');
    
    // Trigger a mousedown event directly on the backdrop (not on the dialog element)
    fireEvent.mouseDown(backdropElement);
    
    // Verify onClose was called
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });
  
  it('should close when pressing escape key', () => {
    renderComponent();
    
    fireEvent.keyDown(document, { key: 'Escape' });
    
    expect(mockOnClose).toHaveBeenCalled();
  });
  
  it('should show character count appropriately', async () => {
    renderComponent();
    
    const textarea = screen.getByPlaceholderText('Write your reply here...');
    await userEvent.type(textarea, 'Hello world');
    
    expect(screen.getByText('11/1000')).toBeInTheDocument();
  });
  
  it('should change text color when approaching max length', async () => {
    renderComponent();
    
    // Create a long string that's over 90% of the max length
    const textarea = screen.getByPlaceholderText('Write your reply here...');
    const longText = 'a'.repeat(901); // 90% of 1000 is 900, so 901 should trigger the color change
    
    // We need to mock the onChange since we can't actually type such a long string efficiently
    fireEvent.change(textarea, { target: { value: longText } });
    
    const charCount = screen.getByText('901/1000');
    expect(charCount).toHaveClass('text-red-400');
  });
  
  it('should disable submit button when text is empty', () => {
    renderComponent();
    
    const submitButton = screen.getByText('Submit Reply');
    expect(submitButton).toBeDisabled();
    expect(submitButton).toHaveClass('opacity-70');
  });
  
  it('should disable buttons and show loading state when submitting', async () => {
    // Mock the onSubmit to not resolve immediately to keep the loading state
    const delayedSubmit = vi.fn().mockImplementation(() => new Promise(resolve => {
      setTimeout(() => resolve(true), 100);
    }));
    
    renderComponent({ onSubmit: delayedSubmit });
    
    const textarea = screen.getByPlaceholderText('Write your reply here...');
    await userEvent.type(textarea, 'This is a valid reply with sufficient length to meet the minimum requirements.');
    
    const submitButton = screen.getByText('Submit Reply');
    await userEvent.click(submitButton);
    
    // Check for loading state
    expect(screen.getByText('Submitting...')).toBeInTheDocument();
    expect(screen.getByText('Cancel')).toBeDisabled();
  });
  
  it('should show error message when submission fails', async () => {
    const errorMessage = 'API error occurred';
    const failingSubmit = vi.fn().mockRejectedValue(new Error(errorMessage));
    
    renderComponent({ onSubmit: failingSubmit });
    
    const textarea = screen.getByPlaceholderText('Write your reply here...');
    await userEvent.type(textarea, 'This is a valid reply with sufficient length to meet the minimum requirements.');
    
    const submitButton = screen.getByText('Submit Reply');
    await userEvent.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });
  });
  
  it('should show generic error when submission fails without specific message', async () => {
    const failingSubmit = vi.fn().mockRejectedValue(new Error());
    
    renderComponent({ onSubmit: failingSubmit });
    
    const textarea = screen.getByPlaceholderText('Write your reply here...');
    await userEvent.type(textarea, 'This is a valid reply with sufficient length to meet the minimum requirements.');
    
    const submitButton = screen.getByText('Submit Reply');
    await userEvent.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText('Failed to submit reply. Please try again.')).toBeInTheDocument();
    });
  });
  
  it('should properly format text by removing leading whitespace', async () => {
    renderComponent();
    
    const textarea = screen.getByPlaceholderText('Write your reply here...');
    
    // Add text with leading spaces
    fireEvent.change(textarea, { target: { value: '   leading spaces should be removed' } });
    
    // Check that the leading spaces were removed
    expect(textarea.value).toBe('leading spaces should be removed');
  });
  
  it('should properly format text by replacing multiple spaces', async () => {
    renderComponent();
    
    const textarea = screen.getByPlaceholderText('Write your reply here...');
    
    // Add text with multiple spaces
    fireEvent.change(textarea, { target: { value: 'multiple    spaces    should become    single' } });
    
    // Check that multiple spaces were replaced with single spaces
    expect(textarea.value).toBe('multiple spaces should become single');
  });
  
  it('should handle the Cancel button correctly', async () => {
    renderComponent();
    
    const cancelButton = screen.getByText('Cancel');
    await userEvent.click(cancelButton);
    
    expect(mockOnClose).toHaveBeenCalled();
  });
  
  it('should clear validation errors when text changes', async () => {
    renderComponent();
    
    const textarea = screen.getByPlaceholderText('Write your reply here...');
    await userEvent.type(textarea, 'Short');
    
    const submitButton = screen.getByText('Submit Reply');
    await userEvent.click(submitButton);
    
    // Error should be displayed
    expect(screen.getByText(/Reply must be at least 25 characters long/)).toBeInTheDocument();
    
    // Type more text
    await userEvent.type(textarea, ' adding more text to clear the error');
    
    // Error should be gone
    expect(screen.queryByText(/Reply must be at least 25 characters long/)).not.toBeInTheDocument();
  });
  
  // Need to add a test-id to the backdrop div for this test
  it('should have proper accessibility attributes', () => {
    renderComponent();
    
    // Check for label association with textarea
    const textarea = screen.getByLabelText('Your Reply:');
    expect(textarea).toBeInTheDocument();
    expect(textarea).toHaveAttribute('id', 'replyTextarea');
  });
});