import { createSlice } from "@reduxjs/toolkit";

const initialState = {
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
    // Add page-specific timestamps
    pendingPages: {},  // { 1: timestamp, 2: timestamp }
    declinedPages: {}, // { 1: timestamp, 2: timestamp }
  },
  // Add cached pages
  cachedPages: {
    pending: {},  // { 1: [...page1Data], 2: [...page2Data] }
    declined: {}, // { 1: [...page1Data], 2: [...page2Data] }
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
    type: 'pending',  // Default to pending
    page: 1,          // Default to page 1
    items: []         // Default to empty array
  },
};

const requestEmpSlice = createSlice({
  name: "request",
  initialState,
  reducers: {
    setLoading(state, action) {
      state.isLoading = action.payload;
    },

    setPreSearchState(state, action) {
      state.preSearchState = action.payload;
    },
    setError(state, action) {
      state.error = action.payload;
    },

    loadInitialDataSuccess(state,action) {
      // Check if we have valid pre-search state
      if (!state.preSearchState) {
        state.preSearchState = {
          type: action.payload.type || 'pending',
          page: 1,
          items: []
        };
      }
      const { type, page, items } = state.preSearchState;
      const validItems = Array.isArray(items) ? items : [];
      
      if (type === 'pending') {
        state.pendingRequests = validItems;
        state.pagination.pending.currentPage = page || 1;
      } else {
        state.declinedRequests = validItems;
        state.pagination.declined.currentPage = page || 1;
      }
    },
  
    setPendingRequests(state, action) {
      state.pendingRequests = action.payload.items;
      state.pendingRequestsLoaded = true;
      state.lastUpdated.pendingRequests = Date.now();
      
      // Cache the current page data
      const currentPage = action.payload.meta.currentPage;
      state.cachedPages.pending[currentPage] = action.payload.items;
      state.lastUpdated.pendingPages[currentPage] = Date.now();
      
      // Update pagination metadata
      state.pagination.pending = {
        currentPage: action.payload.meta.currentPage,
        totalPages: action.payload.meta.totalPages,
        totalItems: action.payload.meta.totalItems,
        itemsPerPage: action.payload.meta.itemsPerPage
      };
    },
    
    setDeclinedRequests(state, action) {
      state.declinedRequests = action.payload.items;
      state.declinedRequestsLoaded = true;
      state.lastUpdated.declinedRequests = Date.now();
      
      // Cache the current page data
      const currentPage = action.payload.meta.currentPage;
      state.cachedPages.declined[currentPage] = action.payload.items;
      state.lastUpdated.declinedPages[currentPage] = Date.now();
      
      // Update pagination metadata
      state.pagination.declined = {
        currentPage: action.payload.meta.currentPage,
        totalPages: action.payload.meta.totalPages,
        totalItems: action.payload.meta.totalItems,
        itemsPerPage: action.payload.meta.itemsPerPage
      };
    },
    // Add a new reducer for using cached page data
    useCachedPage(state, action) {
      const { type, page, data } = action.payload;
      if (type === 'pending') {
        state.pendingRequests = data;
        state.pagination.pending.currentPage = page;
      } else if (type === 'declined') {
        state.declinedRequests = data;
        state.pagination.declined.currentPage = page;
      }
    },

    setRoles(state, action) {
      state.roles = action.payload;
      state.rolesLoaded = true;
      state.lastUpdated.roles = Date.now();
    },
    removeRequest(state, action) {
      const requestId = action.payload;
      state.pendingRequests = state.pendingRequests.filter(
        (request) => request.userRequestID !== requestId
      );
    },
    addDeclinedRequest(state, action) {
      state.declinedRequests = [...state.declinedRequests, action.payload];
    },
    clearEmployeeData(state) {
        state.pendingRequests = [];
        state.declinedRequests = [];
        state.roles = [];
        state.error = null;
        state.rolesLoaded = false;
        state.pendingRequestsLoaded = false;
        state.declinedRequestsLoaded = false;
        state.cachedPages = {
          pending: {},
          declined: {},
        };
        state.lastUpdated = {
          roles: null,
          pendingRequests: null,
          declinedRequests: null,
          pendingPages: {},
          declinedPages: {},
        };
        state.pagination = {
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
        };
      },


      // Add a specific action to invalidate a page cache when needed
      invalidatePageCache(state, action) {
        const { type, page } = action.payload;
        if (type === 'pending') {
          if (page) {
            delete state.cachedPages.pending[page];
            delete state.lastUpdated.pendingPages[page];
          } else {
            state.cachedPages.pending = {};
            state.lastUpdated.pendingPages = {};
          }
        } else if (type === 'declined') {
          if (page) {
            delete state.cachedPages.declined[page];
            delete state.lastUpdated.declinedPages[page];
          } else {
            state.cachedPages.declined = {};
            state.lastUpdated.declinedPages = {};
          }
        }
      },
      // Add this reducer to your requestEmpSlice
setCurrentPage(state, action) {
  const { type, page } = action.payload;
  console.log(`Redux: setCurrentPage called with type=${type}, page=${page}`);
  
  if (type === 'pending') {
    state.pagination.pending.currentPage = page;
  } else if (type === 'declined') {
    state.pagination.declined.currentPage = page;
  }
},

    // Add method to invalidate cache when needed
    invalidateCache(state, action) {
      const { dataType } = action.payload;
      if (dataType === "roles") {
        state.rolesLoaded = false;
      } else if (dataType === "pendingRequests") {
        state.pendingRequestsLoaded = false;
      } else if (dataType === "declinedRequests") {
        state.declinedRequestsLoaded = false;
      } else if (dataType === "all") {
        state.rolesLoaded = false;
        state.pendingRequestsLoaded = false;
        state.declinedRequestsLoaded = false;
      }
    },
  },
});

export const {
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
  restorePreSearchState,
} = requestEmpSlice.actions;

// Selectors
export const selectRoles = (state) => state.request.roles;
export const selectPendingRequests = (state) => state.request.pendingRequests;
export const selectDeclinedRequests = (state) => state.request.declinedRequests;
export const selectIsLoading = (state) => state.request.isLoading;
export const selectError = (state) => state.request.error;
export const selectRolesLoaded = (state) => state.request.rolesLoaded;
export const selectPendingRequestsLoaded = (state) =>
  state.request.pendingRequestsLoaded;
export const selectDeclinedRequestsLoaded = (state) =>
  state.request.declinedRequestsLoaded;
export const selectLastUpdated = (state) => state.request.lastUpdated;
export const selectPendingPagination = (state) => state.request.pagination.pending;
export const selectDeclinedPagination = (state) => state.request.pagination.declined;

export const selectCachedPendingPage = (state, page) => 
  state.request.cachedPages.pending[page];
export const selectCachedDeclinedPage = (state, page) => 
  state.request.cachedPages.declined[page];
export const selectPageLastUpdated = (state, type, page) => 
  type === 'pending' 
    ? state.request.lastUpdated.pendingPages[page]
    : state.request.lastUpdated.declinedPages[page];


    export const selectPreSearchState = state => {
      const defaultState = { type: 'pending', page: 1, items: [] };
      return state.request.preSearchState || defaultState;
    };

export default requestEmpSlice.reducer;
