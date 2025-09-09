// ViewUserRequestAPIcalls.test.jsx
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { searchRequests, processUserRequest, approveUserRequest, declineUserRequest } from './ViewUserRequestAPIcalls';
import apiClient from './ViewUserRequestAPIcalls';

// Mock the API client
vi.mock('../../../services/apiClient', () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn()
  }
}));

// Store original env variables
const originalEnv = { ...import.meta.env };

describe('API Service', () => {
  beforeEach(() => {
    // Set test environment variables
    import.meta.env.VITE_API_SEARCH_REQUESTS_API = 'test-search-api';
    import.meta.env.VITE_API_APPROVE_DECLINE_REQUEST_API = 'test-approve-decline-api';
    
    // Clear mock calls
    vi.clearAllMocks();
  });

  afterEach(() => {
    // Restore original env
    import.meta.env = { ...originalEnv };
  });

  describe('searchRequests', () => {
    it('should fetch search results successfully', async () => {
      // Mock successful response
      const mockItems = [{ id: 1, name: 'Test' }];
      apiClient.get.mockResolvedValueOnce({
        data: { items: mockItems }
      });

      const result = await searchRequests('John');
      
      expect(apiClient.get).toHaveBeenCalledWith('test-search-api', {
        params: { query: 'John' }
      });
      expect(result).toEqual(mockItems);
    });

    it('should throw error when API endpoint is missing', async () => {
      // Remove API endpoint
      import.meta.env.VITE_API_SEARCH_REQUESTS_API = '';

      await expect(searchRequests('John')).rejects.toThrow('Missing API endpoint.');
    });

    it('should throw error when response format is invalid', async () => {
      // Mock invalid response format
      apiClient.get.mockResolvedValueOnce({ data: { notItems: [] } });

      await expect(searchRequests('John')).rejects.toThrow('Invalid response format from API');
    });

    it('should handle axios errors properly', async () => {
      // Create an Axios error
      const error = new Error('Network error');
      error.isAxiosError = true;
      
      apiClient.get.mockRejectedValueOnce(error);

      await expect(searchRequests('John')).rejects.toThrow('Network error');
    });
  });

  describe('processUserRequest', () => {
    it('should process a user request successfully', async () => {
      // Mock response
      const mockResponse = { success: true, data: { id: 1, status: 'APPROVED' } };
      apiClient.patch.mockResolvedValueOnce({ data: mockResponse });

      const requestData = { requestId: '123', status: 'APPROVED' };
      const result = await processUserRequest(requestData);
      
      expect(apiClient.patch).toHaveBeenCalledWith('test-approve-decline-api', requestData);
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when API endpoint is missing', async () => {
      // Remove API endpoint
      import.meta.env.VITE_API_APPROVE_DECLINE_REQUEST_API = '';

      await expect(processUserRequest({})).rejects.toThrow('Missing API endpoint.');
    });

    it('should handle network errors properly', async () => {
      // Create an Axios error
      const error = new Error('Network error');
      error.isAxiosError = true;
      
      apiClient.patch.mockRejectedValueOnce(error);

      await expect(processUserRequest({})).rejects.toThrow('Network error');
    });
  });

  describe('approveUserRequest', () => {
    it('should correctly format and call processUserRequest for approval', async () => {
      // Mock processUserRequest function
      const mockResponse = { id: '123', status: 'APPROVED' };
      apiClient.patch.mockResolvedValueOnce({ data: mockResponse });

      const result = await approveUserRequest('123', 'Approved by admin');
      
      expect(apiClient.patch).toHaveBeenCalledWith('test-approve-decline-api', {
        requestId: '123',
        status: 'APPROVED',
        adminComments: 'Approved by admin'
      });
      expect(result).toEqual(mockResponse);
    });
  });

  describe('declineUserRequest', () => {
    it('should correctly format and call processUserRequest for decline', async () => {
      // Mock processUserRequest function
      const mockResponse = { id: '123', status: 'DECLINED' };
      apiClient.patch.mockResolvedValueOnce({ data: mockResponse });

      const result = await declineUserRequest('123', 'Declined by admin');
      
      expect(apiClient.patch).toHaveBeenCalledWith('test-approve-decline-api', {
        requestId: '123',
        status: 'DECLINED',
        adminComments: 'Declined by admin'
      });
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when admin comments are missing for decline', async () => {
      await expect(declineUserRequest('123', '')).rejects.toThrow('Admin comments are required');
    });
  });
});