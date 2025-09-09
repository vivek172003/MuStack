import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import employeeService from './ViewAllEmployeeAPIcalls';

// Mock axios
vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => ({
      get: vi.fn(),
      patch: vi.fn(),
      interceptors: {
        request: {
          use: vi.fn(),
        },
      },
      defaults: {
        headers: {},
      },
    })),
    get: vi.fn(),
  },
}));

// Mock environment variables
vi.mock('import.meta.env', () => ({
  VITE_API_All_EMPLOYEE: 'http://api.test/employees',
  VITE_API_ROLES: 'http://api.test/roles',
  VITE_API_EMPLOYEE_ROLE: 'http://api.test/employee-role',
}));

// Mock sessionStorage
const mockSessionStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
};
Object.defineProperty(global, 'sessionStorage', {
  value: mockSessionStorage,
});

describe('employeeService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('createApiClient', () => {
    it('creates axios instance with correct headers', () => {
      const apiClient = employeeService.createApiClient();
      expect(axios.create).toHaveBeenCalledWith({
        headers: {
          'Content-Type': 'application/json',
        },
      });
    });

    it('adds authorization header when sessionID exists', () => {
      mockSessionStorage.getItem.mockReturnValue('test-token');
      const apiClient = employeeService.createApiClient();
      const requestInterceptor = axios.create().interceptors.request.use.mock.calls[0][0];
      const config = requestInterceptor({ headers: {} });
      expect(config.headers.Authorization).toBe('Bearer test-token');
    });

    it('handles request interceptor error correctly', async () => {
      const error = new Error('Request failed');
      const requestInterceptor = axios.create().interceptors.request.use.mock.calls[0][1];
      await expect(requestInterceptor(error)).rejects.toThrow('Request failed');
    });
  });

  describe('getEmployeesByRole', () => {
    it('fetches employees by role successfully', async () => {
      const mockResponse = {
        data: {
          responseBody: [{ id: 1, name: 'John' }],
          pagination: {
            totalCount: 10,
            currentPage: 1,
            pageSize: 5,
            totalPages: 2,
          },
        },
      };
      axios.get.mockResolvedValue(mockResponse);

      const result = await employeeService.getEmployeesByRole('admin', 1, 5, 'test-token');

      expect(axios.get).toHaveBeenCalledWith('http://api.test/employees/filter/role/', {
        params: { page: 1, limit: 5 },
        headers: { Authorization: 'Bearer test-token' },
      });
      expect(result).toEqual({
        employees: mockResponse.data.responseBody,
        totalCount: 10,
        currentPage: 1,
        pageSize: 5,
        totalPages: 2,
      });
    });
  });

  describe('getEmployeesByStatus', () => {
    it('fetches employees by status successfully', async () => {
      const mockResponse = {
        data: {
          responseBody: [{ id: 1, name: 'John' }],
          pagination: {
            totalCount: 10,
            currentPage: 1,
            pageSize: 5,
            totalPages: 2,
          },
        },
      };
      axios.get.mockResolvedValue(mockResponse);

      const result = await employeeService.getEmployeesByStatus('active', 1, 5, 'test-token');

      expect(axios.get).toHaveBeenCalledWith('http://api.test/employees/filter/status/active', {
        params: { page: 1, limit: 5 },
        headers: { Authorization: 'Bearer test-token' },
      });
      expect(result).toEqual({
        employees: mockResponse.data.responseBody,
        totalCount: 10,
        currentPage: 1,
        pageSize: 5,
        totalPages: 2,
      });
    });
  });

  describe('searchEmployees', () => {
    it('searches employees by name successfully', async () => {
      const mockResponse = {
        data: {
          responseBody: [{ id: 1, name: 'John' }],
          pagination: {
            totalCount: 10,
            currentPage: 1,
            pageSize: 5,
            totalPages: 2,
          },
        },
      };
      axios.create().get.mockResolvedValue(mockResponse);

      const result = await employeeService.searchEmployees(
        { type: 'name', term: 'John' },
        1,
        5,
        'test-token'
      );

      expect(axios.create().get).toHaveBeenCalledWith('http://api.test/employees/search', {
        params: { name: 'John', page: 1, limit: 5 },
      });
      expect(result).toEqual({
        employees: mockResponse.data.responseBody,
        totalCount: 10,
        currentPage: 1,
        pageSize: 5,
        totalPages: 2,
      });
    });

    it('handles different search types', async () => {
      const searchTypes = [
        { type: 'employeeID', term: '123', param: { employeeID: '123' } },
        { type: 'email', term: 'test@example.com', param: { email: 'test@example.com' } },
        { type: 'role', term: 'admin', param: { role: 'admin' } },
        { type: 'userID', term: '456', param: { userID: 456 } },
      ];

      for (const { type, term, param } of searchTypes) {
        axios.create().get.mockResolvedValue({ data: { responseBody: [], pagination: {} } });
        await employeeService.searchEmployees({ type, term }, 1, 5, 'test-token');
        expect(axios.create().get).toHaveBeenCalledWith('http://api.test/employees/search', {
          params: { ...param, page: 1, limit: 5 },
        });
      }
    });

    it('handles no search results', async () => {
      axios.create().get.mockResolvedValue({ data: null });
      await expect(
        employeeService.searchEmployees({ type: 'name', term: 'John' }, 1, 5, 'test-token')
      ).rejects.toThrow('No search results returned from API');
    });
  });

  describe('getEmployees', () => {
    it('fetches all employees with default params', async () => {
      const mockResponse = {
        data: {
          responseBody: [{ id: 1, name: 'John' }],
          pagination: {
            totalCount: 10,
            currentPage: 1,
            pageSize: 10,
            totalPages: 1,
          },
        },
      };
      axios.create().get.mockResolvedValue(mockResponse);

      const result = await employeeService.getEmployees({}, 'test-token');

      expect(axios.create().get).toHaveBeenCalledWith('http://api.test/employees', {
        params: { page: 1, limit: 10 },
      });
      expect(result).toEqual({
        employees: mockResponse.data.responseBody,
        totalCount: 10,
        currentPage: 1,
        pageSize: 10,
        totalPages: 1,
      });
    });

    it('fetches employees with role filter', async () => {
      const mockResponse = {
        data: {
          responseBody: [{ id: 1, name: 'John' }],
          pagination: { totalCount: 10, currentPage: 1, pageSize: 10, totalPages: 1 },
        },
      };
      axios.create().get.mockResolvedValue(mockResponse);

      await employeeService.getEmployees({ roleFilter: 'admin', page: 2, limit: 20 }, 'test-token');

      expect(axios.create().get).toHaveBeenCalledWith('http://api.test/employees?roleType=admin', {
        params: { page: 2, limit: 20 },
      });
    });

    it('fetches employees with status filter', async () => {
      const mockResponse = {
        data: {
          responseBody: [{ id: 1, name: 'John' }],
          pagination: { totalCount: 10, currentPage: 1, pageSize: 10, totalPages: 1 },
        },
      };
      axios.create().get.mockResolvedValue(mockResponse);

      await employeeService.getEmployees({ statusFilter: 'active', page: 2, limit: 20 }, 'test-token');

      expect(axios.create().get).toHaveBeenCalledWith('http://api.test/employees?statusType=Active', {
        params: { page: 2, limit: 20 },
      });
    });

    it('fetches employees with search params', async () => {
      const mockResponse = {
        data: {
          responseBody: [{ id: 1, name: 'John' }],
          pagination: { totalCount: 10, currentPage: 1, pageSize: 10, totalPages: 1 },
        },
      };
      axios.create().get.mockResolvedValue(mockResponse);

      await employeeService.getEmployees(
        { searchParams: { type: 'email', term: 'test@example.com' }, page: 2, limit: 20 },
        'test-token'
      );

      expect(axios.create().get).toHaveBeenCalledWith('http://api.test/employees/search', {
        params: { email: 'test@example.com', page: 2, limit: 20 },
      });
    });

    it('prevents duplicate requests', async () => {
      const mockResponse = {
        data: {
          responseBody: [{ id: 1, name: 'John' }],
          pagination: { totalCount: 10, currentPage: 1, pageSize: 10, totalPages: 1 },
        },
      };
      axios.create().get.mockResolvedValue(mockResponse);

      const params = { page: 1, limit: 10 };
      const promise1 = employeeService.getEmployees(params, 'test-token');
      const promise2 = employeeService.getEmployees(params, 'test-token');

      expect(promise1).toBe(promise2);
      await promise1;
    });

    it('handles API error', async () => {
      axios.create().get.mockRejectedValue(new Error('API error'));
      await expect(employeeService.getEmployees({}, 'test-token')).rejects.toThrow('API error');
    });
  });

  describe('getRoles', () => {
    it('fetches roles successfully', async () => {
      const mockResponse = {
        data: {
          responseBody: ['admin', 'user'],
        },
      };
      axios.create().get.mockResolvedValue(mockResponse);

      const result = await employeeService.getRoles('test-token');

      expect(axios.create().get).toHaveBeenCalledWith('http://api.test/roles');
      expect(result).toEqual(['admin', 'user']);
    });

    it('handles different response structures', async () => {
      const testCases = [
        { data: ['admin', 'user'], expected: ['admin', 'user'] },
        { data: { data: ['admin', 'user'] }, expected: ['admin', 'user'] },
        { data: {}, expected: [] },
      ];

      for (const { data, expected } of testCases) {
        axios.create().get.mockResolvedValue({ data });
        const result = await employeeService.getRoles();
        expect(result).toEqual(expected);
      }
    });

    it('handles error gracefully', async () => {
      axios.create().get.mockRejectedValue(new Error('API error'));
      const result = await employeeService.getRoles();
      expect(result).toEqual([]);
    });
  });

  describe('updateEmployeeRole', () => {
    it('updates employee role successfully', async () => {
      const mockResponse = {
        data: {
          message: 'Role updated',
        },
      };
      axios.create().patch.mockResolvedValue(mockResponse);

      const result = await employeeService.updateEmployeeRole(1, 2, 'admin', 'test-token');

      expect(axios.create().patch).toHaveBeenCalledWith(
        'http://api.test/employee-role',
        { userID: 1, roleID: 2, updatedBy: 'admin' }
      );
      expect(result).toEqual({
        success: true,
        message: 'Role updated',
      });
    });

    it('handles update failure', async () => {
      axios.create().patch.mockRejectedValue(new Error('Update failed'));
      await expect(employeeService.updateEmployeeRole(1, 2, 'admin')).rejects.toThrow('Update failed');
    });
  });

  describe('updateEmployeeStatus', () => {
    it('updates employee status successfully', async () => {
      const mockResponse = {
        data: {
          success: true,
        },
      };
      axios.create().patch.mockResolvedValue(mockResponse);

      const payload = { userID: 1, status: 'active' };
      const result = await employeeService.updateEmployeeStatus(payload, 'test-token');

      expect(axios.create().patch).toHaveBeenCalledWith(
        'http://api.test/employees/status',
        payload
      );
      expect(result).toEqual({ success: true });
    });

    it('handles status update failure', async () => {
      axios.create().patch.mockRejectedValue(new Error('Update failed'));
      await expect(employeeService.updateEmployeeStatus({})).rejects.toThrow('Update failed');
    });
  });
});