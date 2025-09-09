import axios from "axios";

// Create axios instance with default configurations
const apiClient = axios.create({
  headers: {
    "Content-Type": "application/json",
  },
});

// Set auth token dynamically when available
export const setAuthToken = (token) => {
  if (token) {
    apiClient.defaults.headers.common["Authorization"] = `Bearer ${token}`;
  } else {
    delete apiClient.defaults.headers.common["Authorization"];
  }
};

// User request related API calls
export const fetchRoles = async (sessionID) => {
  if (!import.meta.env.VITE_API_ROLES) {
    throw new Error("Missing VITE_API_ROLES environment variable");
  }

  setAuthToken(sessionID);
  const response = await apiClient.get(import.meta.env.VITE_API_ROLES);

  if (!Array.isArray(response.data)) {
    throw new Error("Roles data is not an array");
  }

  return response.data;
};

export const fetchPendingRequests = async (page = 1, limit = 10) => {
  if (!import.meta.env.VITE_API_VIEW_REQUEST_API) {
    throw new Error("Missing VITE_API_VIEW_REQUEST_API environment variable");
  }

  const response = await apiClient.get(
    `${import.meta.env.VITE_API_VIEW_REQUEST_API}?page=${page}&limit=${limit}`
  );

  if (!response.data?.items) {
    throw new Error("Invalid response format from API");
  }

  return response.data;
};

export const fetchDeclinedRequests = async (
  sessionID,
  page = 1,
  limit = 10
) => {
  console.log("fetching declined users...");
  const response = await apiClient.get(
    `${
      import.meta.env.VITE_API_VIEW_REQUEST_API
    }?declinedUsers=true&page=${page}&limit=${limit}`,
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionID}`,
      },
    }
  );

  if (!response.data?.items) {
    throw new Error("Invalid response format from API");
  }

  return response.data;
};

// Add this new API call function
export const searchRequests = async (
  searchTerm,
  searchFields = ["employeeName", "employeeID", "email"],
  isDeclined = false,
  page = 1,
  limit = 10
) => {
  try {
    if (searchTerm?.trim() === "") {
      throw new Error("Search term is required");
    }

    if (!import.meta.env.VITE_API_VIEW_REQUEST_API) {
      throw new Error("Missing VITE_API_VIEW_REQUEST_API environment variable");
    }

    // Convert searchFields array to comma-separated string
    const fieldsParam = searchFields.join(",");

    const url = `${
      import.meta.env.VITE_API_VIEW_REQUEST_API
    }/search?term=${encodeURIComponent(searchTerm)}&fields=${encodeURIComponent(
      fieldsParam
    )}&declinedUsers=${isDeclined}&page=${page}&limit=${limit}`;

    console.log(`Searching with URL: ${url}`);

    const response = await apiClient.get(url);

    if (!response.data?.items) {
      console.error("Invalid response format:", response.data);
      throw new Error("Invalid response format from API");
    }

    console.log(
      `Search found ${response.data.items.length} results out of ${response.data.meta.totalItems} total matches on page ${page}`
    );
    return response.data;
  } catch (error) {
    console.error("Error searching requests:", error);
    throw error;
  }
};

// Unified API for processing requests (approve or decline)
export const processUserRequest = async (requestData) => {
  const apiUrl = import.meta.env.VITE_API_APPROVE_DECLINE_REQUEST_API;

  if (!apiUrl) {
    console.error("API URL for approving/declining request is not defined.");
    throw new Error("Missing API endpoint.");
  }

  const response = await apiClient.patch(apiUrl, requestData);
  return response.data;
};

// For backward compatibility - these will use the new unified endpoint
export const approveUserRequest = async (approvalData) => {
  const processData = {
    userRequestID: approvalData.userRequestID,
    action: "approve",
    roleName: approvalData.roleName,
    actionTakerID: approvalData.actionTakerID,
  };

  return processUserRequest(processData);
};

export const declineUserRequest = async (declineData) => {
  const processData = {
    userRequestID: declineData.userRequestID,
    action: "decline",
    requestStatusComment: declineData.requestStatusComment,
  };

  return processUserRequest(processData);
};
