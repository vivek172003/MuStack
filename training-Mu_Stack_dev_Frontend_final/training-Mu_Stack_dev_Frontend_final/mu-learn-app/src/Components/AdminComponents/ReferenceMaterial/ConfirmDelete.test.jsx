import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom'; // Import jest-dom for the matchers
import ConfirmDelete from './ConfirmDelete';

describe('ConfirmDelete', () => {
  const defaultProps = {
    material: {
      referenceMaterialID: 1,
      materialTitle: 'Test Material',
      isActive: true,
    },
    handleAction: vi.fn(),
    setConfirmActionMaterial: vi.fn(),
  };

  it('renders without crashing', () => {
    render(<ConfirmDelete {...defaultProps} />);
    expect(screen.getByText(/Are you sure you want to deactivate/)).toBeDefined();
    expect(screen.getByText('Test Material')).toBeDefined();
  });

  it('displays activate message for inactive material', () => {
    const props = {
      ...defaultProps,
      material: { ...defaultProps.material, isActive: false },
    };
    render(<ConfirmDelete {...props} />);
    expect(screen.getByText(/Are you sure you want to activate/)).toBeDefined();
  });

  it('disables confirm button when comment is empty', () => {
    render(<ConfirmDelete {...defaultProps} />);
    const confirmButton = screen.getByText('Deactivate');
    expect(confirmButton.disabled).toBe(true);
  });

  it('enables confirm button when comment is provided', () => {
    render(<ConfirmDelete {...defaultProps} />);
    fireEvent.change(screen.getByPlaceholderText('Please provide a reason for this action...'), {
      target: { value: 'Test comment' },
    });
    const confirmButton = screen.getByText('Deactivate');
    expect(confirmButton.disabled).toBe(false);
  });

  it('calls handleAction with comment when confirm is clicked', () => {
    render(<ConfirmDelete {...defaultProps} />);
    fireEvent.change(screen.getByPlaceholderText('Please provide a reason for this action...'), {
      target: { value: 'Test comment' },
    });
    fireEvent.click(screen.getByText('Deactivate'));
    expect(defaultProps.handleAction).toHaveBeenCalledWith('Test comment');
  });

  it('closes modal when cancel is clicked', () => {
    render(<ConfirmDelete {...defaultProps} />);
    fireEvent.click(screen.getByText('Cancel'));
    expect(defaultProps.setConfirmActionMaterial).toHaveBeenCalledWith(null);
  });

  it('handles missing material title gracefully', () => {
    const props = {
      ...defaultProps,
      material: { ...defaultProps.material, materialTitle: null },
    };
    render(<ConfirmDelete {...props} />);
    expect(screen.getByText('this material')).toBeDefined();
  });
});