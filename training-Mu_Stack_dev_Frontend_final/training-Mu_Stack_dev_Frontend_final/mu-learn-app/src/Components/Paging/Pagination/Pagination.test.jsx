import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';  // Import jest-dom for the missing matchers
import React from 'react';
import Pagination from './Pagination'; // Adjust the import path as needed

// Mock the icons
vi.mock('../../../assets/AssetsImport', () => ({
  FaAngleLeft: () => <span data-testid="angle-left">←</span>,
  FaAngleRight: () => <span data-testid="angle-right">→</span>,
  FaAngleDoubleLeft: () => <span data-testid="angle-double-left">«</span>,
  FaAngleDoubleRight: () => <span data-testid="angle-double-right">»</span>,
}));

describe('Pagination Component', () => {
  const mockOnPageChange = vi.fn();
  
  beforeEach(() => {
    mockOnPageChange.mockClear();
  });

  // Test 1: Component should not render if there's only one page
  it('should not render when totalPages is 1', () => {
    const { container } = render(
      <Pagination currentPage={1} totalPages={1} onPageChange={mockOnPageChange} />
    );
    expect(container.firstChild).toBeNull();
  });

  // Test 2: Component should not render if there are zero pages
  it('should not render when totalPages is 0', () => {
    const { container } = render(
      <Pagination currentPage={1} totalPages={0} onPageChange={mockOnPageChange} />
    );
    expect(container.firstChild).toBeNull();
  });

  // Test 3: Should render pagination with correct initial state
  it('should render pagination with correct buttons for middle page', () => {
    render(
      <Pagination currentPage={5} totalPages={10} onPageChange={mockOnPageChange} />
    );
    
    // Check if page numbers are rendered correctly
    const buttons = screen.getAllByRole('button');
    const pageNumbers = buttons
      .filter(btn => btn.textContent.match(/^[0-9]+$/))
      .map(btn => btn.textContent);
    
    expect(pageNumbers).toContain('3');
    expect(pageNumbers).toContain('4');
    expect(pageNumbers).toContain('5');
    expect(pageNumbers).toContain('6');
    expect(pageNumbers).toContain('7');
    
    // Check if ellipses are displayed
    expect(screen.getAllByText('...')).toHaveLength(2);
    
    // Check if current page button has the aria-current attribute
    const currentButton = screen.getByRole('button', { current: 'page' });
    expect(currentButton).toHaveTextContent('5');
  });

  // Test 4: Should handle first page correctly
  it('should render pagination correctly when on first page', () => {
    render(
      <Pagination currentPage={1} totalPages={10} onPageChange={mockOnPageChange} />
    );
    
    // First page should be active
    const currentButton = screen.getByRole('button', { current: 'page' });
    expect(currentButton).toHaveTextContent('1');
    
    // Previous and First buttons should be disabled
    const prevButton = screen.getByLabelText('Previous page');
    const firstButton = screen.getByLabelText('Go to first page');
    expect(prevButton).toHaveAttribute('disabled');
    expect(firstButton).toHaveAttribute('disabled');
    
    // Only one ellipsis at the end
    const ellipses = screen.getAllByText('...');
    expect(ellipses).toHaveLength(1);
  });

  // Test 5: Should handle last page correctly
  it('should render pagination correctly when on last page', () => {
    render(
      <Pagination currentPage={10} totalPages={10} onPageChange={mockOnPageChange} />
    );
    
    // Last page should be active
    const currentButton = screen.getByRole('button', { current: 'page' });
    expect(currentButton).toHaveTextContent('10');
    
    // Next and Last buttons should be disabled
    const nextButton = screen.getByLabelText('Next page');
    const lastButton = screen.getByLabelText('Go to last page');
    expect(nextButton).toHaveAttribute('disabled');
    expect(lastButton).toHaveAttribute('disabled');
    
    // Only one ellipsis at the beginning
    const ellipses = screen.getAllByText('...');
    expect(ellipses).toHaveLength(1);
  });

  // Test 6: Should navigate to the next page
  it('should call onPageChange with next page when next button is clicked', () => {
    render(
      <Pagination currentPage={5} totalPages={10} onPageChange={mockOnPageChange} />
    );
    
    const nextButton = screen.getByLabelText('Next page');
    fireEvent.click(nextButton);
    
    expect(mockOnPageChange).toHaveBeenCalledWith(6);
  });

  // Test 7: Should navigate to the previous page
  it('should call onPageChange with previous page when previous button is clicked', () => {
    render(
      <Pagination currentPage={5} totalPages={10} onPageChange={mockOnPageChange} />
    );
    
    const prevButton = screen.getByLabelText('Previous page');
    fireEvent.click(prevButton);
    
    expect(mockOnPageChange).toHaveBeenCalledWith(4);
  });

  // Test 8: Should navigate to the first page
  it('should call onPageChange with 1 when first page button is clicked', () => {
    render(
      <Pagination currentPage={5} totalPages={10} onPageChange={mockOnPageChange} />
    );
    
    const firstButton = screen.getByLabelText('Go to first page');
    fireEvent.click(firstButton);
    
    expect(mockOnPageChange).toHaveBeenCalledWith(1);
  });

  // Test 9: Should navigate to the last page
  it('should call onPageChange with total pages when last page button is clicked', () => {
    render(
      <Pagination currentPage={5} totalPages={10} onPageChange={mockOnPageChange} />
    );
    
    const lastButton = screen.getByLabelText('Go to last page');
    fireEvent.click(lastButton);
    
    expect(mockOnPageChange).toHaveBeenCalledWith(10);
  });

  // Test 10: Should navigate to a specific page
  it('should call onPageChange with the specific page when a page number is clicked', () => {
    render(
      <Pagination currentPage={5} totalPages={10} onPageChange={mockOnPageChange} />
    );
    
    const pageThreeButton = screen.getByText('3');
    fireEvent.click(pageThreeButton);
    
    expect(mockOnPageChange).toHaveBeenCalledWith(3);
  });

  // Test 11: Should handle string inputs for currentPage and totalPages
  it('should handle string inputs for currentPage and totalPages', () => {
    render(
      <Pagination currentPage="5" totalPages="10" onPageChange={mockOnPageChange} />
    );
    
    // Find the page button with class containing bg-purple-700
    const activeButton = screen.getByRole('button', { current: 'page' });
    expect(activeButton).toHaveTextContent('5');
  });

  // Test 12: Should handle invalid inputs for currentPage and totalPages
  it('should handle invalid inputs for currentPage and totalPages', () => {
    const { container } = render(
      <Pagination currentPage="invalid" totalPages="invalid" onPageChange={mockOnPageChange} />
    );
    
    // In this case, with invalid inputs, we should just verify that some basic pagination is rendered
    // The component should default to page 1 of 1
    expect(container.firstChild).not.toBeNull();
  });

  // Test 13: Should adjust start page when close to the end
  it('should adjust start page when close to the end', () => {
    render(
      <Pagination currentPage={9} totalPages={10} onPageChange={mockOnPageChange} />
    );
    
    // Should show pages 6-10
    const buttons = screen.getAllByRole('button');
    const pageNumbers = buttons
      .filter(btn => btn.textContent.match(/^[0-9]+$/))
      .map(btn => btn.textContent);
    
    expect(pageNumbers).toContain('6');
    expect(pageNumbers).toContain('7');
    expect(pageNumbers).toContain('8');
    expect(pageNumbers).toContain('9');
    expect(pageNumbers).toContain('10');
  });

  // Test 14: Should handle fewer pages than maxPagesToShow
  it('should handle fewer pages than maxPagesToShow', () => {
    render(
      <Pagination currentPage={2} totalPages={3} onPageChange={mockOnPageChange} />
    );
    
    // Should show all 3 pages with no ellipses
    const buttons = screen.getAllByRole('button');
    const pageNumbers = buttons
      .filter(btn => btn.textContent.match(/^[0-9]+$/))
      .map(btn => btn.textContent);
    
    expect(pageNumbers).toContain('1');
    expect(pageNumbers).toContain('2');
    expect(pageNumbers).toContain('3');
    expect(screen.queryByText('...')).not.toBeInTheDocument();
  });

  // Test 15: Should handle aria attributes correctly
  it('should set aria-current attribute correctly', () => {
    render(
      <Pagination currentPage={5} totalPages={10} onPageChange={mockOnPageChange} />
    );
    
    // Find button with the current page (role with aria-current="page")
    const currentPageButton = screen.getByRole('button', { current: 'page' });
    expect(currentPageButton).toHaveTextContent('5');
    
    // Find a non-current page button
    const buttons = screen.getAllByRole('button');
    const pageButtons = buttons.filter(btn => btn.textContent.match(/^[0-9]+$/));
    const otherPageButton = pageButtons.find(btn => btn.textContent === '4');
    expect(otherPageButton).not.toHaveAttribute('aria-current');
  });

  // Test 16: Should not trigger onPageChange when clicking disabled buttons
  it('should not trigger onPageChange when clicking disabled buttons', () => {
    render(
      <Pagination currentPage={1} totalPages={10} onPageChange={mockOnPageChange} />
    );
    
    const prevButton = screen.getByLabelText('Previous page');
    const firstButton = screen.getByLabelText('Go to first page');
    
    // Check buttons are disabled
    expect(prevButton).toHaveAttribute('disabled');
    expect(firstButton).toHaveAttribute('disabled');
    
    fireEvent.click(prevButton);
    fireEvent.click(firstButton);
    
    expect(mockOnPageChange).not.toHaveBeenCalled();
  });
});