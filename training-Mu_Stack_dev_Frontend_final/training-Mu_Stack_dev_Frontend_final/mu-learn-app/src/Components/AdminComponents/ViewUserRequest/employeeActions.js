import {
  setLoading,
  setError,
  setPendingRequests,
  setDeclinedRequests,
  setRoles,
  removeRequest,
  addDeclinedRequest,
  selectRolesLoaded,
  selectPendingRequestsLoaded,
  selectDeclinedRequestsLoaded,
  selectLastUpdated,
  setCurrentPage,
  useCachedPage,
  setPreSearchState,
} from "../../../redux/requestEmpSlice";

import {
  fetchRoles,
  fetchPendingRequests,
  fetchDeclinedRequests,
  processUserRequest,
  searchRequests,
} from "./ViewUserRequestAPIcalls";

// this is not the atual way of doing  , after Websocket connection i need to change this
// Configuration for cache expiration (in milliseconds)
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
// const CACHE_TTL = 5 * 1000; // 5 seconds


// Check if cache is valid
const isCacheValid = (lastUpdated) => {
  if (!lastUpdated) return false;
  return Date.now() - lastUpdated < CACHE_TTL;
};

// Enhanced search action to maintain page number
// Purpose: Handles searching within pending or declined requests.
export const searchRequestsAction =
  (
    searchTerm,
    searchFields,
    activeView,
    page = null, // Allow passing null to use current page
    limit = 10
  ) =>
  async (dispatch, getState) => {
    try {
      // Validate inputs
      if (searchTerm?.trim() === "") {
        throw new Error("Search term is required");
      }

      if (searchFields?.length === 0) {
        searchFields = ["employeeName"]; // Default field
      }

      dispatch(setLoading(true));

      // Get current state
      const state = getState();
      let fallbackPage;
      if (activeView === "pending") {
        fallbackPage = state.request.pagination.pending.currentPage;
      } else {
        fallbackPage = state.request.pagination.declined.currentPage;
      }

      const currentPage = page !== null ? page : fallbackPage;

      const currentLimit =
        limit ||
        (activeView === "pending"
          ? state.request.pagination.pending.itemsPerPage
          : state.request.pagination.declined.itemsPerPage);

      const type = activeView === "pending" ? "pending" : "declined";
      const currentItems =
        type === "pending"
          ? state.request.pendingRequests
          : state.request.declinedRequests;

      console.log(
        `Searching for "${searchTerm}" in ${activeView} view on page ${currentPage}`
      );

      const isDeclined = activeView === "declined";

      try {
        // Store the pre-search state in Redux
        dispatch(
          setPreSearchState({
            type,
            page: currentPage,
            items: Array.isArray(currentItems) ? [...currentItems] : [],
          })
        );

        // Execute search API call
        const response = await searchRequests(
          searchTerm,
          searchFields,
          isDeclined,
          currentPage,
          currentLimit
        );

        // Store search results in the appropriate state based on activeView
        if (activeView === "pending") {
          dispatch(setPendingRequests(response));
        } else {
          dispatch(setDeclinedRequests(response));
        }

        return { success: true, data: response };
      } catch (error) {
        console.error("API search error:", error);
        dispatch(setError(`Search failed: ${error.message}`));
        return { success: false, error };
      }
    } catch (error) {
      console.error("Search action error:", error);
      dispatch(setError(`Search failed: ${error.message}`));
      return { success: false, error };
    } finally {
      dispatch(setLoading(false));
    }
  };

// Fetch all roles with caching
export const getRoles = (sessionID) => async (dispatch, getState) => {
  try {
    // Check if roles are already loaded and cache is valid
    const state = getState();
    const rolesLoaded = selectRolesLoaded(state);
    const lastUpdated = selectLastUpdated(state).roles;

    if (rolesLoaded && isCacheValid(lastUpdated)) {
      // Use cached data - no need to fetch
      console.log("Using cached roles data");
      return state.request.roles;
    }

    // Fetch new data if cache is invalid or not loaded
    dispatch(setLoading(true));
    const roles = await fetchRoles(sessionID);
    dispatch(setRoles(roles));
    return roles;
  } catch (error) {
    dispatch(setError(error.message || "Failed to fetch roles"));
    throw error;
  } finally {
    dispatch(setLoading(false));
  }
};

