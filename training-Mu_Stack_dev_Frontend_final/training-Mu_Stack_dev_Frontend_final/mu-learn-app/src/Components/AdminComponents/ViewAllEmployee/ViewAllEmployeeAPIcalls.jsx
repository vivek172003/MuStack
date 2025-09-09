import axios from "axios";

// Define a single base URL for all employee-related endpoints
const API_BASE = import.meta.env.VITE_API_All_EMPLOYEE;

// Track ongoing requests to prevent duplicates
const pendingRequests = {};

// Create axios instance with default config
const createApiClient = () => {
  const apiClient = axios.create({
    headers: {
      "Content-Type": "application/json",
    },
  });

  // Add request interceptor to include authorization token when available
  apiClient.interceptors.request.use(
    (config) => {
      // Try to get session ID from localStorage as a fallback
      const sessionID = sessionStorage.getItem("sessionID");
      if (sessionID) {
        config.headers.Authorization = `Bearer ${sessionID}`;
      }
      return config;
    },
    (error) => {
      // If error is already an Error object, use it directly
      if (error instanceof Error) {
        return Promise.reject(error);
      }
      // Otherwise, wrap it in an Error object
      return Promise.reject(new Error(typeof error === 'string' ? error : 'API request failed'));
    }
  );

  return apiClient;
};

