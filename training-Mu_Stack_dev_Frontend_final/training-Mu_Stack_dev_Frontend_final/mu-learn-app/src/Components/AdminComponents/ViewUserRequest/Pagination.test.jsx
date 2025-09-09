import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import Pagination from './Pagination'; // Adjust the import path

const mockOnPageChange = vi.fn();

const renderComponent = (props = {}) => {
  render(
    <Pagination
      currentPage={props.currentPage}
      totalPages={props.totalPages}
      onPageChange={mockOnPageChange}
      maxPageNumbers={props.maxPageNumbers}
    />
  );
};

describe('Pagination', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock console.log to avoid noise in test output
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should not render if totalPages is 1 or less', () => {
    renderComponent({ currentPage: 1, totalPages: 1 });
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull();

    renderComponent({ currentPage: 1, totalPages: 0 });
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull();
  });

  it('should render the correct number of page buttons within maxPageNumbers', () => {
    renderComponent({ currentPage: 3, totalPages: 10, maxPageNumbers: 5 });
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.queryByText('6')).toBeNull();
  });

  it('should highlight the current page button', () => {
    renderComponent({ currentPage: 3, totalPages: 5 });
    expect(screen.getByRole('button', { name: 'Page 3', 'aria-current': 'page' })).toHaveClass('bg-purple-700');
    expect(screen.getByRole('button', { name: 'Page 3' })).toHaveClass('text-white');
  });

  it('should call onPageChange with the correct page number when a page button is clicked', () => {
    renderComponent({ currentPage: 2, totalPages: 5 });
    fireEvent.click(screen.getByRole('button', { name: 'Page 4' }));
    expect(mockOnPageChange).toHaveBeenCalledWith(4);
  });

  it('should disable the "First page" and "Previous page" buttons on the first page', () => {
    renderComponent({ currentPage: 1, totalPages: 5 });
    expect(screen.getByRole('button', { name: 'Go to first page' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Go to last page' })).toBeEnabled();
  });

  it('should disable the "Last page" and "Next page" buttons on the last page', () => {
    renderComponent({ currentPage: 5, totalPages: 5 });
    expect(screen.getByRole('button', { name: 'Go to first page' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Go to last page' })).toBeDisabled();
  });

  it('should call onPageChange with 1 when the "First page" button is clicked', () => {
    renderComponent({ currentPage: 3, totalPages: 5 });
    fireEvent.click(screen.getByRole('button', { name: 'Go to first page' }));
    expect(mockOnPageChange).toHaveBeenCalledWith(1);
  });

  it('should call onPageChange with currentPage - 1 when the "Previous page" button is clicked', () => {
    renderComponent({ currentPage: 3, totalPages: 5 });
    fireEvent.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(mockOnPageChange).toHaveBeenCalledWith(2);
  });

  it('should call onPageChange with currentPage + 1 when the "Next page" button is clicked', () => {
    renderComponent({ currentPage: 2, totalPages: 5 });
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(mockOnPageChange).toHaveBeenCalledWith(3);
  });

  it('should call onPageChange with totalPages when the "Last page" button is clicked', () => {
    renderComponent({ currentPage: 2, totalPages: 5 });
    fireEvent.click(screen.getByRole('button', { name: 'Go to last page' }));
    expect(mockOnPageChange).toHaveBeenCalledWith(5);
  });

  it('should display ellipsis when not near the start and maxPageNumbers is less than totalPages', () => {
    renderComponent({ currentPage: 5, totalPages: 10, maxPageNumbers: 5 });
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('...')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
    expect(screen.queryByText('2')).toBeNull();
  });

  it('should display ellipsis when not near the end and maxPageNumbers is less than totalPages', () => {
    renderComponent({ currentPage: 3, totalPages: 10, maxPageNumbers: 5 });
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('...')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.queryByText('7')).toBeNull();
  });

  it('should handle edge case where totalPages is less than maxPageNumbers', () => {
    renderComponent({ currentPage: 2, totalPages: 3, maxPageNumbers: 5 });
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.queryByText('...')).toBeNull();
  });

  it('should handle string values for currentPage and totalPages', () => {
    renderComponent({ currentPage: '2', totalPages: '5' });
    expect(screen.getByRole('button', { name: 'Page 2', 'aria-current': 'page' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Page 4' }));
    expect(mockOnPageChange).toHaveBeenCalledWith(4);
  });

  it('should default currentPage and totalPages to 1 if they are not valid numbers', () => {
    renderComponent({ currentPage: 'abc', totalPages: 'xyz' });
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull();

    renderComponent({ currentPage: '1', totalPages: 'xyz' });
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull();

    renderComponent({ currentPage: 'abc', totalPages: '5' });
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull();
  });
});