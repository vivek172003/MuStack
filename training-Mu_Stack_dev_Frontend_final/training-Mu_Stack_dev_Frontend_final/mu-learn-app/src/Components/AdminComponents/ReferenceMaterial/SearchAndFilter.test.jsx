import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import SearchAndFilter from './SearchAndFilter';
import '@testing-library/jest-dom';

// Mock props
const defaultProps = {
  courseNames: ['All Courses', 'Test Course'],
  courseFilter: 'All Courses',
  setCourseFilter: vi.fn(),
  searchQuery: '',
  setSearchQuery: vi.fn(),
  showInactive: false,
  setShowInactive: vi.fn(),
};

describe('SearchAndFilter', () => {
  it('renders without crashing', () => {
    render(<SearchAndFilter {...defaultProps} />);
    expect(screen.getByText('All Courses')).toBeInTheDocument();
    expect(screen.getByText('Test Course')).toBeInTheDocument();
  });

  it('updates course filter on selection', () => {
    render(<SearchAndFilter {...defaultProps} />);
    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'Test Course' } });
    expect(defaultProps.setCourseFilter).toHaveBeenCalledWith('Test Course');
  });

  it('updates search query on input', () => {
    render(<SearchAndFilter {...defaultProps} />);
    const input = screen.getByPlaceholderText(/search materials/i);
    fireEvent.change(input, { target: { value: 'test' } });
    expect(defaultProps.setSearchQuery).toHaveBeenCalledWith('test');
  });

  it('toggles active/inactive filter', () => {
    render(<SearchAndFilter {...defaultProps} />);
    const inactiveButton = screen.getByText('Inactive');
    fireEvent.click(inactiveButton);
    expect(defaultProps.setShowInactive).toHaveBeenCalledWith(true);
    const activeButton = screen.getByText('Active');
    fireEvent.click(activeButton);
    expect(defaultProps.setShowInactive).toHaveBeenCalledWith(false);
  });

  it('highlights active filter button', () => {
    render(<SearchAndFilter {...defaultProps} />);
    const activeButton = screen.getByText('Active');
    expect(activeButton).toHaveClass('bg-purple-600');
    expect(screen.getByText('Inactive')).not.toHaveClass('bg-purple-600');
  });

  it('highlights inactive filter button when showInactive is true', () => {
    render(<SearchAndFilter {...defaultProps} showInactive={true} />);
    const inactiveButton = screen.getByText('Inactive');
    expect(inactiveButton).toHaveClass('bg-purple-600');
    expect(screen.getByText('Active')).not.toHaveClass('bg-purple-600');
  });

  it('handles empty courseNames prop gracefully', () => {
    render(<SearchAndFilter {...defaultProps} courseNames={[]} />);
    expect(screen.queryByText('All Courses')).not.toBeInTheDocument();
    expect(screen.queryByText('Test Course')).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText(/search materials/i)).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText('Inactive')).toBeInTheDocument();
  });
});