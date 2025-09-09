import { describe, it, expect, vi } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import axios from 'axios';
import roleTasksReducer, {
  fetchRoles,
  fetchFunctionalities,
  addRole,
  updateRoleStatus,
  updateRoleDetails,
  selectRoles,
  selectFunctionalities,
  selectLoadingRoles,
  selectErrorRoles,
  selectLoadingFunctions,
  selectErrorFunctions,
  selectRolesFetched,
  selectFunctionsFetched,
} from '../roleTasksSlice';

// Mock axios
vi.mock('axios');

describe('roleTasksSlice', () => {
  it('should handle fetchRoles fulfilled action', async () => {
    // Mock the API response
    const rolesData = [{ roleID: 1, roleName: 'Admin', isActive: true }];
    axios.get.mockResolvedValueOnce({ status: 200, data: rolesData });

    const store = configureStore({ reducer: { roleTasks: roleTasksReducer } });

    // Dispatch the fetchRoles action
    await store.dispatch(fetchRoles('sessionID'));

    const state = store.getState().roleTasks;
    expect(state.loadingRoles).toBe(false);
    expect(state.roles).toEqual(rolesData);
    expect(state.rolesFetched).toBe(true);
    expect(state.errorRoles).toBeNull();
  });

  it('should handle fetchRoles rejected action', async () => {
    // Mock an API error
    axios.get.mockRejectedValueOnce(new Error('Failed to fetch roles'));

    const store = configureStore({ reducer: { roleTasks: roleTasksReducer } });

    // Dispatch the fetchRoles action
    await store.dispatch(fetchRoles('sessionID'));

    const state = store.getState().roleTasks;
    expect(state.loadingRoles).toBe(false);
    expect(state.roles).toEqual([]);
    expect(state.rolesFetched).toBe(false);
    expect(state.errorRoles).toBe('Failed to fetch roles');
  });

  it('should handle fetchFunctionalities fulfilled action', async () => {
    const functionalitiesData = [
      { functionID: 1, functionName: 'View' },
      { functionID: 2, functionName: 'Edit' },
    ];
    axios.get.mockResolvedValueOnce({ status: 200, data: functionalitiesData });

    const store = configureStore({ reducer: { roleTasks: roleTasksReducer } });

    await store.dispatch(fetchFunctionalities('sessionID'));

    const state = store.getState().roleTasks;
    expect(state.loadingFunctions).toBe(false);
    expect(state.functionalities).toEqual(functionalitiesData);
    expect(state.functionsFetched).toBe(true);
    expect(state.errorFunctions).toBeNull();
  });

  it('should handle fetchFunctionalities rejected action', async () => {
    axios.get.mockRejectedValueOnce(new Error('Failed to fetch functionalities'));

    const store = configureStore({ reducer: { roleTasks: roleTasksReducer } });

    await store.dispatch(fetchFunctionalities('sessionID'));

    const state = store.getState().roleTasks;
    expect(state.loadingFunctions).toBe(false);
    expect(state.functionalities).toEqual([]);
    expect(state.functionsFetched).toBe(false);
    expect(state.errorFunctions).toBe('Failed to fetch functionalities');
  });

  it('should handle addRole fulfilled action', async () => {
    const newRole = {
      roleName: 'Manager',
      functionIDs: [1, 2], // Function IDs for View and Edit
      sessionID: 'sessionID',
    };
  
    const newRoleData = {
      roleID: 2,
      roleName: 'Manager',
      isActive: true,
      createdDate: new Date(),
      functions: [
        { functionID: 1, functionName: 'View' },
        { functionID: 2, functionName: 'Edit' },
      ],
    };
  
    // Mock the response from the API
    axios.post.mockResolvedValueOnce({
      status: 201,
      data: { roleID: 2 },
    });
  
    // Mock the response for functions based on the function IDs
    axios.get.mockResolvedValueOnce({
      status: 200,
      data: [
        { functionID: 1, functionName: 'View' },
        { functionID: 2, functionName: 'Edit' },
      ],
    });
  
    const store = configureStore({ reducer: { roleTasks: roleTasksReducer } });
  
    // Dispatch addRole action to add the role
    await store.dispatch(addRole(newRole));
  
    // Fetch functionalities based on function IDs
    await store.dispatch(fetchFunctionalities(newRole.sessionID));
  
    const state = store.getState().roleTasks;
    const role = state.roles.find((r) => r.roleID === newRoleData.roleID);
  
    // Ensure the functions are populated correctly
    expect(role.functions).toEqual(newRoleData.functions);
  });
  
  
  it('should handle addRole rejected action', async () => {
    const newRole = {
      roleName: 'Manager',
      functionIDs: [1, 2],
      sessionID: 'sessionID',
    };

    axios.post.mockRejectedValueOnce(new Error('Failed to add role'));

    const store = configureStore({ reducer: { roleTasks: roleTasksReducer } });

    await store.dispatch(addRole(newRole));

    // Expect the state to not have changed
    const state = store.getState().roleTasks;
    expect(state.roles).toHaveLength(0);  // As no role was added
  });

  it('should handle updateRoleStatus fulfilled action', async () => {
    const updatedRole = {
      roleID: 1,
      isActive: false,
      updatedDate: new Date(),
      comments: 'Inactive due to policy change',
    };
  
    // Mock role data
    const roleData = {
      roleID: 1,
      roleName: 'Admin',
      isActive: true,
      functions: [
        { functionID: 1, functionName: 'View' },
      ],
    };
  
    // Ensure role exists before updating
    axios.get.mockResolvedValueOnce({
      status: 200,
      data: [roleData],
    });
  
    axios.patch.mockResolvedValueOnce({ status: 200 });
  
    const store = configureStore({ reducer: { roleTasks: roleTasksReducer } });
  
    // Dispatch the fetchRoles first to add role to the store
    await store.dispatch(fetchRoles('sessionID'));
  
    // Dispatch updateRoleStatus
    await store.dispatch(updateRoleStatus(updatedRole));
  
    const state = store.getState().roleTasks;
    const updated = state.roles.find((role) => role.roleID === updatedRole.roleID);
  
    expect(updated.isActive).toBe(false);
    expect(updated.comments).toBe(updatedRole.comments);
  });
  
  it('should handle updateRoleDetails fulfilled action', async () => {
    const updatedDetails = {
      roleID: 1,
      roleName: 'Admin',
      functionIDs: [1, 2],
      sessionID: 'sessionID',
      updatedDate: new Date(),
    };
  
    const updatedRoleData = {
      roleID: 1,
      roleName: 'Admin',
      functions: [
        { functionID: 1, functionName: 'View' },
        { functionID: 2, functionName: 'Edit' },
      ],
      updatedDate: updatedDetails.updatedDate,
    };
  
    // Ensure role exists before updating
    axios.get.mockResolvedValueOnce({
      status: 200,
      data: [{ roleID: 1, roleName: 'Admin', functions: [updatedRoleData.functions] }],
    });
  
    axios.put.mockResolvedValueOnce({ status: 200 });
  
    const store = configureStore({ reducer: { roleTasks: roleTasksReducer } });
  
    // Dispatch the fetchRoles first to add role to the store
    await store.dispatch(fetchRoles('sessionID'));
  
    // Dispatch the updateRoleDetails action
    await store.dispatch(updateRoleDetails(updatedDetails));
  
    const state = store.getState().roleTasks;
    const updated = state.roles.find((role) => role.roleID === updatedRoleData.roleID);
  
    expect(updated.roleName).toBe(updatedRoleData.roleName);
    expect(updated.functions).toEqual(updatedRoleData.functions);
  });
  

  it('should handle reducers and selectors correctly', () => {
    const state = {
      roleTasks: {
        roles: [{ roleID: 1, roleName: 'Admin', isActive: true }],
        functionalities: [{ functionID: 1, functionName: 'View' }],
        loadingRoles: false,
        errorRoles: null,
        loadingFunctions: false,
        errorFunctions: null,
        rolesFetched: true,
        functionsFetched: true,
      },
    };

    expect(selectRoles(state)).toEqual(state.roleTasks.roles);
    expect(selectFunctionalities(state)).toEqual(state.roleTasks.functionalities);
    expect(selectLoadingRoles(state)).toBe(state.roleTasks.loadingRoles);
    expect(selectErrorRoles(state)).toBe(state.roleTasks.errorRoles);
    expect(selectLoadingFunctions(state)).toBe(state.roleTasks.loadingFunctions);
    expect(selectErrorFunctions(state)).toBe(state.roleTasks.errorFunctions);
    expect(selectRolesFetched(state)).toBe(state.roleTasks.rolesFetched);
    expect(selectFunctionsFetched(state)).toBe(state.roleTasks.functionsFetched);
  });
});
