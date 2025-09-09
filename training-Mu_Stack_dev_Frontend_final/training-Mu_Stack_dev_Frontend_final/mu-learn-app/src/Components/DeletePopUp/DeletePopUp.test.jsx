import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import DeleteConfirmationPopup from '../DeletePopUp/DeletePopUp';
import { FaExclamationTriangle, FaShieldAlt } from '../../assets/AssetsImport';

// Mock the icons to avoid importing actual assets
vi.mock('../../assets/AssetsImport', () => ({
  FaExclamationTriangle: () => <span>ExclamationIcon</span>,
  FaShieldAlt: () => <span>ShieldIcon</span>,
}));

describe('DeleteConfirmationPopup', () => {
  const defaultProps = {
    type: 'item',
    onCancel: vi.fn(),
    onConfirm: vi.fn(),
    isAdmin: false,
  };

  beforeEach(() => {
    vi.clearAllMocks(); // Reset mock calls before each test
  });

  it('renders the popup with correct title and message', () => {
    render(<DeleteConfirmationPopup {...defaultProps} />);

    expect(screen.getByText('Confirm Delete')).toBeInTheDocument();
    expect(screen.getByText('ExclamationIcon')).toBeInTheDocument();
    expect(
      screen.getByText('Are you sure you want to delete this item? This action cannot be undone.')
    ).toBeInTheDocument();
  });

  it('displays admin message when isAdmin is true', () => {
    render(<DeleteConfirmationPopup {...defaultProps} isAdmin={true} />);

    expect(screen.getByText('ShieldIcon')).toBeInTheDocument();
    expect(
      screen.getByText('You are performing this action as an admin.')
    ).toBeInTheDocument();
  });

  it('does not display admin message when isAdmin is false', () => {
    render(<DeleteConfirmationPopup {...defaultProps} isAdmin={false} />);

    expect(screen.queryByText('ShieldIcon')).not.toBeInTheDocument();
    expect(
      screen.queryByText('You are performing this action as an admin.')
    ).not.toBeInTheDocument();
  });

  it('calls onCancel when Cancel button is clicked', () => {
    render(<DeleteConfirmationPopup {...defaultProps} />);

    const cancelButton = screen.getByText('Cancel');
    fireEvent.click(cancelButton);

    expect(defaultProps.onCancel).toHaveBeenCalledTimes(1);
  });

  it('calls onConfirm when Confirm button is clicked', () => {
    render(<DeleteConfirmationPopup {...defaultProps} />);

    const confirmButton = screen.getByText('Confirm');
    fireEvent.click(confirmButton);

    expect(defaultProps.onConfirm).toHaveBeenCalledTimes(1);
  });

  it('calls onCancel when overlay is clicked', () => {
    const { container } = render(<DeleteConfirmationPopup {...defaultProps} />);

    const overlay = container.querySelector('.absolute.inset-0.bg-black.opacity-75');
    fireEvent.click(overlay);

    expect(defaultProps.onCancel).toHaveBeenCalledTimes(1);
  });

  it('calls onCancel when Enter key is pressed on overlay', () => {
    const { container } = render(<DeleteConfirmationPopup {...defaultProps} />);

    const overlay = container.querySelector('.absolute.inset-0.bg-black.opacity-75');
    fireEvent.keyDown(overlay, { key: 'Enter' });

    expect(defaultProps.onCancel).toHaveBeenCalledTimes(1);
  });

  it('calls onCancel when Space key is pressed on overlay', () => {
    const { container } = render(<DeleteConfirmationPopup {...defaultProps} />);

    const overlay = container.querySelector('.absolute.inset-0.bg-black.opacity-75');
    fireEvent.keyDown(overlay, { key: ' ' });

    expect(defaultProps.onCancel).toHaveBeenCalledTimes(1);
  });

  it('has correct accessibility attributes for overlay', () => {
    const { container } = render(<DeleteConfirmationPopup {...defaultProps} />);

    const overlay = container.querySelector('.absolute.inset-0.bg-black.opacity-75');
    expect(overlay).toHaveAttribute('tabIndex', '0');
  });
});