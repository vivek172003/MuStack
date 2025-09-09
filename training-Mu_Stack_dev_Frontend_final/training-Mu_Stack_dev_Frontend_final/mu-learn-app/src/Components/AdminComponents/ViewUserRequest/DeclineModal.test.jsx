import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import DeclineModal from './DeclineModal'; // Adjust the import path

describe('DeclineModal', () => {
  const mockOnClose = vi.fn();
  const mockOnSubmit = vi.fn();
  const mockSetDeclineReason = vi.fn();

  const renderComponent = (show = true, declineReason = '', loading = false) => {
    render(
      <DeclineModal
        show={show}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        declineReason={declineReason}
        setDeclineReason={mockSetDeclineReason}
        loading={loading}
      />
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should not render if show prop is false', () => {
    renderComponent(false);
    expect(screen.queryByText('Confirm Decline')).toBeNull();
  });

  it('should render if show prop is true', () => {
    renderComponent();
    expect(screen.getByText('Confirm Decline')).toBeInTheDocument();
    expect(screen.getByText('Are you sure you want to decline this user request?')).toBeInTheDocument();
    expect(screen.getByLabelText('Reason for declining:')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Please provide a reason for declining this request')).toBeInTheDocument();
    expect(screen.getByText('Cancel')).toBeInTheDocument();
    expect(screen.getByText('Decline')).toBeInTheDocument();
  });

  it('should call onClose when the Cancel button is clicked', () => {
    renderComponent();
    fireEvent.click(screen.getByText('Cancel'));
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('should call onSubmit when the Decline button is clicked', () => {
    renderComponent();
    fireEvent.click(screen.getByText('Decline'));
    expect(mockOnSubmit).toHaveBeenCalledTimes(1);
  });

  it('should update declineReason state when text is entered in the textarea', () => {
    renderComponent();
    const textarea = screen.getByPlaceholderText('Please provide a reason for declining this request');
    fireEvent.change(textarea, { target: { value: 'Insufficient information' } });
    expect(mockSetDeclineReason).toHaveBeenCalledWith('Insufficient information');
  });

  it('should handle leading and multiple spaces in the textarea', () => {
    renderComponent();
    const textarea = screen.getByPlaceholderText('Please provide a reason for declining this request');
    fireEvent.change(textarea, { target: { value: '  Too many   spaces ' } });
    expect(mockSetDeclineReason).toHaveBeenCalledWith('Too many spaces ');
  });

  it('should disable the Decline button when loading is true', () => {
    renderComponent(true, '', true);
    expect(screen.getByText('Decline')).toBeDisabled();
  });

  it('should enable the Decline button when loading is false', () => {
    renderComponent();
    expect(screen.getByText('Decline')).toBeEnabled();
  });

  it('should display the provided declineReason in the textarea', () => {
    renderComponent(true, 'Reason from props');
    expect(screen.getByPlaceholderText('Please provide a reason for declining this request')).toHaveValue('Reason from props');
  });
});