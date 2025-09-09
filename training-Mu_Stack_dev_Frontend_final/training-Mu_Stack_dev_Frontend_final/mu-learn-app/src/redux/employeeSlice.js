import { createSlice, createAsyncThunk, createAction } from "@reduxjs/toolkit";
import employeeService from "../Components/AdminComponents/ViewAllEmployee/ViewAllEmployeeAPIcalls";

// Async thunk for fetching employees with filtering
export const fetchEmployees = createAsyncThunk(
  "employees/fetchEmployees",
  async (params, { getState, rejectWithValue }) => {

       // Initialize params to empty object if undefined
       params = params || {};
     
    try {
      const { auth, employees } = getState();

      // Default to state values if not provided in params
      const page =
        params.page !== undefined ? params.page : employees.currentPage;
      const limit =
        params.limit !== undefined ? params.limit : employees.pageSize;
      const roleFilter =
        params.roleFilter !== undefined
          ? params.roleFilter
          : employees.roleFilter;
      const statusFilter =
        params.statusFilter !== undefined
          ? params.statusFilter
          : employees.statusFilter;
      const searchParams = params.searchParams;

      // Create cache key for this request
      const cacheKey = createCacheKey(
        page,
        limit,
        roleFilter,
        statusFilter,
        searchParams
      );

      // Check if we have this data cached
      if (employees.dataCache[cacheKey]) {
        console.log(`Using cached data for: ${cacheKey}`);
        return {
          ...employees.dataCache[cacheKey],
          fromCache: true,
        };
      }

      console.log(
        `Fetching employees with: page=${page}, limit=${limit}, role=${roleFilter}, status=${statusFilter}`
      );

      const sessionID = auth?.user?.sessionID;

      // If no session ID, reject the request
      if (!sessionID) {
        return rejectWithValue("Authentication required to fetch employees");
      }

      const result = await employeeService.getEmployees(
        {
          page,
          limit,
          roleFilter,
          statusFilter,
          searchParams,
        },
        sessionID
      );

      // Return result with the cache key so reducer knows where to store it
      return {
        ...result,
        cacheKey,
      };
    } catch (error) {
      console.error("Error in fetchEmployees thunk:", error);
      return rejectWithValue(error.message || "Failed to fetch employees");
    }
  }
);

// Async thunk for fetching roles
export const fetchRoles = createAsyncThunk(
  "employees/fetchRoles",
  async (_, { getState, rejectWithValue }) => {
    try {
      const { auth, employees } = getState();

      // Check if roles are already loaded to prevent unnecessary API calls
      if (employees.rolesLoaded && employees.roles.length > 0) {
        console.log("Roles already loaded, skipping API call");
        return employees.roles;
      }

      const sessionID = auth?.user?.sessionID;

      // If no session ID, reject the request
      if (!sessionID) {
        return rejectWithValue("Authentication required to fetch roles");
      }

      console.log("Fetching all available roles");
      const roles = await employeeService.getRoles(sessionID);

      return roles;
    } catch (error) {
      console.error("Error fetching roles:", error);
      return rejectWithValue(error.message || "Failed to fetch roles");
    }
  }
);

// Async thunk for updating employee status
export const updateEmployeeStatus = createAsyncThunk(
  "employees/updateStatus",
  async ({ employee, comment }, { getState, rejectWithValue, dispatch }) => {
    try {
      const { auth } = getState();
      const sessionID = auth?.user?.sessionID;

      // If no session ID, reject the request
      if (!sessionID) {
        return rejectWithValue("Authentication required to update status");
      }

      // Check if we're deactivating (currently active = true)
      const isDeactivating = employee.isActive;

      // Validate: if deactivating, comment is required
      if (isDeactivating && (!comment || comment.trim() === "")) {
        return rejectWithValue(
          "Comment is required when deactivating an employee"
        );
      }

      const payload = {
        userID: employee.userID,
        ...(isDeactivating ? { comments: comment.trim() } : {}),
      };
      console.log("Status update payload:", payload);

      await employeeService.updateEmployeeStatus(payload, sessionID);

      // After successful update, refetch employees to ensure we have latest data
      // This will respect current filter settings
      dispatch(fetchEmployees());

      return {
        userID: employee.userID,
        isActive: !employee.isActive,
        comment: isDeactivating ? comment.trim() : null,
      };
    } catch (error) {
      console.error("Error updating employee status:", error);
      return rejectWithValue(error.message || "Failed to update status");
    }
  }
);

// Async thunk for updating employee role
export const updateEmployeeRole = createAsyncThunk(
  "employees/updateRole",
  async ({ employee, roleID }, { getState, rejectWithValue, dispatch }) => {
    try {
      const state = getState();
      const updatedBy = state.auth?.user?.userID || 1; // Default to 1 if not available
      const sessionID = state.auth?.user?.sessionID;

      // If no session ID, reject the request
      if (!sessionID) {
        return rejectWithValue("Authentication required to update role");
      }

      console.log("Role update params:", {
        userID: employee.userID,
        roleID: roleID,
        updatedBy: updatedBy,
      });

      if (!employee.userID) {
        return rejectWithValue("Missing userID in employee data");
      }

      const response = await employeeService.updateEmployeeRole(
        employee.userID,
        roleID,
        updatedBy,
        sessionID
      );

      // After successful update, refetch employees to ensure we have latest data
      // This will respect current filter settings
      dispatch(fetchEmployees());

      return response;
    } catch (error) {
      console.error("Error in updateEmployeeRole thunk:", error);
      return rejectWithValue(error.message || "Failed to update employee role");
    }
  }
);

