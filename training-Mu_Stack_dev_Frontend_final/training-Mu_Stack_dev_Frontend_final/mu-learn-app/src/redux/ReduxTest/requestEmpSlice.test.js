import { describe, it, expect, beforeEach, vi } from 'vitest';
import requestReducer, {
  setLoading,
  setError,
  setPendingRequests,
  setDeclinedRequests,
  useCachedPage,
  setRoles,
  removeRequest,
  addDeclinedRequest,
  clearEmployeeData,
  invalidateCache,
  invalidatePageCache,
  setCurrentPage,
  setPreSearchState,
  selectRoles,
  selectPendingRequests,
  selectDeclinedRequests,
  selectIsLoading,
  selectError,
  selectRolesLoaded,
  selectPendingRequestsLoaded,
  selectDeclinedRequestsLoaded,
  selectLastUpdated,
  selectPendingPagination,
  selectDeclinedPagination,
  selectCachedPendingPage,
  selectCachedDeclinedPage,
  selectPageLastUpdated,
  selectPreSearchState,
} from '../requestEmpSlice';

describe('requestEmpSlice', () => {
  let initialState;

  beforeEach(() => {
    // Mock Date.now() to return a consistent value for testing
    vi.spyOn(Date, 'now').mockImplementation(() => 1234567890);
    
    // Set up the initial state before each test
    initialState = {
      pendingRequests: [],
      declinedRequests: [],
      roles: [],
      isLoading: false,
      error: null,
      rolesLoaded: false,
      pendingRequestsLoaded: false,
      declinedRequestsLoaded: false,
      lastUpdated: {
        roles: null,
        pendingRequests: null,
        declinedRequests: null,
        pendingPages: {},
        declinedPages: {},
      },
      cachedPages: {
        pending: {},
        declined: {},
      },
      pagination: {
        pending: {
          currentPage: 1,
          totalPages: 1,
          totalItems: 0,
          itemsPerPage: 10
        },
        declined: {
          currentPage: 1,
          totalPages: 1,
          totalItems: 0,
          itemsPerPage: 10
        }
      },
      preSearchState: {
        type: 'pending',
        page: 1,
        items: []
      },
    };
  });

  describe('Reducer Tests', () => {
    it('should return the initial state when passed an empty action', () => {
      const result = requestReducer(undefined, { type: '' });
      expect(result).toEqual(initialState);
    });

    it('should handle setLoading', () => {
      const action = setLoading(true);
      const result = requestReducer(initialState, action);
      expect(result.isLoading).toBe(true);
    });

    it('should handle setError', () => {
      const errorMessage = 'An error occurred';
      const action = setError(errorMessage);
      const result = requestReducer(initialState, action);
      expect(result.error).toBe(errorMessage);
    });

    it('should handle setPendingRequests', () => {
      const pendingData = {
        items: [{ userRequestID: '1', name: 'John Doe' }],
        meta: {
          currentPage: 1,
          totalPages: 3,
          totalItems: 25,
          itemsPerPage: 10
        }
      };
      const action = setPendingRequests(pendingData);
      const result = requestReducer(initialState, action);
      
      expect(result.pendingRequests).toEqual(pendingData.items);
      expect(result.pendingRequestsLoaded).toBe(true);
      expect(result.lastUpdated.pendingRequests).toBe(1234567890);
      expect(result.cachedPages.pending[1]).toEqual(pendingData.items);
      expect(result.lastUpdated.pendingPages[1]).toBe(1234567890);
      expect(result.pagination.pending).toEqual(pendingData.meta);
    });

    it('should handle setDeclinedRequests', () => {
      const declinedData = {
        items: [{ userRequestID: '2', name: 'Jane Smith' }],
        meta: {
          currentPage: 1,
          totalPages: 2,
          totalItems: 15,
          itemsPerPage: 10
        }
      };
      const action = setDeclinedRequests(declinedData);
      const result = requestReducer(initialState, action);
      
      expect(result.declinedRequests).toEqual(declinedData.items);
      expect(result.declinedRequestsLoaded).toBe(true);
      expect(result.lastUpdated.declinedRequests).toBe(1234567890);
      expect(result.cachedPages.declined[1]).toEqual(declinedData.items);
      expect(result.lastUpdated.declinedPages[1]).toBe(1234567890);
      expect(result.pagination.declined).toEqual(declinedData.meta);
    });

    it('should handle useCachedPage for pending requests', () => {
      const cachedData = [{ userRequestID: '3', name: 'Bob Johnson' }];
      const action = useCachedPage({ type: 'pending', page: 2, data: cachedData });
      const result = requestReducer(initialState, action);
      
      expect(result.pendingRequests).toEqual(cachedData);
      expect(result.pagination.pending.currentPage).toBe(2);
    });

    it('should handle useCachedPage for declined requests', () => {
      const cachedData = [{ userRequestID: '4', name: 'Alice Brown' }];
      const action = useCachedPage({ type: 'declined', page: 3, data: cachedData });
      const result = requestReducer(initialState, action);
      
      expect(result.declinedRequests).toEqual(cachedData);
      expect(result.pagination.declined.currentPage).toBe(3);
    });

    it('should handle setRoles', () => {
      const roles = [{ id: '1', name: 'Admin' }, { id: '2', name: 'User' }];
      const action = setRoles(roles);
      const result = requestReducer(initialState, action);
      
      expect(result.roles).toEqual(roles);
      expect(result.rolesLoaded).toBe(true);
      expect(result.lastUpdated.roles).toBe(1234567890);
    });

    it('should handle removeRequest', () => {
      const state = {
        ...initialState,
        pendingRequests: [
          { userRequestID: '1', name: 'John' },
          { userRequestID: '2', name: 'Jane' }
        ]
      };
      const action = removeRequest('1');
      const result = requestReducer(state, action);
      
      expect(result.pendingRequests).toEqual([{ userRequestID: '2', name: 'Jane' }]);
    });

    it('should handle addDeclinedRequest', () => {
      const newRequest = { userRequestID: '3', name: 'Bob' };
      const action = addDeclinedRequest(newRequest);
      const result = requestReducer(initialState, action);
      
      expect(result.declinedRequests).toEqual([newRequest]);
    });

    it('should handle clearEmployeeData', () => {
      const populatedState = {
        ...initialState,
        pendingRequests: [{ userRequestID: '1' }],
        declinedRequests: [{ userRequestID: '2' }],
        roles: [{ id: '1', name: 'Admin' }],
        rolesLoaded: true,
        pendingRequestsLoaded: true,
        declinedRequestsLoaded: true,
        cachedPages: {
          pending: { 1: [{ userRequestID: '1' }] },
          declined: { 1: [{ userRequestID: '2' }] }
        },
        lastUpdated: {
          roles: 1000,
          pendingRequests: 1000,
          declinedRequests: 1000,
          pendingPages: { 1: 1000 },
          declinedPages: { 1: 1000 }
        }
      };
      
      const action = clearEmployeeData();
      const result = requestReducer(populatedState, action);
      
      expect(result.pendingRequests).toEqual([]);
      expect(result.declinedRequests).toEqual([]);
      expect(result.roles).toEqual([]);
      expect(result.error).toBeNull();
      expect(result.rolesLoaded).toBe(false);
      expect(result.pendingRequestsLoaded).toBe(false);
      expect(result.declinedRequestsLoaded).toBe(false);
      expect(result.cachedPages).toEqual({
        pending: {},
        declined: {}
      });
      expect(result.lastUpdated).toEqual({
        roles: null,
        pendingRequests: null,
        declinedRequests: null,
        pendingPages: {},
        declinedPages: {}
      });
    });

    it('should handle invalidateCache for specific dataType', () => {
      const populatedState = {
        ...initialState,
        rolesLoaded: true,
        pendingRequestsLoaded: true,
        declinedRequestsLoaded: true
      };
      
      // Test for roles
      let action = invalidateCache({ dataType: 'roles' });
      let result = requestReducer(populatedState, action);
      expect(result.rolesLoaded).toBe(false);
      expect(result.pendingRequestsLoaded).toBe(true);
      expect(result.declinedRequestsLoaded).toBe(true);
      
      // Test for pendingRequests
      action = invalidateCache({ dataType: 'pendingRequests' });
      result = requestReducer(populatedState, action);
      expect(result.rolesLoaded).toBe(true);
      expect(result.pendingRequestsLoaded).toBe(false);
      expect(result.declinedRequestsLoaded).toBe(true);
      
      // Test for declinedRequests
      action = invalidateCache({ dataType: 'declinedRequests' });
      result = requestReducer(populatedState, action);
      expect(result.rolesLoaded).toBe(true);
      expect(result.pendingRequestsLoaded).toBe(true);
      expect(result.declinedRequestsLoaded).toBe(false);
      
      // Test for all
      action = invalidateCache({ dataType: 'all' });
      result = requestReducer(populatedState, action);
      expect(result.rolesLoaded).toBe(false);
      expect(result.pendingRequestsLoaded).toBe(false);
      expect(result.declinedRequestsLoaded).toBe(false);
    });

    it('should handle invalidatePageCache for specific page', () => {
      const populatedState = {
        ...initialState,
        cachedPages: {
          pending: { 1: [{ id: '1' }], 2: [{ id: '2' }] },
          declined: { 1: [{ id: '3' }], 2: [{ id: '4' }] }
        },
        lastUpdated: {
          roles: null,
          pendingRequests: null,
          declinedRequests: null,
          pendingPages: { 1: 1000, 2: 2000 },
          declinedPages: { 1: 3000, 2: 4000 }
        }
      };
      
      // Test for pending page 1
      let action = invalidatePageCache({ type: 'pending', page: 1 });
      let result = requestReducer(populatedState, action);
      expect(result.cachedPages.pending[1]).toBeUndefined();
      expect(result.cachedPages.pending[2]).toEqual([{ id: '2' }]);
      expect(result.lastUpdated.pendingPages[1]).toBeUndefined();
      expect(result.lastUpdated.pendingPages[2]).toBe(2000);
      
      // Test for all pending pages
      action = invalidatePageCache({ type: 'pending' });
      result = requestReducer(populatedState, action);
      expect(result.cachedPages.pending).toEqual({});
      expect(result.lastUpdated.pendingPages).toEqual({});
      expect(result.cachedPages.declined).toEqual({ 1: [{ id: '3' }], 2: [{ id: '4' }] });
      
      // Test for declined page 2
      action = invalidatePageCache({ type: 'declined', page: 2 });
      result = requestReducer(populatedState, action);
      expect(result.cachedPages.declined[1]).toEqual([{ id: '3' }]);
      expect(result.cachedPages.declined[2]).toBeUndefined();
      expect(result.lastUpdated.declinedPages[1]).toBe(3000);
      expect(result.lastUpdated.declinedPages[2]).toBeUndefined();
      
      // Test for all declined pages
      action = invalidatePageCache({ type: 'declined' });
      result = requestReducer(populatedState, action);
      expect(result.cachedPages.declined).toEqual({});
      expect(result.lastUpdated.declinedPages).toEqual({});
    });

    it('should handle setCurrentPage', () => {
      // Test for pending
      let action = setCurrentPage({ type: 'pending', page: 3 });
      let result = requestReducer(initialState, action);
      expect(result.pagination.pending.currentPage).toBe(3);
      expect(result.pagination.declined.currentPage).toBe(1); // unchanged
      
      // Test for declined
      action = setCurrentPage({ type: 'declined', page: 4 });
      result = requestReducer(initialState, action);
      expect(result.pagination.pending.currentPage).toBe(1); // unchanged
      expect(result.pagination.declined.currentPage).toBe(4);
    });

    it('should handle setPreSearchState', () => {
      const preSearchState = {
        type: 'declined',
        page: 2,
        items: [{ userRequestID: '5' }]
      };
      const action = setPreSearchState(preSearchState);
      const result = requestReducer(initialState, action);
      
      expect(result.preSearchState).toEqual(preSearchState);
    });
  });

  describe('Selector Tests', () => {
    let state;
    
    beforeEach(() => {
      state = {
        request: {
          ...initialState,
          pendingRequests: [{ id: '1' }],
          declinedRequests: [{ id: '2' }],
          roles: [{ id: 'admin' }],
          isLoading: true,
          error: 'Test error',
          rolesLoaded: true,
          pendingRequestsLoaded: true,
          declinedRequestsLoaded: true,
          lastUpdated: {
            roles: 1000,
            pendingRequests: 2000,
            declinedRequests: 3000,
            pendingPages: { 1: 4000 },
            declinedPages: { 1: 5000 }
          },
          cachedPages: {
            pending: { 1: [{ id: 'p1' }], 2: [{ id: 'p2' }] },
            declined: { 1: [{ id: 'd1' }], 2: [{ id: 'd2' }] }
          },
          pagination: {
            pending: {
              currentPage: 2,
              totalPages: 5,
              totalItems: 42,
              itemsPerPage: 10
            },
            declined: {
              currentPage: 3,
              totalPages: 4,
              totalItems: 31,
              itemsPerPage: 10
            }
          },
          preSearchState: {
            type: 'pending',
            page: 2,
            items: [{ id: 'pre1' }]
          }
        }
      };
    });

    it('should select roles', () => {
      expect(selectRoles(state)).toEqual([{ id: 'admin' }]);
    });

    it('should select pendingRequests', () => {
      expect(selectPendingRequests(state)).toEqual([{ id: '1' }]);
    });

    it('should select declinedRequests', () => {
      expect(selectDeclinedRequests(state)).toEqual([{ id: '2' }]);
    });

    it('should select isLoading', () => {
      expect(selectIsLoading(state)).toBe(true);
    });

    it('should select error', () => {
      expect(selectError(state)).toBe('Test error');
    });

    it('should select rolesLoaded', () => {
      expect(selectRolesLoaded(state)).toBe(true);
    });

    it('should select pendingRequestsLoaded', () => {
      expect(selectPendingRequestsLoaded(state)).toBe(true);
    });

    it('should select declinedRequestsLoaded', () => {
      expect(selectDeclinedRequestsLoaded(state)).toBe(true);
    });

    it('should select lastUpdated', () => {
      expect(selectLastUpdated(state)).toEqual({
        roles: 1000,
        pendingRequests: 2000,
        declinedRequests: 3000,
        pendingPages: { 1: 4000 },
        declinedPages: { 1: 5000 }
      });
    });

    it('should select pendingPagination', () => {
      expect(selectPendingPagination(state)).toEqual({
        currentPage: 2,
        totalPages: 5,
        totalItems: 42,
        itemsPerPage: 10
      });
    });

    it('should select declinedPagination', () => {
      expect(selectDeclinedPagination(state)).toEqual({
        currentPage: 3,
        totalPages: 4,
        totalItems: 31,
        itemsPerPage: 10
      });
    });

    it('should select cachedPendingPage', () => {
      expect(selectCachedPendingPage(state, 1)).toEqual([{ id: 'p1' }]);
      expect(selectCachedPendingPage(state, 2)).toEqual([{ id: 'p2' }]);
      expect(selectCachedPendingPage(state, 3)).toBeUndefined();
    });

    it('should select cachedDeclinedPage', () => {
      expect(selectCachedDeclinedPage(state, 1)).toEqual([{ id: 'd1' }]);
      expect(selectCachedDeclinedPage(state, 2)).toEqual([{ id: 'd2' }]);
      expect(selectCachedDeclinedPage(state, 3)).toBeUndefined();
    });

    it('should select pageLastUpdated', () => {
      expect(selectPageLastUpdated(state, 'pending', 1)).toBe(4000);
      expect(selectPageLastUpdated(state, 'declined', 1)).toBe(5000);
      expect(selectPageLastUpdated(state, 'pending', 3)).toBeUndefined();
    });

    it('should select preSearchState', () => {
      expect(selectPreSearchState(state)).toEqual({
        type: 'pending',
        page: 2,
        items: [{ id: 'pre1' }]
      });
    });

    it('should return default preSearchState when missing', () => {
      const stateWithoutPreSearch = {
        request: {
          ...state.request,
          preSearchState: undefined
        }
      };
      expect(selectPreSearchState(stateWithoutPreSearch)).toEqual({
        type: 'pending',
        page: 1,
        items: []
      });
    });
  });
});