// Add a new function to handle page changes with caching
// Purpose: Handles pagination for pending or declined requests.
export const changePage = (type, page) => async (dispatch, getState) => {
  try {
    console.log(`Action: changePage called with type=${type}, page=${page}`);

    // Set loading state
    dispatch(setLoading(true));

    // Update the current page in Redux state first
    dispatch(setCurrentPage({ type, page }));

    // Get current state
    const state = getState();
    const itemsPerPage =
      type === "pending"
        ? state.request.pagination.pending.itemsPerPage
        : state.request.pagination.declined.itemsPerPage;

    // Check if we have this page cached
    const cachedData =
      type === "pending"
        ? state.request.cachedPages.pending[page]
        : state.request.cachedPages.declined[page];

    const lastUpdated =
      type === "pending"
        ? state.request.lastUpdated.pendingPages[page]
        : state.request.lastUpdated.declinedPages[page];

    // If we have cached data for this page and it's not expired, use it
    if (cachedData && isCacheValid(lastUpdated)) {
      console.log(`Using cached ${type} data for page ${page}`);

      // Use the cached data directly
      dispatch(
        useCachedPage({
          type,
          page,
          data: cachedData,
        })
      );

      return { success: true, cached: true };
    }

    // Otherwise, fetch the data from API
    console.log(`Fetching ${type} data for page ${page} from API`);

    if (type === "pending") {
      const response = await fetchPendingRequests(page, itemsPerPage);
      dispatch(setPendingRequests(response));
    } else {
      const sessionID = state.auth.user?.sessionID;
      const response = await fetchDeclinedRequests(
        sessionID,
        page,
        itemsPerPage
      );
      dispatch(setDeclinedRequests(response));
    }

    return { success: true, cached: false };
  } catch (error) {
    console.error(
      `Error in changePage action for ${type} page ${page}:`,
      error
    );
    dispatch(setError(`Failed to load page ${page}: ${error.message}`));
    return { success: false, error };
  } finally {
    dispatch(setLoading(false));
  }
};
// Fetch pending requests with caching
// Purpose: Fetch pending or declined requests with caching support.
export const getPendingRequests =
  (page = 1, limit = 10) =>
  async (dispatch, getState) => {
    try {
      // Check if pending requests are already loaded and cache is valid
      const state = getState();
      const pendingRequestsLoaded = selectPendingRequestsLoaded(state);
      const lastUpdated = selectLastUpdated(state).pendingRequests;
      const currentPage = state.request.pagination.pending.currentPage;

      // Only use cache if we're on the same page and cache is valid
      if (
        pendingRequestsLoaded &&
        isCacheValid(lastUpdated) &&
        currentPage === page
      ) {
        console.log("Using cached pending requests data");
        return {
          items: state.request.pendingRequests,
          meta: state.request.pagination.pending,
        };
      }

      // Fetch new data if cache is invalid or not loaded
      dispatch(setLoading(true));
      const response = await fetchPendingRequests(page, limit);
      dispatch(setPendingRequests(response));
      return response;
    } catch (error) {
      dispatch(setError(error.message || "Failed to fetch pending requests"));
      throw error;
    } finally {
      dispatch(setLoading(false));
    }
  };

// Fetch declined requests with caching
export const getDeclinedRequests =
  (page = 1, limit = 10) =>
  async (dispatch, getState) => {
    try {
      // Check if declined requests are already loaded and cache is valid
      const state = getState();
      const sessionID = state.auth.user?.sessionID;
      const declinedRequestsLoaded = selectDeclinedRequestsLoaded(state);
      const lastUpdated = selectLastUpdated(state).declinedRequests;
      const currentPage = state.request.pagination.declined.currentPage;

      // Only use cache if we're on the same page and cache is valid
      if (
        declinedRequestsLoaded &&
        isCacheValid(lastUpdated) &&
        currentPage === page
      ) {
        console.log("Using cached declined requests data");
        return {
          items: state.request.declinedRequests,
          meta: state.request.pagination.declined,
        };
      }

      // Fetch new data if cache is invalid or not loaded
      dispatch(setLoading(true));
      const response = await fetchDeclinedRequests(sessionID, page, limit);
      dispatch(setDeclinedRequests(response));
      return response;
    } catch (error) {
      dispatch(setError(error.message || "Failed to fetch declined requests"));
      throw error;
    } finally {
      dispatch(setLoading(false));
    }
  };

