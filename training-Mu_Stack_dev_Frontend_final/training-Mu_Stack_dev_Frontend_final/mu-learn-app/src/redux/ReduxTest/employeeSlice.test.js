import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import employeeReducer, {
  fetchEmployees,
  fetchRoles,
  updateEmployeeStatus,
  updateEmployeeRole,
  clearEmployeeState,
  clearPageCache,
  setRoleFilter,
  setStatusFilter,
  setSearchResults,
  setCurrentPage,
  setPageSize,
  clearCache,
  clearFilters,
  selectHasRolesLoaded
} from '../employeeSlice'; // Adjust the path as needed
import employeeService from '../../Components/AdminComponents/ViewAllEmployee/ViewAllEmployeeAPIcalls';

// Mock the employeeService
vi.mock('../../Components/AdminComponents/ViewAllEmployee/ViewAllEmployeeAPIcalls', () => ({
  default: {
    getEmployees: vi.fn(),
    getRoles: vi.fn(),
    updateEmployeeStatus: vi.fn(),
    updateEmployeeRole: vi.fn()
  }
}));

// Test store factory
const createTestStore = (preloadedState = {}) => {
  return configureStore({
    reducer: {
      employees: employeeReducer,
      auth: (state = preloadedState.auth || { user: { sessionID: 'test-session-id', userID: 123 } }) => state
    },
    preloadedState
  });
};

