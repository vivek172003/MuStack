import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import RequestsTable from './RequestsTable';
import '@testing-library/jest-dom';

// Mock the assets import
vi.mock('../../../assets/AssetsImport', () => ({
  FaTimes: () => <span data-testid="mock-times-icon">✕</span>,
  FaCheck: () => <span data-testid="mock-check-icon">✓</span>,
}));

// Mock the CustomDropdown component
vi.mock('./DropDown', () => ({
  default: ({ options, value, onChange, placeholder, disabled }) => (
    <select
      data-testid="mock-dropdown"
      value={value}
      onChange={onChange}
      disabled={disabled}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  ),
}));

describe('RequestsTable Component', () => {
  const mockRequests = [
    {
      userRequestID: 1,
      username: 'testuser1',
      email: 'test1@example.com',
      description: 'Access request 1',
      createdDate: '2023-05-01T10:00:00Z',
      status: 'Pending'
    },
    {
      userRequestID: 2,
      username: 'testuser2',
      email: 'test2@example.com',
      description: 'Access request 2',
      createdDate: '2023-05-02T11:00:00Z',
      status: 'Pending'
    }
  ];

  const mockRoles = [
    { roleID: 1, roleName: 'Admin' },
    { roleID: 2, roleName: 'User' },
    { roleID: 3, roleName: 'Viewer' }
  ];

  const mockColumns = [
    { key: 'userRequestID', header: 'ID' },
    { key: 'username', header: 'Username' },
    { key: 'email', header: 'Email' },
    { key: 'description', header: 'Description' },
    { key: 'createdDate', header: 'Created Date' },
    { key: 'status', header: 'Status' },
    { key: 'roleSelector', header: 'Role' },
    { key: 'actions', header: 'Actions' }
  ];

  const defaultProps = {
    requests: mockRequests,
    roles: mockRoles,
    selectedRoles: { 1: 'Admin' },
    handleRoleChange: vi.fn(),
    handleApprove: vi.fn(),
    openDeclineModal: vi.fn(),
    columns: mockColumns
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the component correctly with default props', () => {
    render(<RequestsTable {...defaultProps} />);
    
    // Check table headers
    mockColumns.forEach(col => {
      expect(screen.getByText(col.header)).toBeInTheDocument();
    });
    
    // Check rows
    expect(screen.getByText('testuser1')).toBeInTheDocument();
    expect(screen.getByText('testuser2')).toBeInTheDocument();
  });

  it('renders "No requests found" when requests array is empty', () => {
    render(<RequestsTable {...defaultProps} requests={[]} />);
    expect(screen.getByText('No requests found')).toBeInTheDocument();
  });

  it('renders "Loading..." when loading prop is true', () => {
    render(<RequestsTable {...defaultProps} requests={[]} loading={true} />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('displays custom title when provided', () => {
    render(<RequestsTable {...defaultProps} title="Access Requests" requests={[]} />);
    expect(screen.getByText('No access requests found')).toBeInTheDocument();
  });

  it('renders dropdown with correct options', () => {
    render(<RequestsTable {...defaultProps} />);
    
    const dropdowns = screen.getAllByTestId('mock-dropdown');
    expect(dropdowns.length).toBe(mockRequests.length);
    
    // Check the first dropdown has the correct value
    expect(dropdowns[0]).toHaveValue('Admin');
  });

  it('calls handleRoleChange when dropdown value changes', () => {
    render(<RequestsTable {...defaultProps} />);
    
    const dropdown = screen.getAllByTestId('mock-dropdown')[0];
    fireEvent.change(dropdown, { target: { value: 'User' } });
    
    expect(defaultProps.handleRoleChange).toHaveBeenCalledWith(1, 'User');
  });

  it('calls handleApprove when approve button is clicked', () => {
    render(<RequestsTable {...defaultProps} />);
    
    const firstRowButtons = screen.getAllByTestId('mock-check-icon');
    fireEvent.click(firstRowButtons[0].closest('button'));
    
    expect(defaultProps.handleApprove).toHaveBeenCalledWith(1);
  });

  it('calls openDeclineModal when decline button is clicked', () => {
    render(<RequestsTable {...defaultProps} />);
    
    const firstRowButtons = screen.getAllByTestId('mock-times-icon');
    fireEvent.click(firstRowButtons[0].closest('button'));
    
    expect(defaultProps.openDeclineModal).toHaveBeenCalledWith(1);
  });

  it('disables buttons and dropdown when request is being processed', () => {
    render(<RequestsTable {...defaultProps} processingRequestIds={[1]} />);
    
    const dropdowns = screen.getAllByTestId('mock-dropdown');
    expect(dropdowns[0]).toBeDisabled();
    
    const buttons = within(screen.getAllByRole('row')[1]).getAllByRole('button');
    buttons.forEach(button => {
      expect(button).toBeDisabled();
      expect(button).toHaveClass('opacity-50');
    });
  });

  it('handles non-array requests safely', () => {
    // @ts-ignore - Intentionally passing wrong type for test
    render(<RequestsTable {...defaultProps} requests={null} />);
    expect(screen.getByText('No requests found')).toBeInTheDocument();
  });

  it('formats date correctly', () => {
    render(<RequestsTable {...defaultProps} />);
    
    // This will depend on the locale of the test environment
    // The exact format might differ, so we'll check that the date was transformed
    const dateCell = screen.getByText(/\d{1,2}\/\d{1,2}\/\d{4}/);
    expect(dateCell).toBeInTheDocument();
  });

  it('handles invalid dates gracefully', () => {
    const requestsWithInvalidDate = [
      {
        ...mockRequests[0],
        createdDate: 'invalid-date'
      }
    ];
    
    render(<RequestsTable {...defaultProps} requests={requestsWithInvalidDate} />);
    expect(screen.getByText('Invalid Date')).toBeInTheDocument();
  });

  it('displays N/A for missing data', () => {
    const requestsWithMissingData = [
      {
        userRequestID: 3,
        username: 'testuser3',
        // Missing email field
        createdDate: '2023-05-03T12:00:00Z',
      }
    ];
    
    render(<RequestsTable {...defaultProps} requests={requestsWithMissingData} />);
    
    // Since we're missing the email field, it should show N/A
    expect(screen.getByText('N/A')).toBeInTheDocument();
  });

  it('does not render actions in declined view', () => {
    render(<RequestsTable {...defaultProps} isDeclinedView={true} />);
    
    // Buttons should not be visible in declined view
    expect(screen.queryAllByTestId('mock-check-icon')).toHaveLength(0);
    expect(screen.queryAllByTestId('mock-times-icon')).toHaveLength(0);
  });

  it('does not render actions when showActions is false', () => {
    render(<RequestsTable {...defaultProps} showActions={false} />);
    
    // Actions should not be visible when showActions is false
    expect(screen.queryAllByTestId('mock-check-icon')).toHaveLength(0);
    expect(screen.queryAllByTestId('mock-times-icon')).toHaveLength(0);
  });

  it('renders only specified columns', () => {
    const limitedColumns = [
      { key: 'username', header: 'Username' },
      { key: 'email', header: 'Email' }
    ];
    
    render(<RequestsTable {...defaultProps} columns={limitedColumns} />);
    
    // Only the specified column headers should be visible
    expect(screen.getByText('Username')).toBeInTheDocument();
    expect(screen.getByText('Email')).toBeInTheDocument();
    expect(screen.queryByText('ID')).not.toBeInTheDocument();
    expect(screen.queryByText('Actions')).not.toBeInTheDocument();
  });
});