// Approve a user request using the unified API
// Purpose: Approves a user request via processUserRequest.
export const approveRequest = (approvalData) => async (dispatch) => {
  try {
    dispatch(setLoading(true));

    // Format the data for the unified API
    const processData = {
      userRequestID: approvalData.userRequestID,
      action: "approve",
      roleName: approvalData.roleName,
      actionTakerID: approvalData.actionTakerID,
    };

    const response = await processUserRequest(processData);
    dispatch(removeRequest(approvalData.userRequestID));
    return response;
  } catch (error) {
    dispatch(setError(error.message || "Failed to approve request"));
    throw error;
  } finally {
    dispatch(setLoading(false));
  }
};

// Decline a user request using the unified API
// Purpose: Declines a user request.
export const declineRequest = (declineData) => async (dispatch, getState) => {
  try {
    dispatch(setLoading(true));

    // Format the data for the unified API
    const processData = {
      userRequestID: declineData.userRequestID,
      action: "decline",
      requestStatusComment: declineData.requestStatusComment,
    };

    const response = await processUserRequest(processData);

    // Remove from pending requests
    dispatch(removeRequest(declineData.userRequestID));

    // Find the declined request in pending requests to add to declined
    const { pendingRequests } = getState().request;
    const declinedRequest = pendingRequests.find(
      (request) => request.userRequestID === declineData.userRequestID
    );

    if (declinedRequest) {
      const updatedRequest = {
        ...declinedRequest,
        requestStatusComment: declineData.requestStatusComment,
      };
      dispatch(addDeclinedRequest(updatedRequest));
    }

    return response;
  } catch (error) {
    dispatch(setError(error.message || "Failed to decline request"));
    throw error;
  } finally {
    dispatch(setLoading(false));
  }
};
// Load initial data with caching
// Purpose: Loads initial data based on current view (pending or declined).
export const loadInitialData =
  (sessionID, activeView) => async (dispatch, getState) => {
    try {
      dispatch(setLoading(true));
      dispatch(setError(null));

      // Get the current state
      const state = getState();
      const rolesLoaded = selectRolesLoaded(state);
      const pendingRequestsLoaded = selectPendingRequestsLoaded(state);
      const declinedRequestsLoaded = selectDeclinedRequestsLoaded(state);
      const lastUpdated = selectLastUpdated(state);

      // Only fetch roles if not loaded or cache expired
      const rolePromise =
        !rolesLoaded || !isCacheValid(lastUpdated.roles)
          ? dispatch(getRoles(sessionID))
          : Promise.resolve(state.request.roles);

      // Only fetch pending requests if not loaded or cache expired
      const pendingPromise =
        !pendingRequestsLoaded || !isCacheValid(lastUpdated.pendingRequests)
          ? dispatch(getPendingRequests())
          : Promise.resolve(state.request.pendingRequests);

      // Wait for both to complete
      await Promise.all([rolePromise, pendingPromise]);

      // Only fetch declined requests if that view is active and data not loaded or cache expired
      if (
        activeView === "declined" &&
        (!declinedRequestsLoaded || !isCacheValid(lastUpdated.declinedRequests))
      ) {
        await dispatch(getDeclinedRequests());
      }

      return true;
    } catch (error) {
      dispatch(setError(error.message || "Failed to load initial data"));
      throw error;
    } finally {
      dispatch(setLoading(false));
    }
  };

// Force refresh data (invalidate cache and reload)
// /Purpose: Forcefully reloads data and bypasses cache.
export const refreshData =
  (dataType = "all") =>
  async (dispatch, getState) => {
    try {
      dispatch(setLoading(true));

      // Get the current state
      const state = getState();
      const sessionID = state.auth.user?.sessionID;

      if (dataType === "roles" || dataType === "all") {
        const roles = await fetchRoles(sessionID);
        dispatch(setRoles(roles));
      }

      if (dataType === "pendingRequests" || dataType === "all") {
        const pendingRequests = await fetchPendingRequests();
        dispatch(setPendingRequests(pendingRequests));
      }

      if (dataType === "declinedRequests" || dataType === "all") {
        const declinedRequests = await fetchDeclinedRequests(sessionID);
        dispatch(setDeclinedRequests(declinedRequests));
      }

      return true;
    } catch (error) {
      dispatch(setError(error.message || "Failed to refresh data"));
      throw error;
    } finally {
      dispatch(setLoading(false));
    }
  };