describe('Employee Slice', () => {
  let store;
  
  beforeEach(() => {
    store = createTestStore();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  // Test initial state
  describe('Initial State', () => {
    it('should have the correct initial state', () => {
      const state = store.getState().employees;
      expect(state).toEqual({
        employees: [],
        filteredEmployees: [],
        roles: [],
        loading: false,
        error: null,
        totalCount: 0,
        currentPage: 1,
        totalPages: 1,
        pageSize: 10,
        roleFilter: 'all',
        statusFilter: 'all',
        searchTerm: '',
        dataCache: {},
        rolesLoaded: false
      });
    });
  });

  // Test regular action creators
  describe('Regular Actions', () => {
    it('should handle setRoleFilter', () => {
      store.dispatch(setRoleFilter('admin'));
      const state = store.getState().employees;
      expect(state.roleFilter).toBe('admin');
      expect(state.currentPage).toBe(1);
    });

    it('should handle setStatusFilter', () => {
      store.dispatch(setStatusFilter('active'));
      const state = store.getState().employees;
      expect(state.statusFilter).toBe('active');
      expect(state.currentPage).toBe(1);
    });

    it('should handle setSearchResults', () => {
      store.dispatch(setSearchResults('john'));
      const state = store.getState().employees;
      expect(state.searchTerm).toBe('john');
      expect(state.currentPage).toBe(1);
    });

    it('should handle setCurrentPage', () => {
      store.dispatch(setCurrentPage(5));
      const state = store.getState().employees;
      expect(state.currentPage).toBe(5);
    });

    it('should handle setPageSize', () => {
      store.dispatch(setPageSize(25));
      const state = store.getState().employees;
      expect(state.pageSize).toBe(25);
      expect(state.currentPage).toBe(1);
      expect(state.dataCache).toEqual({});
    });

    it('should handle clearCache', () => {
      // Setup cache first
      store = createTestStore({
        employees: {
          ...store.getState().employees,
          dataCache: { 'test-key': { data: 'test' } }
        }
      });
      
      store.dispatch(clearCache());
      const state = store.getState().employees;
      expect(state.dataCache).toEqual({});
    });

    it('should handle clearFilters', () => {
      // Setup filters first
      store.dispatch(setRoleFilter('admin'));
      store.dispatch(setStatusFilter('inactive'));
      store.dispatch(setSearchResults('test'));
      store.dispatch(setCurrentPage(3));
      
      store.dispatch(clearFilters());
      const state = store.getState().employees;
      expect(state.roleFilter).toBe('all');
      expect(state.statusFilter).toBe('all');
      expect(state.searchTerm).toBe('');
      expect(state.currentPage).toBe(1);
    });

    it('should handle clearEmployeeState', () => {
      // Setup state first
      store.dispatch(setRoleFilter('admin'));
      store.dispatch(setStatusFilter('inactive'));
      
      store.dispatch(clearEmployeeState());
      const state = store.getState().employees;
      expect(state).toEqual({
        employees: [],
        filteredEmployees: [],
        roles: [],
        loading: false,
        error: null,
        totalCount: 0,
        currentPage: 1,
        totalPages: 1,
        pageSize: 10,
        roleFilter: 'all',
        statusFilter: 'all',
        searchTerm: '',
        dataCache: {},
        rolesLoaded: false
      });
    });

    it('should handle clearPageCache', () => {
      // Setup cache first
      store = createTestStore({
        employees: {
          ...store.getState().employees,
          dataCache: { 'test-key': { data: 'test' } }
        }
      });
      
      store.dispatch(clearPageCache());
      const state = store.getState().employees;
      expect(state.dataCache).toEqual({});
    });
  });

  // Test selectors
  describe('Selectors', () => {
    it('should select hasRolesLoaded correctly when roles are not loaded', () => {
      const state = store.getState();
      const hasLoaded = selectHasRolesLoaded(state);
      expect(hasLoaded).toBe(false);
    });

    it('should select hasRolesLoaded correctly when roles are loaded', () => {
      store = createTestStore({
        employees: {
          ...store.getState().employees,
          roles: [{ id: 1, name: 'Admin' }],
          rolesLoaded: true
        }
      });
      
      const state = store.getState();
      const hasLoaded = selectHasRolesLoaded(state);
      expect(hasLoaded).toBe(true);
    });

    it('should select hasRolesLoaded as false when rolesLoaded is true but roles are empty', () => {
      store = createTestStore({
        employees: {
          ...store.getState().employees,
          roles: [],
          rolesLoaded: true
        }
      });
      
      const state = store.getState();
      const hasLoaded = selectHasRolesLoaded(state);
      expect(hasLoaded).toBe(false);
    });
  });

  // Test async thunks
  describe('Async Thunks', () => {
    // Test fetchRoles
    describe('fetchRoles', () => {
      it('should fetch roles successfully', async () => {
        const mockRoles = [
          { id: 1, name: 'Admin' },
          { id: 2, name: 'User' }
        ];
        
        employeeService.getRoles.mockResolvedValue(mockRoles);
        
        await store.dispatch(fetchRoles());
        
        const state = store.getState().employees;
        expect(employeeService.getRoles).toHaveBeenCalledWith('test-session-id');
        expect(state.roles).toEqual(mockRoles);
        expect(state.rolesLoaded).toBe(true);
        expect(state.error).toBe(null);
      });

      it('should handle error when fetching roles', async () => {
        const errorMessage = 'Failed to fetch roles';
        employeeService.getRoles.mockRejectedValue(new Error(errorMessage));
        
        await store.dispatch(fetchRoles());
        
        const state = store.getState().employees;
        expect(state.error).toBe(errorMessage);
        expect(state.rolesLoaded).toBe(false);
      });

      it('should use cached roles when already loaded', async () => {
        const mockRoles = [
          { id: 1, name: 'Admin' },
          { id: 2, name: 'User' }
        ];
        
        store = createTestStore({
          employees: {
            ...store.getState().employees,
            roles: mockRoles,
            rolesLoaded: true
          }
        });
        
        await store.dispatch(fetchRoles());
        
        expect(employeeService.getRoles).not.toHaveBeenCalled();
        const state = store.getState().employees;
        expect(state.roles).toEqual(mockRoles);
      });

      it('should reject when no session ID is available', async () => {
        store = createTestStore({
          auth: { user: { sessionID: null, userID: 123 } }
        });
        
        await store.dispatch(fetchRoles());
        
        const state = store.getState().employees;
        expect(state.error).toBe('Authentication required to fetch roles');
        expect(employeeService.getRoles).not.toHaveBeenCalled();
      });
    });

    // Test fetchEmployees
    describe('fetchEmployees', () => {
      const mockEmployeesResponse = {
        employees: [
          { userID: 1, firstName: 'John', lastName: 'Doe', isActive: true },
          { userID: 2, firstName: 'Jane', lastName: 'Smith', isActive: false }
        ],
        totalCount: 2,
        currentPage: 1,
        totalPages: 1,
        pageSize: 10
      };

      it('should fetch employees successfully with default params', async () => {
        employeeService.getEmployees.mockResolvedValue(mockEmployeesResponse);
        
        await store.dispatch(fetchEmployees());
        
        const state = store.getState().employees;
        expect(employeeService.getEmployees).toHaveBeenCalledWith(
          {
            page: 1,
            limit: 10,
            roleFilter: 'all',
            statusFilter: 'all',
            searchParams: undefined
          },
          'test-session-id'
        );
        expect(state.employees).toEqual(mockEmployeesResponse.employees);
        expect(state.totalCount).toBe(2);
        expect(state.loading).toBe(false);
        expect(state.error).toBe(null);
      });

      it('should fetch employees with custom params', async () => {
        employeeService.getEmployees.mockResolvedValue({
          ...mockEmployeesResponse,
          currentPage: 2,
          roleFilter: 'admin'
        });
        
        await store.dispatch(fetchEmployees({ page: 2, roleFilter: 'admin' }));
        
        expect(employeeService.getEmployees).toHaveBeenCalledWith(
          {
            page: 2,
            limit: 10,
            roleFilter: 'admin',
            statusFilter: 'all',
            searchParams: undefined
          },
          'test-session-id'
        );
      });

      it('should handle error when fetching employees', async () => {
        const errorMessage = 'Failed to fetch employees';
        employeeService.getEmployees.mockRejectedValue(new Error(errorMessage));
        
        await store.dispatch(fetchEmployees());
        
        const state = store.getState().employees;
        expect(state.loading).toBe(false);
        expect(state.error).toBe(errorMessage);
      });

      it('should use cached data when available', async () => {
        // First fetch to cache data
        employeeService.getEmployees.mockResolvedValue(mockEmployeesResponse);
        await store.dispatch(fetchEmployees());
        
        // Clear the mock to verify it's not called again
        employeeService.getEmployees.mockClear();
        
        // Second fetch should use cache
        await store.dispatch(fetchEmployees());
        
        expect(employeeService.getEmployees).not.toHaveBeenCalled();
        
        const state = store.getState().employees;
        expect(state.employees).toEqual(mockEmployeesResponse.employees);
      });

      it('should reject when no session ID is available', async () => {
        store = createTestStore({
          auth: { user: { sessionID: null, userID: 123 } }
        });
        
        await store.dispatch(fetchEmployees());
        
        const state = store.getState().employees;
        expect(state.error).toBe('Authentication required to fetch employees');
        expect(employeeService.getEmployees).not.toHaveBeenCalled();
      });

      it('should handle search params correctly', async () => {
        const searchParams = { type: 'name', term: 'John' };
        
        employeeService.getEmployees.mockResolvedValue(mockEmployeesResponse);
        
        await store.dispatch(fetchEmployees({ searchParams }));
        
        expect(employeeService.getEmployees).toHaveBeenCalledWith(
          {
            page: 1,
            limit: 10,
            roleFilter: 'all',
            statusFilter: 'all',
            searchParams
          },
          'test-session-id'
        );
      });
    });

    // Test updateEmployeeStatus
    describe('updateEmployeeStatus', () => {
      const mockEmployee = { userID: 1, firstName: 'John', lastName: 'Doe', isActive: true };
      
      it('should update employee status successfully when deactivating', async () => {
        employeeService.updateEmployeeStatus.mockResolvedValue({ success: true });
        
        // Mock fetchEmployees to avoid actual API call
        const mockFetchEmployees = vi.fn().mockResolvedValue({});
        const originalDispatch = store.dispatch;
        store.dispatch = vi.fn(action => {
          if (action.type === fetchEmployees.pending.type) {
            return mockFetchEmployees();
          }
          return originalDispatch(action);
        });
        
        await store.dispatch(updateEmployeeStatus({ 
          employee: mockEmployee, 
          comment: 'Test comment' 
        }));
        
        expect(employeeService.updateEmployeeStatus).toHaveBeenCalledWith(
          {
            userID: 1,
            comments: 'Test comment'
          },
          'test-session-id'
        );
        
        // Verify that fetchEmployees was called
        expect(mockFetchEmployees).toHaveBeenCalled();
        
        const state = store.getState().employees;
        expect(state.loading).toBe(false);
        expect(state.error).toBe(null);
        expect(state.dataCache).toEqual({});
        
        // Restore original dispatch
        store.dispatch = originalDispatch;
      });

      it('should update employee status successfully when activating', async () => {
        const inactiveEmployee = { ...mockEmployee, isActive: false };
        
        employeeService.updateEmployeeStatus.mockResolvedValue({ success: true });
        
        // Mock fetchEmployees to avoid actual API call
        const mockFetchEmployees = vi.fn().mockResolvedValue({});
        const originalDispatch = store.dispatch;
        store.dispatch = vi.fn(action => {
          if (action.type === fetchEmployees.pending.type) {
            return mockFetchEmployees();
          }
          return originalDispatch(action);
        });
        
        await store.dispatch(updateEmployeeStatus({ 
          employee: inactiveEmployee, 
          comment: '' // No comment needed for activation
        }));
        
        expect(employeeService.updateEmployeeStatus).toHaveBeenCalledWith(
          {
            userID: 1
          },
          'test-session-id'
        );
        
        // Restore original dispatch
        store.dispatch = originalDispatch;
      });

      it('should reject when no comment is provided for deactivation', async () => {
        const result = await store.dispatch(updateEmployeeStatus({
          employee: mockEmployee,
          comment: ''
        }));
        
        expect(result.payload).toBe('Comment is required when deactivating an employee');
        expect(employeeService.updateEmployeeStatus).not.toHaveBeenCalled();
        
        const state = store.getState().employees;
        expect(state.loading).toBe(false);
        expect(state.error).toBe('Comment is required when deactivating an employee');
      });

      it('should reject when no session ID is available', async () => {
        store = createTestStore({
          auth: { user: { sessionID: null, userID: 123 } }
        });
        
        await store.dispatch(updateEmployeeStatus({
          employee: mockEmployee,
          comment: 'Test comment'
        }));
        
        const state = store.getState().employees;
        expect(state.error).toBe('Authentication required to update status');
        expect(employeeService.updateEmployeeStatus).not.toHaveBeenCalled();
      });

      it('should handle error when updating status', async () => {
        const errorMessage = 'Failed to update status';
        employeeService.updateEmployeeStatus.mockRejectedValue(new Error(errorMessage));
        
        await store.dispatch(updateEmployeeStatus({
          employee: mockEmployee,
          comment: 'Test comment'
        }));
        
        const state = store.getState().employees;
        expect(state.loading).toBe(false);
        expect(state.error).toBe(errorMessage);
      });

      it('should update local state when statusFilter is "all"', async () => {
        // Setup initial state with employees
        store = createTestStore({
          employees: {
            ...store.getState().employees,
            employees: [mockEmployee],
            filteredEmployees: [mockEmployee],
            statusFilter: 'all'
          }
        });
        
        employeeService.updateEmployeeStatus.mockResolvedValue({ success: true });
        
        // Mock fetchEmployees to avoid actual API call
        const mockFetchEmployees = vi.fn().mockResolvedValue({});
        const originalDispatch = store.dispatch;
        store.dispatch = vi.fn(action => {
          if (action.type === fetchEmployees.pending.type) {
            return mockFetchEmployees();
          }
          return originalDispatch(action);
        });
        
        await store.dispatch(updateEmployeeStatus({
          employee: mockEmployee,
          comment: 'Test comment'
        }));
        
        // Restore original dispatch
        store.dispatch = originalDispatch;
        
        const state = store.getState().employees;
        expect(state.employees[0].isActive).toBe(false);
      });
    });

    // Test updateEmployeeRole
    describe('updateEmployeeRole', () => {
      const mockEmployee = { userID: 1, firstName: 'John', lastName: 'Doe', roleID: 2 };
      
      it('should update employee role successfully', async () => {
        employeeService.updateEmployeeRole.mockResolvedValue({ success: true });
        
        // Mock fetchEmployees to avoid actual API call
        const mockFetchEmployees = vi.fn().mockResolvedValue({});
        const originalDispatch = store.dispatch;
        store.dispatch = vi.fn(action => {
          if (action.type === fetchEmployees.pending.type) {
            return mockFetchEmployees();
          }
          return originalDispatch(action);
        });
        
        await store.dispatch(updateEmployeeRole({ 
          employee: mockEmployee, 
          roleID: 3 
        }));
        
        expect(employeeService.updateEmployeeRole).toHaveBeenCalledWith(
          1, // userID
          3, // new roleID
          123, // updatedBy
          'test-session-id'
        );
        
        // Verify that fetchEmployees was called
        expect(mockFetchEmployees).toHaveBeenCalled();
        
        const state = store.getState().employees;
        expect(state.loading).toBe(false);
        expect(state.error).toBe(null);
        expect(state.dataCache).toEqual({});
        
        // Restore original dispatch
        store.dispatch = originalDispatch;
      });

      it('should reject when no userID is provided', async () => {
        const employeeWithoutID = { firstName: 'John', lastName: 'Doe', roleID: 2 };
        
        const result = await store.dispatch(updateEmployeeRole({
          employee: employeeWithoutID,
          roleID: 3
        }));
        
        expect(result.payload).toBe('Missing userID in employee data');
        expect(employeeService.updateEmployeeRole).not.toHaveBeenCalled();
        
        const state = store.getState().employees;
        expect(state.loading).toBe(false);
        expect(state.error).toBe('Missing userID in employee data');
      });

      it('should reject when no session ID is available', async () => {
        store = createTestStore({
          auth: { user: { sessionID: null, userID: 123 } }
        });
        
        await store.dispatch(updateEmployeeRole({
          employee: mockEmployee,
          roleID: 3
        }));
        
        const state = store.getState().employees;
        expect(state.error).toBe('Authentication required to update role');
        expect(employeeService.updateEmployeeRole).not.toHaveBeenCalled();
      });

      it('should handle error when updating role', async () => {
        const errorMessage = 'Failed to update role';
        employeeService.updateEmployeeRole.mockRejectedValue(new Error(errorMessage));
        
        await store.dispatch(updateEmployeeRole({
          employee: mockEmployee,
          roleID: 3
        }));
        
        const state = store.getState().employees;
        expect(state.loading).toBe(false);
        expect(state.error).toBe(errorMessage);
      });
    });
  });

  // Test cache behavior
  describe('Cache Behavior', () => {
    it('should generate correct cache keys', async () => {
      const mockEmployeesResponse = {
        employees: [{ userID: 1, firstName: 'John' }],
        totalCount: 1,
        currentPage: 2,
        totalPages: 5,
        pageSize: 10
      };
      
      employeeService.getEmployees.mockResolvedValue(mockEmployeesResponse);
      
      // First fetch with specific params
      await store.dispatch(fetchEmployees({
        page: 2,
        limit: 10,
        roleFilter: 'admin',
        statusFilter: 'active',
        searchParams: { type: 'name', term: 'John' }
      }));
      
      // Check if cache has the expected key
      const state = store.getState().employees;
      const expectedCacheKey = 'page2_limit10_roleadmin_statusactive_search_name_John';
      
      expect(Object.keys(state.dataCache).length).toBe(1);
      expect(Object.keys(state.dataCache)[0]).toContain('page2_limit10_roleadmin_statusactive_search_name_John');
    });

    it('should clear cache when page size changes', () => {
      // Setup cache first
      store = createTestStore({
        employees: {
          ...store.getState().employees,
          dataCache: { 'test-key': { data: 'test' } }
        }
      });
      
      store.dispatch(setPageSize(25));
      
      const state = store.getState().employees;
      expect(state.dataCache).toEqual({});
    });

    it('should clear cache when employee status is updated', async () => {
      // Setup cache first
      store = createTestStore({
        employees: {
          ...store.getState().employees,
          dataCache: { 'test-key': { data: 'test' } }
        }
      });
      
      employeeService.updateEmployeeStatus.mockResolvedValue({ success: true });
      
      // Mock fetchEmployees to avoid actual API call
      const mockFetchEmployees = vi.fn().mockResolvedValue({});
      const originalDispatch = store.dispatch;
      store.dispatch = vi.fn(action => {
        if (action.type === fetchEmployees.pending.type) {
          return mockFetchEmployees();
        }
        return originalDispatch(action);
      });
      
      await store.dispatch(updateEmployeeStatus({
        employee: { userID: 1, isActive: true },
        comment: 'Test comment'
      }));
      
      // Restore original dispatch
      store.dispatch = originalDispatch;
      
      const state = store.getState().employees;
      expect(state.dataCache).toEqual({});
    });
  });

  // Test for edge cases
  describe('Edge Cases', () => {
    it('should handle undefined params in fetchEmployees', async () => {
      employeeService.getEmployees.mockResolvedValue({
        employees: [],
        totalCount: 0,
        currentPage: 1,
        totalPages: 1,
        pageSize: 10
      });
      
      await store.dispatch(fetchEmployees(undefined));
      
      expect(employeeService.getEmployees).toHaveBeenCalledWith(
        {
          page: 1,
          limit: 10,
          roleFilter: 'all',
          statusFilter: 'all',
          searchParams: undefined
        },
        'test-session-id'
      );
    });

    it('should handle empty array response from getEmployees', async () => {
      employeeService.getEmployees.mockResolvedValue({
        employees: [],
        totalCount: 0,
        currentPage: 1,
        totalPages: 0,
        pageSize: 10
      });
      
      await store.dispatch(fetchEmployees());
      
      const state = store.getState().employees;
      expect(state.employees).toEqual([]);
      expect(state.totalCount).toBe(0);
      expect(state.totalPages).toBe(0);
    });

    it('should handle null response from getEmployees', async () => {
      employeeService.getEmployees.mockResolvedValue(null);
      
      await store.dispatch(fetchEmployees());
      
      const state = store.getState().employees;
      expect(state.employees).toEqual([]);
      expect(state.totalCount).toBe(0);
    });

    it('should handle missing properties in getEmployees response', async () => {
      employeeService.getEmployees.mockResolvedValue({
        // Missing employees array, totalCount, etc.
      });
      
      await store.dispatch(fetchEmployees());
      
      const state = store.getState().employees;
      expect(state.employees).toEqual([]);
      expect(state.totalCount).toBe(0);
      expect(state.currentPage).toBe(1);
      expect(state.totalPages).toBe(1);
      expect(state.pageSize).toBe(10);
    });
  });
});