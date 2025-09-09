import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

const initialState = {
  roles: [],
  functionalities: [],
  loadingRoles: false,
  errorRoles: null,
  loadingFunctions: false,
  errorFunctions: null,
  rolesFetched: false,
  functionsFetched: false,
};

export const fetchRoles = createAsyncThunk(
  "roleTasks/fetchRoles",
  async (sessionID, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_ROLES}`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionID}`,
        },
      });
      if (response.status !== 200) {
        throw new Error(
          `Failed to fetch roles: ${response.status} ${response.statusText}`
        );
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  },
);

export const fetchFunctionalities = createAsyncThunk(
  "roleTasks/fetchFunctionalities",
  async (sessionID, { rejectWithValue }) => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_FUNCTIONS}`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );
      if (response.status !== 200) {
        throw new Error(
          `Failed to fetch functionalities: ${response.status} ${response.statusText}`
        );
      }
      return response.data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  },
  {
    condition: (sessionID, { getState }) => {
      const { roleTasks } = getState();
      return !roleTasks.functionsFetched;
    },
  }
);
export const addRole = createAsyncThunk(
  "roleTasks/addRole",
  async (
    { roleName, functionIDs, sessionID },
    { rejectWithValue, getState }
  ) => {
    try {
      const payload = {
        roleName: roleName.trim(),
        // isActive: true, // Explicitly set isActive to true on creation
        functionIDs: functionIDs,
      };

      const response = await axios.post(
        `${import.meta.env.VITE_API_ROLES}`,
        payload,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );

      if (response.status !== 201) {
        throw new Error(
          `Failed to add role: ${response.status} ${response.statusText}`
        );
      }
      console.log("response:", response);

      const { roleTasks } = getState();
      const newRoleFunctions = roleTasks.functionalities
        .filter((f) => functionIDs.includes(f.functionID))
        .map((f) => ({
          functionID: f.functionID,
          functionName: f.funcName || f.functionName,
        }));

      return {
        roleID: response.data.roleID, // Assuming your backend returns the role ID
        roleName: roleName.trim(),
        isActive: true, // Ensure the new role in state is active
        createdDate: new Date(), // Assuming your backend returns the creation date
        functions: newRoleFunctions,
      };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateRoleStatus = createAsyncThunk(
  "roleTasks/updateRoleStatus",
  async (
    { roleID, isActive, updatedDate, sessionID, comments },
    { rejectWithValue }
  ) => {
    try {
      const response = await axios.patch(
        // Changed to axios.delete
        `${import.meta.env.VITE_API_ROLES}`,
        {
          roleID: roleID,
          isActive: isActive,
          comments: comments
        },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );
      if (response.status !== 200) {
        throw new Error(
          `Failed to update role status: ${response.status} ${response.statusText}`
        );
      }
      return { roleID, isActive, comments, updatedDate };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateRoleDetails = createAsyncThunk(
  "roleTasks/updateRoleDetails",
  async (
    { roleID, roleName, functionIDs, sessionID, updatedDate },
    { rejectWithValue, getState }
  ) => {
    try {
      const response = await axios.put(
        `${import.meta.env.VITE_API_ROLES}`,
        {
          roleID: roleID,
          roleName: roleName,
          functionIDs: functionIDs,
        },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );
      if (response.status !== 200) {
        throw new Error(
          `Failed to update role details: ${response.status} ${response.statusText}`
        );
      }
      const { roleTasks } = getState();
      const updatedFunctions = roleTasks.functionalities
        .filter((f) => functionIDs.includes(f.functionID))
        .map((f) => ({
          functionID: f.functionID,
          functionName: f.funcName || f.functionName,
        }));
      return { roleID, roleName, functions: updatedFunctions, updatedDate }; // Return updatedDate
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const roleTasksSlice = createSlice({
  name: "roleTasks",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchRoles.pending, (state) => {
        state.loadingRoles = true;
        state.errorRoles = null;
      })
      .addCase(fetchRoles.fulfilled, (state, action) => {
        state.loadingRoles = false;
        state.roles = action.payload;
        state.rolesFetched = true;
        state.errorRoles = null;
      })
      .addCase(fetchRoles.rejected, (state, action) => {
        state.loadingRoles = false;
        state.errorRoles = action.payload;
        state.roles = [];
        state.rolesFetched = false;
      })
      .addCase(fetchFunctionalities.pending, (state) => {
        state.loadingFunctions = true;
        state.errorFunctions = null;
      })
      .addCase(fetchFunctionalities.fulfilled, (state, action) => {
        state.loadingFunctions = false;
        state.functionalities = action.payload;
        state.functionsFetched = true;
        state.errorFunctions = null;
      })
      .addCase(fetchFunctionalities.rejected, (state, action) => {
        state.loadingFunctions = false;
        state.errorFunctions = action.payload;
        state.functionalities = [];
        state.functionsFetched = false;
      })
      .addCase(addRole.pending, () => {
        // Optionally add loading state if needed
      })
      .addCase(addRole.fulfilled, (state, action) => {
        state.roles.push(action.payload);
      })
      .addCase(addRole.rejected, (state, action) => {
        console.error("Error adding role:", action.payload);
        // Optionally handle error in UI
      })
      .addCase(updateRoleStatus.fulfilled, (state, action) => {
        state.roles = state.roles.map((role) =>
          role.roleID === action.payload.roleID
            ? {
                ...role,
                isActive: action.payload.isActive,
                updatedDate: action.payload.updatedDate,
                comments: action.payload.comments,
              }
            : role
        );
      })
      .addCase(updateRoleStatus.rejected, (state, action) => {
        console.error("Error updating role status:", action.payload);
        // Optionally handle error in UI (e.g., show a specific error message)
      })
      .addCase(updateRoleDetails.fulfilled, (state, action) => {
        state.roles = state.roles.map((role) =>
          role.roleID === action.payload.roleID
            ? {
                ...role,
                roleName: action.payload.roleName,
                functions: action.payload.functions,
                updatedDate: action.payload.updatedDate,
              }
            : role
        );
      })
      .addCase(updateRoleDetails.rejected, (state, action) => {
        console.error("Error updating role details:", action.payload);
        // Optionally handle error in UI
      });
  },
});

export const selectRoles = (state) => state.roleTasks.roles;
export const selectFunctionalities = (state) => state.roleTasks.functionalities;
export const selectLoadingRoles = (state) => state.roleTasks.loadingRoles;
export const selectErrorRoles = (state) => state.roleTasks.errorRoles;
export const selectLoadingFunctions = (state) =>
  state.roleTasks.loadingFunctions;
export const selectErrorFunctions = (state) => state.roleTasks.errorFunctions;
export const selectRolesFetched = (state) => state.roleTasks.rolesFetched;
export const selectFunctionsFetched = (state) =>
  state.roleTasks.functionsFetched;
export default roleTasksSlice.reducer;

