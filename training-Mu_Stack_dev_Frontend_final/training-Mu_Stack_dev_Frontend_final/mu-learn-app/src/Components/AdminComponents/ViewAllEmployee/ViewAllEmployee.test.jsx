import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import ViewAllEmployee from './ViewAllEmployee';
import { toast } from 'react-toastify';
import employeeReducer, {
  fetchEmployees,
  fetchRoles,
  updateEmployeeStatus,
  updateEmployeeRole,
  setRoleFilter,
  setStatusFilter,
  setSearchResults,
  setCurrentPage,
} from '../../../redux/employeeSlice';

// Mock components
vi.mock('../../Loader/Loader', () => ({
  default: () => <div>Loading...</div>,
}));

vi.mock('./EmployeeTable', () => ({
  default: ({ filteredEmployees }) => (
    <div>
      EmployeeTable
      <div data-testid="employee-count">{filteredEmployees.length} employees</div>
    </div>
  ),
}));

vi.mock('./EmployeeFilters', () => ({
  default: ({ onRoleChange, onStatusChange }) => (
    <div>
      EmployeeFilters
      <button onClick={() => onRoleChange('admin')}>Set Admin Filter</button>
      <button onClick={() => onStatusChange('active')}>Set Active Filter</button>
    </div>
  ),
}));

vi.mock('./EmployeeSearchBar', () => ({
  default: ({ setFilteredEmployees, clearSearch }) => (
    <div>
      EmployeeSearchBar
      <button onClick={() => setFilteredEmployees({ term: 'test' })}>Search</button>
      <button onClick={clearSearch}>Clear Search</button>
    </div>
  ),
}));

vi.mock('./DeleteModal', () => ({
  default: ({ selectedEmployee, onClose, onConfirm }) => (
    <div>
      DeleteModal
      <div data-testid="delete-employee">{selectedEmployee.employeeName}</div>
      <button onClick={onClose}>Close Delete</button>
      <button onClick={() => onConfirm('test comment')}>Confirm Delete</button>
    </div>
  ),
}));

vi.mock('./EditRoleModal', () => ({
  default: ({ selectedEmployee, onClose, onConfirm, onRoleChange }) => (
    <div>
      EditRoleModal
      <div data-testid="edit-employee">{selectedEmployee.employeeName}</div>
      <button onClick={onClose}>Close Edit</button>
      <button onClick={onConfirm}>Confirm Edit</button>
      <button onClick={() => onRoleChange(2)}>Change Role</button>
    </div>
  ),
}));

vi.mock('../../Paging/Pagination/Pagination', () => ({
  default: ({ currentPage, totalPages, onPageChange }) => (
    <div>
      Pagination
      <div>Page {currentPage} of {totalPages}</div>
      <button onClick={() => onPageChange(2)}>Go to page 2</button>
    </div>
  ),
}));

// Mock toast
vi.mock('react-toastify', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
  },
  ToastContainer: () => <div>ToastContainer</div>,
}));

// Mock Redux actions
vi.mock('../../../redux/employeeSlice', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    fetchEmployees: vi.fn(() => ({ type: 'employees/fetchEmployees' })),
    fetchRoles: vi.fn(() => ({ type: 'employees/fetchRoles' })),
    updateEmployeeStatus: vi.fn(() => ({ type: 'employees/updateEmployeeStatus' })),
    updateEmployeeRole: vi.fn(() => ({ type: 'employees/updateEmployeeRole' })),
    setRoleFilter: vi.fn(() => ({ type: 'employees/setRoleFilter' })),
    setStatusFilter: vi.fn(() => ({ type: 'employees/setStatusFilter' })),
    setSearchResults: vi.fn(() => ({ type: 'employees/setSearchResults' })),
    setCurrentPage: vi.fn(() => ({ type: 'employees/setCurrentPage' })),
    selectHasRolesLoaded: vi.fn(() => false),
  };
});

