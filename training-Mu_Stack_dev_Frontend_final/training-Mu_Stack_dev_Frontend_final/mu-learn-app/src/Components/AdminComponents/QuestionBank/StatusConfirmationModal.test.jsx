import { render, screen, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import StatusConfirmationModal from './StatusConfirmationModal';

describe('StatusConfirmationModal Component', () => {
  const mockProps = {
    showStatusModal: true,
    closeStatusModal: vi.fn(),
    handleStatusConfirm: vi.fn(),
    currentStatus: true,
  };

  it('does not render when showStatusModal is false', () => {
    render(<StatusConfirmationModal {...mockProps} showStatusModal={false} />);
    expect(screen.queryByText(/Confirm Status Change/i)).not.toBeInTheDocument();
  });

  it('renders correctly when showStatusModal is true', () => {
    render(<StatusConfirmationModal {...mockProps} />);
    expect(screen.getByText(/Confirm Status Change/i)).toBeInTheDocument();
    expect(screen.getByText(/mark this question as inactive/i)).toBeInTheDocument();
  });

  it('calls closeStatusModal when Cancel button is clicked', () => {
    render(<StatusConfirmationModal {...mockProps} />);
    const cancelButton = screen.getByText(/Cancel/i);
    fireEvent.click(cancelButton);
    expect(mockProps.closeStatusModal).toHaveBeenCalled();
  });

  it('calls handleStatusConfirm with comment when Confirm button is clicked', () => {
    render(<StatusConfirmationModal {...mockProps} />);
    const textarea = screen.getByPlaceholderText(/Enter a comment/i);
    fireEvent.change(textarea, { target: { value: 'Test comment' } });
    const confirmButton = screen.getByText(/Confirm/i);
    fireEvent.click(confirmButton);
    expect(mockProps.handleStatusConfirm).toHaveBeenCalledWith('Test comment');
  });

  it('displays active status text when currentStatus is false', () => {
    render(<StatusConfirmationModal {...mockProps} currentStatus={false} />);
    expect(screen.getByText(/mark this question as active/i)).toBeInTheDocument();
  });
});