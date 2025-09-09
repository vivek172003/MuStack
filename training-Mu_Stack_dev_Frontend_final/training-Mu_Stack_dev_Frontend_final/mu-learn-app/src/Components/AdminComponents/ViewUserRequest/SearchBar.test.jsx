import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import SearchBar from './SearchBar'; // Adjust the import path

// Mock the react-icons/fa module
vi.mock('react-icons/fa', () => ({
  FaSearch: () => <svg data-testid="fa-search" />,
}));

const mockSetSearchField = vi.fn();
const mockOnSearch = vi.fn();

const renderComponent = (props = {}) => {
  render(
    <SearchBar
      searchTerm={props.searchTerm}
      searchField={props.searchField}
      setSearchField={mockSetSearchField}
      onSearch={mockOnSearch}
      isLoading={props.isLoading}
    />
  );
};

describe('SearchBar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render the search input, select field, and search button', () => {
    renderComponent({ searchTerm: '', searchField: 'userRequestID' });
    expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument();
    expect(screen.getByRole('combobox')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
    expect(screen.getByTestId('fa-search')).toBeInTheDocument();
  });

  it('should display the initial searchTerm in the input field', () => {
    renderComponent({ searchTerm: 'initial search', searchField: 'userRequestID' });
    expect(screen.getByPlaceholderText('Search...')).toHaveValue('initial search');
  });

  it('should update the localSearchTerm state when the input value changes', () => {
    renderComponent({ searchTerm: '', searchField: 'userRequestID' });
    const input = screen.getByPlaceholderText('Search...');
    fireEvent.change(input, { target: { value: 'new search term' } });
    expect(input).toHaveValue('new search term');
  });

  it('should display the initial searchField value in the select field', () => {
    renderComponent({ searchTerm: '', searchField: 'employeeName' });
    expect(screen.getByRole('combobox')).toHaveValue('employeeName');
  });

  it('should call setSearchField when the select field value changes', () => {
    renderComponent({ searchTerm: '', searchField: 'userRequestID' });
    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'email' } });
    expect(mockSetSearchField).toHaveBeenCalledWith('email');
  });

  it('should call onSearch with the local search term and search field when the form is submitted', () => {
    renderComponent({ searchTerm: 'test', searchField: 'employeeID' });
    const input = screen.getByPlaceholderText('Search...');
    fireEvent.change(input, { target: { value: 'submitted search' } });
    fireEvent.submit(screen.getByRole('form'));
    expect(mockOnSearch).toHaveBeenCalledWith('submitted search', 'employeeID');
  });

  it('should log a warning if onSearch prop is missing or not a function', () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderComponent({ searchTerm: '', searchField: 'userRequestID', onSearch: 'not a function' });
    fireEvent.submit(screen.getByRole('form'));
    expect(consoleWarnSpy).toHaveBeenCalledWith('SearchBar: onSearch prop is missing or not a function');
    consoleWarnSpy.mockRestore();

    const consoleWarnSpyMissing = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderComponent({ searchTerm: '', searchField: 'userRequestID', onSearch: undefined });
    fireEvent.submit(screen.getByRole('form'));
    expect(consoleWarnSpyMissing).toHaveBeenCalledWith('SearchBar: onSearch prop is missing or not a function');
    consoleWarnSpyMissing.mockRestore();
  });

  it('should disable the input, select, and button when isLoading is true', () => {
    renderComponent({ searchTerm: '', searchField: 'userRequestID', isLoading: true });
    expect(screen.getByPlaceholderText('Search...')).toBeDisabled();
    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Searching...' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Searching...' })).toHaveClass('opacity-50');
    expect(screen.getByRole('button', { name: 'Searching...' })).toHaveClass('cursor-not-allowed');
  });

  it('should enable the input, select, and button when isLoading is false', () => {
    renderComponent({ searchTerm: '', searchField: 'userRequestID', isLoading: false });
    expect(screen.getByPlaceholderText('Search...')).toBeEnabled();
    expect(screen.getByRole('combobox')).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Search' })).not.toHaveClass('opacity-50');
    expect(screen.getByRole('button', { name: 'Search' })).not.toHaveClass('cursor-not-allowed');
  });

  it('should display "Searching..." on the button when isLoading is true', () => {
    renderComponent({ searchTerm: '', searchField: 'userRequestID', isLoading: true });
    expect(screen.getByRole('button', { name: 'Searching...' })).toBeInTheDocument();
  });

  it('should display "Search" on the button when isLoading is false', () => {
    renderComponent({ searchTerm: '', searchField: 'userRequestID', isLoading: false });
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument();
  });

  it('should not call onSearch if the search term is empty on submit', () => {
    renderComponent({ searchTerm: '', searchField: 'userRequestID', onSearch: mockOnSearch });
    fireEvent.submit(screen.getByRole('form'));
    expect(mockOnSearch).not.toHaveBeenCalled();
  });

  it('should call onSearch with the current localSearchTerm if the searchTerm prop changes after initial render', () => {
    const { rerender } = renderComponent({ searchTerm: 'initial', searchField: 'userRequestID', onSearch: mockOnSearch });
    const input = screen.getByPlaceholderText('Search...');
    fireEvent.change(input, { target: { value: 'typed' } });
    rerender(<SearchBar searchTerm="updated" searchField="userRequestID" setSearchField={mockSetSearchField} onSearch={mockOnSearch} isLoading={false} />);
    fireEvent.submit(screen.getByRole('form'));
    expect(mockOnSearch).toHaveBeenCalledWith('typed', 'userRequestID');
  });
});