const employeeService = {
  getEmployeesByRole: async (roleType, page, limit, sessionID) => {
    const response = await axios.get(`${API_BASE}/filter/role/`, {
      params: { page, limit },
      headers: { Authorization: `Bearer ${sessionID}` },
    });
    return {
      employees: response.data.responseBody,
      totalCount: response.data.pagination.totalCount,
      currentPage: response.data.pagination.currentPage,
      pageSize: response.data.pagination.pageSize,
      totalPages: response.data.pagination.totalPages,
    };
  },

  getEmployeesByStatus: async (statusType, page, limit, sessionID) => {
    const response = await axios.get(
      `${API_BASE}/filter/status/${statusType}`,
      {
        params: { page, limit },
        headers: { Authorization: `Bearer ${sessionID}` },
      }
    );
    return {
      employees: response.data.responseBody,
      totalCount: response.data.pagination.totalCount,
      currentPage: response.data.pagination.currentPage,
      pageSize: response.data.pagination.pageSize,
      totalPages: response.data.pagination.totalPages,
    };
  },

  searchEmployees: async (searchParams, page, limit, sessionID) => {
    try {
      const apiClient = createApiClient();

      if (sessionID) {
        apiClient.defaults.headers.Authorization = `Bearer ${sessionID}`;
      }

      console.log(
        `Global search of employees with params: ${JSON.stringify(
          searchParams
        )}, page: ${page}, limit: ${limit}`
      );

      // Map the search parameter type to the appropriate API query parameter
      const mappedParams = {};
      if (searchParams.type === "name" && searchParams.term) {
        mappedParams.name = searchParams.term;
      } else if (searchParams.type === "employeeID" && searchParams.term) {
        mappedParams.employeeID = searchParams.term;
      } else if (searchParams.type === "email" && searchParams.term) {
        mappedParams.email = searchParams.term;
      } else if (searchParams.type === "role" && searchParams.term) {
        mappedParams.role = searchParams.term;
      } else if (searchParams.type === "userID" && searchParams.term) {
        mappedParams.userID = parseInt(searchParams.term);
      }

      const response = await apiClient.get(`${API_BASE}/search`, {
        params: {
          ...mappedParams,
          page,
          limit,
        },
      });

      if (!response.data) {
        throw new Error("No search results returned from API");
      }

      return {
        employees: response.data.responseBody || [],
        totalCount: response.data.pagination?.totalCount || 0,
        currentPage: parseInt(response.data.pagination?.currentPage) || page,
        pageSize: parseInt(response.data.pagination?.pageSize) || limit,
        totalPages:
          parseInt(response.data.pagination?.totalPages) ||
          Math.ceil((response.data.pagination?.totalCount || 0) / limit),
      };
    } catch (error) {
      console.error("Error searching employees:", error);
      throw error;
    }
  },

  getEmployees: async (params = {}, sessionID = null) => {
    try {
      const apiClient = createApiClient();

      // If a session ID is passed, use it
      if (sessionID) {
        apiClient.defaults.headers.Authorization = `Bearer ${sessionID}`;
      }

      // Extract params with defaults
      const {
        page = 1,
        limit = 10,
        roleFilter,
        statusFilter,
        searchParams,
      } = typeof params === "object" ? params : { page: params, limit: 10 };

      // Create request key
      const requestKey = `employees_${page}_${limit}_${roleFilter || "all"}_${
        statusFilter || "all"
      }_${JSON.stringify(searchParams) || "none"}`;

      // Check if this exact request is already pending
      if (pendingRequests[requestKey]) {
        console.log(`Skipping duplicate request: ${requestKey}`);
        return pendingRequests[requestKey];
      }

      console.log(
        `Fetching employees: Page ${page}, Limit ${limit}, Role: ${
          roleFilter || "all"
        }, Status: ${statusFilter || "all"}`
      );

      // Store the promise
      pendingRequests[requestKey] = (async () => {
        try {
          let response;

          // IMPORTANT: Capitalize the first letter of status filter
          if (statusFilter && statusFilter !== "all") {
            // Convert to proper case (first letter uppercase, rest lowercase)
            const formattedStatus =
              statusFilter.charAt(0).toUpperCase() +
              statusFilter.slice(1).toLowerCase();
            console.log(`Filtering by status: ${formattedStatus}`);

            response = await apiClient.get(
              `${API_BASE}?statusType=${formattedStatus}`,
              {
                params: { page, limit },
              }
            );
          } else if (roleFilter && roleFilter !== "all") {
            console.log(`Filtering by role: ${roleFilter}`);
            response = await apiClient.get(
              `${API_BASE}?roleType=${roleFilter}`,
              {
                params: { page, limit },
              }
            );
          }
          // SEARCH: Check if we're searching
          else if (searchParams?.term) {
            console.log(`Searching with params:`, searchParams);
            const searchQueryParams = {};

            // Map search type to proper query param
            switch (searchParams.type) {
              case "name":
                searchQueryParams.name = searchParams.term;
                break;
              case "employeeID":
                searchQueryParams.employeeID = searchParams.term;
                break;
              case "email":
                searchQueryParams.email = searchParams.term;
                break;
              case "role":
                searchQueryParams.role = searchParams.term;
                break;
              default:
                searchQueryParams.name = searchParams.term;
            }

            response = await apiClient.get(`${API_BASE}/search`, {
              params: { ...searchQueryParams, page, limit },
            });
          }
          // DEFAULT: Get all employees with pagination
          else {
            console.log("Getting all employees");
            response = await apiClient.get(`${API_BASE}`, {
              params: { page, limit },
            });
          }

          if (!response.data) {
            throw new Error("No data returned from API");
          }

          // Parse response data
          const data = response.data;
          const employees = data.responseBody || [];
          const pagination = data.pagination || {};

          return {
            employees,
            totalCount: pagination.totalCount || employees.length,
            currentPage: parseInt(pagination.currentPage) || page,
            totalPages:
              pagination.totalPages ||
              Math.ceil((pagination.totalCount || employees.length) / limit),
            pageSize: parseInt(pagination.pageSize) || limit,
          };
        } finally {
          // Clean up pending request entry
          delete pendingRequests[requestKey];
        }
      })();

      return await pendingRequests[requestKey];
    } catch (error) {
      console.error("Error fetching employees:", error);
      throw error;
    }
  },

  // Get all roles - this might need to keep using a separate endpoint if the roles API is different
  getRoles: async (sessionID = null) => {
    try {
      const apiClient = createApiClient();
      const ROLES_API = import.meta.env.VITE_API_ROLES; // Keep separate only if truly needed

      if (sessionID) {
        apiClient.defaults.headers.Authorization = `Bearer ${sessionID}`;
      }

      console.log("Fetching all available roles");
      const response = await apiClient.get(ROLES_API);

      console.log("Raw roles response:", response);

      // Handle different response structures
      let roles;

      if (response.data) {
        // If the API returns roles directly in data
        if (Array.isArray(response.data)) {
          roles = response.data;
        }
        // If the API wraps roles in responseBody
        else if (
          response.data.responseBody &&
          Array.isArray(response.data.responseBody)
        ) {
          roles = response.data.responseBody;
        }
        // If there's some other structure with a data property
        else if (response.data.data && Array.isArray(response.data.data)) {
          roles = response.data.data;
        } else {
          console.error("Unexpected roles response structure:", response.data);
          roles = []; // Default to empty array
        }
      } else {
        roles = [];
      }

      console.log("Processed roles:", roles);
      return roles;
    } catch (error) {
      console.error("Error fetching roles:", error);
      // Return empty array instead of throwing error
      return [];
    }
  },

  // Update employee role
  updateEmployeeRole: async (userID, roleID, updatedBy, sessionID = null) => {
    try {
      const apiClient = createApiClient();
      if (sessionID) {
        apiClient.defaults.headers.Authorization = `Bearer ${sessionID}`;
      }

      // Prepare request payload - include userID in the payload
      const payload = {
        userID,
        roleID,
        updatedBy,
      };

      console.log("Sending role update payload:", payload);

      // Send request to update role
      const response = await apiClient.patch(
        `${import.meta.env.VITE_API_EMPLOYEE_ROLE}`,
        payload
      );

      if (!response.data) {
        throw new Error("Failed to update employee role");
      }

      return {
        success: true,
        message: response.data.message || "Role updated successfully",
      };
    } catch (error) {
      console.error("Error updating employee role:", error);
      throw error;
    }
  },

  // Update status of employee
  updateEmployeeStatus: async (payload, sessionID = null) => {
    try {
      const apiClient = createApiClient();

      // If a session ID is provided, set it in the Authorization header
      if (sessionID) {
        apiClient.defaults.headers.Authorization = `Bearer ${sessionID}`;
      }

      // Log the payload for debugging purposes
      console.log("Updating employee status with payload:", payload);

      // Make the API call to update the employee status
      const response = await apiClient.patch(`${API_BASE}/status`, payload);
      console.log(response.data);

      // Return the API response
      return response.data;
    } catch (error) {
      console.error("Failed to update employee status:", error);
      throw error;
    }
  },
};

export default employeeService;
