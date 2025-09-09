import { render, screen, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import CustomDropdown from './CustomDropdown';

describe('CustomDropdown Component', () => {
  const mockProps = {
    options: [
      { value: '1', label: 'Option 1' },
      { value: '2', label: 'Option 2' },
    ],
    value: '1',
    onChange: vi.fn(),
    placeholder: 'Select an option',
    disabled: false,
  };

  it('renders with selected value', () => {
    render(<CustomDropdown {...mockProps} />);
    expect(screen.getByText('Option 1')).toBeInTheDocument();
  });

  it('renders placeholder when no value is selected', () => {
    render(<CustomDropdown {...mockProps} value="" />);
    expect(screen.getByText('Select an option')).toBeInTheDocument();
  });

  it('opens dropdown and selects an option', () => {
    render(<CustomDropdown {...mockProps} />);
    const button = screen.getByRole('button');
    fireEvent.click(button);
    const option2 = screen.getByText('Option 2');
    fireEvent.click(option2);
    expect(mockProps.onChange).toHaveBeenCalledWith('2');
  });

  it('is disabled when disabled prop is true', () => {
    render(<CustomDropdown {...mockProps} disabled={true} />);
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(screen.queryByText('Option 2')).not.toBeInTheDocument();
  });

  it('closes dropdown when clicking outside', () => {
    render(<CustomDropdown {...mockProps} />);
    const button = screen.getByRole('button');
    fireEvent.click(button);
    expect(screen.getByText('Option 2')).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByText('Option 2')).not.toBeInTheDocument();
  });
});