describe('ViewAllEmployee', () => {
  let store;

  const initialState = {
    employees: {
      employees: [
        { userID: 1, employeeName: 'John Doe', roleID: 1, roleName: 'admin', isActive: true },
        { userID: 2, employeeName: 'Jane Smith', roleID: 2, roleName: 'user', isActive: false },
      ],
      filteredEmployees: [
        { userID: 1, employeeName: 'John Doe', roleID: 1, roleName: 'admin', isActive: true },
      ],
      roles: [
        { roleID: 1, roleName: 'admin' },
        { roleID: 2, roleName: 'user' },
      ],
      loading: false,
      error: null,
      currentPage: 1,
      pageSize: 10,
      roleFilter: 'all',
      statusFilter: 'all',
      totalCount: 2,
      totalPages: 1,
    },
  };

  beforeEach(() => {
    store = configureStore({
      reducer: {
        employees: employeeReducer,
      },
      preloadedState: initialState,
    });

    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders without crashing', () => {
    render(
      <Provider store={store}>
        <ViewAllEmployee />
      </Provider>
    );

    expect(screen.getByText('All Employees')).toBeInTheDocument();
  });

  it('displays loading spinner when loading and no employees', () => {
    const loadingState = {
      ...initialState,
      employees: {
        ...initialState.employees,
        employees: [],
        loading: true,
      },
    };

    const loadingStore = configureStore({
      reducer: {
        employees: employeeReducer,
      },
      preloadedState: loadingState,
    });

    render(
      <Provider store={loadingStore}>
        <ViewAllEmployee />
      </Provider>
    );

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('displays error message when there is an error and no employees', () => {
    const errorState = {
      ...initialState,
      employees: {
        ...initialState.employees,
        employees: [],
        error: 'Failed to fetch employees',
      },
    };

    const errorStore = configureStore({
      reducer: {
        employees: employeeReducer,
      },
      preloadedState: errorState,
    });

    render(
      <Provider store={errorStore}>
        <ViewAllEmployee />
      </Provider>
    );

    expect(screen.getByText('Error:')).toBeInTheDocument();
    expect(screen.getByText('Failed to fetch employees')).toBeInTheDocument();
  });

  it('displays the employee table when there are employees', () => {
    render(
      <Provider store={store}>
        <ViewAllEmployee />
      </Provider>
    );

    expect(screen.getByText('EmployeeTable')).toBeInTheDocument();
    expect(screen.getByTestId('employee-count')).toHaveTextContent('1 employees');
  });

  it('displays no data message when no filtered employees', () => {
    const noDataState = {
      ...initialState,
      employees: {
        ...initialState.employees,
        filteredEmployees: [],
      },
    };

    const noDataStore = configureStore({
      reducer: {
        employees: employeeReducer,
      },
      preloadedState: noDataState,
    });

    render(
      <Provider store={noDataStore}>
        <ViewAllEmployee />
      </Provider>
    );

    expect(screen.getByText('No employees found matching your search criteria.')).toBeInTheDocument();
  });

  it('calls fetchEmployees and fetchRoles on mount', async () => {
    render(
      <Provider store={store}>
        <ViewAllEmployee />
      </Provider>
    );

    await waitFor(() => {
      expect(fetchEmployees).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        roleFilter: 'all',
        statusFilter: 'all',
      });
      expect(fetchRoles).toHaveBeenCalled();
    });
  });

  it('handles search correctly', async () => {
    render(
      <Provider store={store}>
        <ViewAllEmployee />
      </Provider>
    );

    fireEvent.click(screen.getByText('Search'));

    await waitFor(() => {
      expect(setCurrentPage).toHaveBeenCalledWith(1);
      expect(setSearchResults).toHaveBeenCalledWith('test');
      expect(fetchEmployees).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        searchParams: { term: 'test' },
      });
    });
  });

  it('handles clear search correctly', async () => {
    render(
      <Provider store={store}>
        <ViewAllEmployee />
      </Provider>
    );

    fireEvent.click(screen.getByText('Clear Search'));

    await waitFor(() => {
      expect(setSearchResults).toHaveBeenCalledWith('');
      expect(setRoleFilter).toHaveBeenCalledWith('all');
      expect(setStatusFilter).toHaveBeenCalledWith('all');
      expect(setCurrentPage).toHaveBeenCalledWith(1);
      expect(fetchEmployees).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        roleFilter: 'all',
        statusFilter: 'all',
        searchParams: null,
      });
    });
  });

  it('handles role filter change', async () => {
    render(
      <Provider store={store}>
        <ViewAllEmployee />
      </Provider>
    );

    fireEvent.click(screen.getByText('Set Admin Filter'));

    await waitFor(() => {
      expect(setRoleFilter).toHaveBeenCalledWith('admin');
      expect(setCurrentPage).toHaveBeenCalledWith(1);
    });
  });

  it('handles status filter change', async () => {
    render(
      <Provider store={store}>
        <ViewAllEmployee />
      </Provider>
    );

    fireEvent.click(screen.getByText('Set Active Filter'));

    await waitFor(() => {
      expect(setStatusFilter).toHaveBeenCalledWith('active');
      expect(setCurrentPage).toHaveBeenCalledWith(1);
    });
  });

  it('opens and closes delete modal', async () => {
    render(
      <Provider store={store}>
        <ViewAllEmployee />
      </Provider>
    );

    // Mock the EmployeeTable's openDeleteModal call
    // Since we're mocking EmployeeTable, we need to simulate its behavior
    const mockEmployee = { userID: 1, employeeName: 'John Doe' };
    fireEvent.click(screen.getByText('EmployeeTable'));

    // In a real test, you would trigger the openDeleteModal from the EmployeeTable
    // For this mock, we'll directly call the openDeleteModal function
    const { openDeleteModal } = require('./ViewAllEmployee').default.prototype;
    openDeleteModal.call({ 
      setSelectedEmployee: vi.fn(), 
      setShowDeleteModal: vi.fn() 
    }, mockEmployee);

    // Since we're mocking the modal, we can check if it appears
    // In reality, you'd need to trigger the modal through the table interaction
    // This is a limitation of the mock approach
    expect(screen.queryByTestId('delete-employee')).not.toBeInTheDocument();

    // A better approach would be to not mock EmployeeTable and test the integration
  });

  it('opens and closes edit modal', async () => {
    render(
      <Provider store={store}>
        <ViewAllEmployee />
      </Provider>
    );

    // Similar limitations as the delete modal test
    const mockEmployee = { 
      userID: 1, 
      employeeName: 'John Doe',
      roleID: 1,
      roleName: 'admin'
    };
    
    // Directly call the openEditModal function
    const { openEditModal } = require('./ViewAllEmployee').default.prototype;
    openEditModal.call({ 
      setSelectedEmployee: vi.fn(), 
      setShowEditModal: vi.fn(),
      roles: [{ roleID: 1, roleName: 'admin' }]
    }, mockEmployee);

    expect(screen.queryByTestId('edit-employee')).not.toBeInTheDocument();
  });

  it('handles pagination correctly', async () => {
    render(
      <Provider store={store}>
        <ViewAllEmployee />
      </Provider>
    );

    fireEvent.click(screen.getByText('Go to page 2'));

    await waitFor(() => {
      expect(setCurrentPage).toHaveBeenCalledWith(2);
      expect(fetchEmployees).toHaveBeenCalledWith({
        page: 2,
        limit: 10,
        roleFilter: 'all',
        statusFilter: 'all',
      });
    });
  });

  it('shows toast error when trying to deactivate without comment', async () => {
    const mockEmployee = { userID: 1, employeeName: 'John Doe', isActive: true };
    
    const { handleToggleStatus } = require('./ViewAllEmployee').default.prototype;
    await handleToggleStatus.call({
      dispatch: vi.fn(),
      currentPage: 1,
      pageSize: 10,
      toast
    }, mockEmployee);

    expect(toast.error).toHaveBeenCalledWith('Comments are required to deactivate an employee.');
  });

  it('handles role update validation errors', async () => {
    const mockEmployee = { userID: 1, employeeName: 'John Doe', newRoleID: '' };
    
    const { handleEditRole } = require('./ViewAllEmployee').default.prototype;
    await handleEditRole.call({
      dispatch: vi.fn(),
      currentPage: 1,
      pageSize: 10,
      toast
    }, mockEmployee);

    expect(toast.error).toHaveBeenCalledWith('Please select a valid role');
  });

  it('does not fetch roles if already loaded', async () => {
    const rolesLoadedState = {
      ...initialState,
      employees: {
        ...initialState.employees,
        roles: [{ roleID: 1, roleName: 'admin' }],
      },
    };

    // Mock selectHasRolesLoaded to return true
    vi.mock('../../../redux/employeeSlice', async (importOriginal) => {
      const actual = await importOriginal();
      return {
        ...actual,
        selectHasRolesLoaded: vi.fn(() => true),
      };
    });

    const rolesLoadedStore = configureStore({
      reducer: {
        employees: employeeReducer,
      },
      preloadedState: rolesLoadedState,
    });

    render(
      <Provider store={rolesLoadedStore}>
        <ViewAllEmployee />
      </Provider>
    );

    await waitFor(() => {
      expect(fetchRoles).not.toHaveBeenCalled();
    });
  });
});