// Create actions for state clearing
export const clearEmployeeState = createAction("employees/clearState");
export const clearPageCache = createAction("employees/clearPageCache");

// Initial state
const initialState = {
  employees: [],
  filteredEmployees: [],
  roles: [],
  loading: false,
  error: null,
  totalCount: 0,
  currentPage: 1,
  totalPages: 1,
  pageSize: 10,
  roleFilter: "all",
  statusFilter: "all",
  searchTerm: "",
  dataCache: {}, // Store cached pages indexed by query parameters
  rolesLoaded: false, // New flag to track if roles have been loaded
};

// Helper function to create cache keys
const createCacheKey = (
  page,
  limit,
  roleFilter,
  statusFilter,
  searchParams
) => {
  const searchKey = searchParams
    ? `_search_${searchParams.type}_${searchParams.term}`
    : "";
  return `page${page}_limit${limit}_role${roleFilter}_status${statusFilter}${searchKey}`;
};

// Create the slice
const employeeSlice = createSlice({
  name: "employees",
  initialState,
  reducers: {
    setRoleFilter: (state, action) => {
      state.roleFilter = action.payload;
      state.currentPage = 1; // Reset to page 1 when filter changes
    },
    setStatusFilter: (state, action) => {
      state.statusFilter = action.payload;
      state.currentPage = 1; // Reset to page 1 when filter changes
    },
    setSearchResults: (state, action) => {
      state.searchTerm = action.payload;
      state.currentPage = 1; // Reset to page 1 when search changes
    },
    setCurrentPage: (state, action) => {
      state.currentPage = action.payload;
    },
    setPageSize: (state, action) => {
      state.pageSize = action.payload;
      state.currentPage = 1; // Reset to page 1 when page size changes
      // Clear cache when page size changes as all cached pages are invalid
      state.dataCache = {};
    },
    clearCache: (state) => {
      state.dataCache = {};
    },
    // Reset all filters
    clearFilters: (state) => {
      state.roleFilter = "all";
      state.statusFilter = "all";
      state.searchTerm = "";
      state.currentPage = 1;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch roles cases
      .addCase(fetchRoles.pending, (state) => {
        // Don't set loading=true here to avoid spinner when only fetching roles
        state.error = null;
      })
      .addCase(fetchRoles.fulfilled, (state, action) => {
        state.roles = action.payload || [];
        state.rolesLoaded = true; // Mark roles as loaded
        console.log("Roles loaded:", state.roles.length);
      })
      .addCase(fetchRoles.rejected, (state, action) => {
        state.error = action.payload || "Failed to fetch roles";
        console.error("Failed to fetch roles:", action.payload);
      })

      // Fetch employees cases
      .addCase(fetchEmployees.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEmployees.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;

        // If data is from cache, just update the UI state
        if (action.payload.fromCache) {
          state.employees = action.payload.employees;
          state.filteredEmployees = action.payload.employees;
          state.totalCount = action.payload.totalCount;
          state.currentPage = action.payload.currentPage;
          state.totalPages = action.payload.totalPages;
          state.pageSize = action.payload.pageSize;
          return;
        }

        // For new data, update both UI state and cache
        const {
          employees,
          totalCount,
          currentPage,
          totalPages,
          pageSize,
          cacheKey,
        } = action.payload;

        // Update state with the response data
        state.employees = employees || [];
        state.filteredEmployees = employees || [];
        state.totalCount = totalCount || 0;
        state.currentPage = currentPage || 1;
        state.totalPages = totalPages || 1;
        state.pageSize = pageSize || 10;

        // Store in cache if we have a cache key
        if (cacheKey) {
          state.dataCache[cacheKey] = {
            employees,
            totalCount,
            currentPage,
            totalPages,
            pageSize,
          };
        }
      })
      .addCase(fetchEmployees.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch employees";
        console.error("Failed to fetch employees:", action.payload);
      })

      // Update status cases
      .addCase(updateEmployeeStatus.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateEmployeeStatus.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;

        // Since status has changed, clear the cache
        state.dataCache = {};

        // If we're filtering by status, we don't need to update the local state
        // because the server will return the filtered list on next fetch
        if (state.statusFilter === "all") {
          // Only update local state if we're showing all employees
          if (action.payload?.userID) {
            const index = state.employees.findIndex(
              (emp) => emp.userID === action.payload.userID
            );
            if (index !== -1) {
              state.employees[index] = {
                ...state.employees[index],
                isActive: action.payload.isActive,
              };
              state.filteredEmployees = [...state.employees];
            }
          }
        }
      })
      .addCase(updateEmployeeStatus.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to update employee status";
      })

      // Update role cases
      .addCase(updateEmployeeRole.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateEmployeeRole.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
        // Clear cache since role data has changed
        state.dataCache = {};
      })
      .addCase(updateEmployeeRole.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to update employee role";
      })

      // Handle clear state actions
      .addCase(clearEmployeeState, () => {
        return initialState;
      })
      .addCase(clearPageCache, (state) => {
        state.dataCache = {};
      });
  },
});

// Selector to check if roles are already loaded
export const selectHasRolesLoaded = (state) =>
  state.employees.rolesLoaded && state.employees.roles.length > 0;

export const {
  setRoleFilter,
  setStatusFilter,
  setSearchResults,
  setCurrentPage,
  setPageSize,
  clearCache,
  clearFilters,
} = employeeSlice.actions;

export default employeeSlice.reducer;
