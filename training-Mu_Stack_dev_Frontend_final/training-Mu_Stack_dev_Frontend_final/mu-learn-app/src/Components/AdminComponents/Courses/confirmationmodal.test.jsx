/* eslint-disable react/react-in-jsx-scope */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ConfirmationModal from './ConfirmationModal';
import '@testing-library/jest-dom';

describe('ConfirmationModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderComponent = (props = {}) => {
    const defaultProps = {
      isOpen: false,
      message: 'Are you sure?',
      onConfirm: vi.fn(),
      onCancel: vi.fn(),
      ...props,
    };
    return render(<ConfirmationModal {...defaultProps} />);
  };

  it('does not render when isOpen is false', () => {
    renderComponent({ isOpen: false });
    expect(screen.queryByText('Confirmation')).not.toBeInTheDocument();
    expect(screen.queryByText('Are you sure?')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Cancel/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Confirm/i })).not.toBeInTheDocument();
  });

  it('renders modal with title, message, and buttons when isOpen is true', () => {
    renderComponent({ isOpen: true, message: 'Do you want to proceed?' });
    expect(screen.getByText('Confirmation')).toBeInTheDocument();
    expect(screen.getByText('Do you want to proceed?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cancel/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Confirm/i })).toBeInTheDocument();
  });

  it('calls onCancel when Cancel button is clicked', () => {
    const onCancel = vi.fn();
    renderComponent({ isOpen: true, onCancel });
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('calls onConfirm when Confirm button is clicked', () => {
    const onConfirm = vi.fn();
    renderComponent({ isOpen: true, onConfirm });
    fireEvent.click(screen.getByRole('button', { name: /Confirm/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('applies correct classes for styling', () => {
    renderComponent({ isOpen: true });
    const modalOverlay = screen.getByText('Confirmation').closest('div').parentElement;
    expect(modalOverlay).toHaveClass('fixed inset-0 flex items-center justify-center z-50 bg-opacity-50 backdrop-blur-sm');

    const modalContent = screen.getByText('Confirmation').closest('div');
    expect(modalContent).toHaveClass('bg-gray-800 p-6 rounded-lg shadow-xl max-w-md w-full');

    const title = screen.getByText('Confirmation');
    expect(title).toHaveClass('text-xl font-semibold mb-4 text-white');

    const message = screen.getByText('Are you sure?');
    expect(message).toHaveClass('text-gray-300 mb-6');

    const buttonContainer = screen.getByRole('button', { name: /Cancel/i }).parentElement;
    expect(buttonContainer).toHaveClass('flex justify-end space-x-3');

    const cancelButton = screen.getByRole('button', { name: /Cancel/i });
    expect(cancelButton).toHaveClass('px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700');

    const confirmButton = screen.getByRole('button', { name: /Confirm/i });
    expect(confirmButton).toHaveClass('px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700');
  });



  it('renders with different messages', () => {
    renderComponent({ isOpen: true, message: 'Custom message here' });
    expect(screen.getByText('Custom message here')).toBeInTheDocument();
    expect(screen.getByText('Confirmation')).toBeInTheDocument();
  });
});