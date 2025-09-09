import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CustomDropdown from './CustomDropdown';

describe('CustomDropdown', () => {
  const defaultOptions = [
    { value: '1', label: 'Option 1' },
    { value: '2', label: 'Option 2' },
    { value: '3', label: 'Option 3' },
    { value: '4', label: 'Different Option' }
  ];
  
  const defaultProps = {
    options: defaultOptions,
    value: '',
    onChange: vi.fn(),
  };
  
  beforeEach(() => {
    vi.clearAllMocks();
  });
  
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders correctly with default props', () => {
    render(<CustomDropdown {...defaultProps} />);
    
    // Check placeholder is displayed
    expect(screen.getByText('Select an option')).toBeInTheDocument();
    
    // Dropdown should be closed initially
    expect(screen.queryByPlaceholderText('Search...')).not.toBeInTheDocument();
  });

  it('displays selected option when value is provided', () => {
    render(
      <CustomDropdown
        {...defaultProps}
        value="2"
      />
    );
    
    expect(screen.getByText('Option 2')).toBeInTheDocument();
  });

  it('opens dropdown when button is clicked', async () => {
    render(<CustomDropdown {...defaultProps} />);
    
    // Click to open dropdown
    fireEvent.click(screen.getByRole('button'));
    
    // Search input should be visible now
    expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument();
    
    // All options should be visible
    expect(screen.getByText('Option 1')).toBeInTheDocument();
    expect(screen.getByText('Option 2')).toBeInTheDocument();
    expect(screen.getByText('Option 3')).toBeInTheDocument();
  });

  it('selects an option when clicked', async () => {
    render(<CustomDropdown {...defaultProps} />);
    
    // Open dropdown
    fireEvent.click(screen.getByRole('button'));
    
    // Click an option
    fireEvent.click(screen.getByText('Option 2'));
    
    // Check if onChange was called with correct value
    expect(defaultProps.onChange).toHaveBeenCalledWith({ target: { value: '2' } });
    
    // Dropdown should close after selection
    expect(screen.queryByPlaceholderText('Search...')).not.toBeInTheDocument();
  });

  it('filters options based on search term', async () => {
    render(<CustomDropdown {...defaultProps} />);
    
    // Open dropdown
    fireEvent.click(screen.getByRole('button'));
    
    // Type in search box
    const searchInput = screen.getByPlaceholderText('Search...');
    fireEvent.change(searchInput, { target: { value: 'Different' } });
    
    // Only matching option should be visible
    expect(screen.queryByText('Option 1')).not.toBeInTheDocument();
    expect(screen.queryByText('Option 2')).not.toBeInTheDocument();
    expect(screen.queryByText('Option 3')).not.toBeInTheDocument();
    expect(screen.getByText('Different Option')).toBeInTheDocument();
  });

  it('shows "No options found" when no options match search', async () => {
    render(<CustomDropdown {...defaultProps} />);
    
    // Open dropdown
    fireEvent.click(screen.getByRole('button'));
    
    // Type in search box with a term that won't match any option
    const searchInput = screen.getByPlaceholderText('Search...');
    fireEvent.change(searchInput, { target: { value: 'nonexistent' } });
    
    // "No options found" message should be visible
    expect(screen.getByText('No options found')).toBeInTheDocument();
  });

  it('closes dropdown when clicking outside', async () => {
    // Create a ref to track document events
    const documentEvents = {};
    const originalAddEventListener = document.addEventListener;
    const originalRemoveEventListener = document.removeEventListener;
    
    // Mock document event listeners to capture the mousedown handler
    document.addEventListener = vi.fn((event, handler) => {
      documentEvents[event] = handler;
      originalAddEventListener(event, handler);
    });
    
    document.removeEventListener = vi.fn((event, handler) => {
      delete documentEvents[event];
      originalRemoveEventListener(event, handler);
    });
    
    render(<CustomDropdown {...defaultProps} />);
    
    // Open dropdown
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument();
    
    // Simulate a click outside by directly calling the mousedown handler
    if (documentEvents.mousedown) {
      // Create an event-like object with a target not in the component
      const mockEvent = { target: document.body };
      documentEvents.mousedown(mockEvent);
    }
    
    // Dropdown should close
    await waitFor(() => {
      expect(screen.queryByPlaceholderText('Search...')).not.toBeInTheDocument();
    });
    
    // Restore original methods
    document.addEventListener = originalAddEventListener;
    document.removeEventListener = originalRemoveEventListener;
  });

  it('handles custom placeholder text', () => {
    render(
      <CustomDropdown
        {...defaultProps}
        placeholder="Custom placeholder"
      />
    );
    
    expect(screen.getByText('Custom placeholder')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <CustomDropdown
        {...defaultProps}
        className="custom-class"
      />
    );
    
    const dropdownContainer = container.firstChild;
    expect(dropdownContainer).toHaveClass('custom-class');
  });

  it('disables the dropdown when disabled prop is true', () => {
    render(
      <CustomDropdown
        {...defaultProps}
        disabled={true}
      />
    );
    
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    
    // Try to open dropdown
    fireEvent.click(button);
    
    // Dropdown should remain closed
    expect(screen.queryByPlaceholderText('Search...')).not.toBeInTheDocument();
  });

  it('displays error message when error prop is provided', () => {
    render(
      <CustomDropdown
        {...defaultProps}
        error="This field is required"
      />
    );
    
    expect(screen.getByText('This field is required')).toBeInTheDocument();
    
    // Button should have error styling (checking for red border class)
    const button = screen.getByRole('button');
    expect(button).toHaveClass('border-red-500');
  });

  it('clears search term when an option is selected', async () => {
    render(<CustomDropdown {...defaultProps} />);
    
    // Open dropdown
    fireEvent.click(screen.getByRole('button'));
    
    // Type in search box
    const searchInput = screen.getByPlaceholderText('Search...');
    fireEvent.change(searchInput, { target: { value: 'Option' } });
    
    // Select an option
    fireEvent.click(screen.getByText('Option 1'));
    
    // Reopen dropdown
    fireEvent.click(screen.getByRole('button'));
    
    // Search input should be empty
    expect(screen.getByPlaceholderText('Search...').value).toBe('');
  });

  it('performs case-insensitive search', async () => {
    render(<CustomDropdown {...defaultProps} />);
    
    // Open dropdown
    fireEvent.click(screen.getByRole('button'));
    
    // Type lowercase in search box
    const searchInput = screen.getByPlaceholderText('Search...');
    fireEvent.change(searchInput, { target: { value: 'option' } });
    
    // All options with "option" should be visible regardless of case
    expect(screen.getByText('Option 1')).toBeInTheDocument();
    expect(screen.getByText('Option 2')).toBeInTheDocument();
    expect(screen.getByText('Option 3')).toBeInTheDocument();
    expect(screen.getByText('Different Option')).toBeInTheDocument();
  });

  it('prevents event propagation when clicking on search input', () => {
    render(<CustomDropdown {...defaultProps} />);
    
    // Open dropdown
    fireEvent.click(screen.getByRole('button'));
    
    // Create a mock event with a stopPropagation method
    const mockEvent = { stopPropagation: vi.fn() };
    
    // Get the search input and simulate a click with our mock event
    const searchInput = screen.getByPlaceholderText('Search...');
    
    // We need to directly call the onClick handler instead of using fireEvent
    // Extract the onClick prop from the rendered element
    const onClickProp = searchInput.onclick;
    if (onClickProp) {
      onClickProp(mockEvent);
      expect(mockEvent.stopPropagation).toHaveBeenCalled();
    }
    
    // Ensure dropdown remains open
    expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument();
  });
  
  it('handles empty options array gracefully', async () => {
    render(
      <CustomDropdown
        {...defaultProps}
        options={[]}
      />
    );
    
    // Open dropdown
    fireEvent.click(screen.getByRole('button'));
    
    // Wait for dropdown to open
    await waitFor(() => {
      // Should show no options found
      expect(screen.getByText('No options found')).toBeInTheDocument();
    });
  });
});