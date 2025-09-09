/* eslint-disable react/react-in-jsx-scope */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import BreadcrumbPath from './BreadcrumbPath';
import '@testing-library/jest-dom';

// Mock the ChevronRight component
vi.mock('../../../assets/AssetsImport', () => ({
  ChevronRight: () => <span>ChevronRightIcon</span>,
}));

describe('BreadcrumbPath', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderComponent = (props = {}) => {
    const defaultProps = {
      currentPanel: 'all-courses',
      goBack: vi.fn(),
      ...props,
    };
    return render(<BreadcrumbPath {...defaultProps} />);
  };

  it('renders All Courses button in all scenarios', () => {
    renderComponent();
    expect(screen.getByText('All Courses')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Go back to all courses' })).toBeInTheDocument();
  });

  it('does not render chevron or additional text when currentPanel is all-courses', () => {
    renderComponent({ currentPanel: 'all-courses' });
    expect(screen.queryByText('ChevronRightIcon')).not.toBeInTheDocument();
    expect(screen.queryByText('Add New Course')).not.toBeInTheDocument();
    expect(screen.queryByText('Edit Course')).not.toBeInTheDocument();
  });

  it('renders chevron and Add New Course text when currentPanel is add-course', () => {
    renderComponent({ currentPanel: 'add-course' });
    expect(screen.getByText('ChevronRightIcon')).toBeInTheDocument();
    expect(screen.getByText('Add New Course')).toBeInTheDocument();
    expect(screen.queryByText('Edit Course')).not.toBeInTheDocument();
  });

  it('renders chevron and Edit Course text when currentPanel is edit-course', () => {
    renderComponent({ currentPanel: 'edit-course' });
    expect(screen.getByText('ChevronRightIcon')).toBeInTheDocument();
    expect(screen.getByText('Edit Course')).toBeInTheDocument();
    expect(screen.queryByText('Add New Course')).not.toBeInTheDocument();
  });

  it('calls goBack with all-courses when All Courses button is clicked', () => {
    const goBack = vi.fn();
    renderComponent({ goBack });
    fireEvent.click(screen.getByText('All Courses'));
    expect(goBack).toHaveBeenCalledWith('all-courses');
    expect(goBack).toHaveBeenCalledTimes(1);
  });

  it('applies correct classes for styling', () => {
    renderComponent();
    const container = screen.getByText('All Courses').closest('div');
    expect(container).toHaveClass('flex text-sm font-medium text-gray-600 mb-4 p-2 rounded-lg w-full');

    const button = screen.getByText('All Courses');
    expect(button).toHaveClass('hover:text-gray-50 text-gray-400 cursor-pointer transition-colors text-xl');
  });

  it('handles different currentPanel values gracefully', () => {
    renderComponent({ currentPanel: 'unknown-panel' });
    expect(screen.getByText('ChevronRightIcon')).toBeInTheDocument();
    expect(screen.getByText('Edit Course')).toBeInTheDocument(); // Falls back to Edit Course due to ternary
    expect(screen.queryByText('Add New Course')).not.toBeInTheDocument();
  });

  it('ensures accessibility with aria-label on button', () => {
    renderComponent();
    const button = screen.getByRole('button', { name: 'Go back to all courses' });
    expect(button).toHaveAttribute('aria-label', 'Go back to all courses');
  });
});