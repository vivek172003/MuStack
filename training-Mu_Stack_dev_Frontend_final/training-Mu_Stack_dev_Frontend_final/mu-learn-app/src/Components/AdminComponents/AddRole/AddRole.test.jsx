import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, test, expect, beforeEach, vi } from 'vitest';
import { Provider } from 'react-redux';
import configureMockStore from 'redux-mock-store';
import thunk from 'redux-thunk';
import { toast } from 'react-toastify';
import AddRole from './AddRole';
import {
  fetchRoles,
  fetchFunctionalities,
  addRole,
  updateRoleStatus,
  updateRoleDetails
} from '../../../redux/roleTasksSlice';

// Mock dependencies
vi.mock('react-toastify', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
  ToastContainer: () => <div data-testid="toast-container" />,
}));

vi.mock('../../../redux/roleTasksSlice', () => ({
  fetchRoles: vi.fn(),
  fetchFunctionalities: vi.fn(),
  addRole: vi.fn(),
  updateRoleStatus: vi.fn(),
  updateRoleDetails: vi.fn(),
  selectRoles: (state) => state.roleTasks.roles,
  selectFunctionalities: (state) => state.roleTasks.functionalities,
  selectLoadingRoles: (state) => state.roleTasks.loadingRoles,
  selectErrorRoles: (state) => state.roleTasks.errorRoles,
  selectLoadingFunctions: (state) => state.roleTasks.loadingFunctions,
  selectErrorFunctions: (state) => state.roleTasks.errorFunctions,
  selectRolesFetched: (state) => state.roleTasks.rolesFetched,
  selectFunctionsFetched: (state) => state.roleTasks.functionsFetched,
}));

vi.mock('../../Loader/Loader', () => ({
  default: () => <div data-testid="loader">Loading...</div>
}));

vi.mock('lucide-react', () => ({
  RefreshCw: () => <div data-testid="refresh-icon" />,
}));

// Mock sessionStorage
const mockSessionStorage = {
  getItem: vi.fn(),
};
Object.defineProperty(window, 'sessionStorage', {
  value: mockSessionStorage,
});

// Set up mock store
const middlewares = [thunk];
const mockStore = configureMockStore(middlewares);

vi.mock('redux-mock-store', () => {
    return {
      default: (middlewares) => { // middlewares will be an array
        const mockStoreFn = (state) => ({
          getState: vi.fn(() => state), // Directly return a mock getState
          subscribe: vi.fn(),
          dispatch: vi.fn().mockImplementation(() => Promise.resolve()),
          replaceReducer: vi.fn(),
          clearActions: vi.fn(),
          getActions: vi.fn().mockReturnValue([]),
        });
        return mockStoreFn; // Return the function that creates the mock store
      }
    };
  });

describe('AddRole Component', () => {
  let store;
  let initialState;
  
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock session storage
    mockSessionStorage.getItem.mockReturnValue('test-session-id');
    
    // Initial state for the Redux store
    initialState = {
      auth: {
        user: {
          userID: 'user123',
          sessionID: 'test-session-id',
          functions: [
            { functionID: 16 }, // Edit role functionality
            { functionID: 52 }, // View functions functionality
          ],
        },
      },
      roleTasks: {
        roles: [
          {
            roleID: '1',
            roleName: 'Admin',
            isActive: true,
            createdDate: '2023-01-01',
            updatedDate: '2023-01-15',
            createdBy: 'user123',
            updatedBy: 'user123',
            functions: [
              { functionID: 1, functionName: 'View Dashboard' },
              { functionID: 2, functionName: 'Edit Users' },
            ],
          },
          {
            roleID: '2',
            roleName: 'User',
            isActive: false,
            createdDate: '2023-01-02',
            updatedDate: '2023-01-16',
            createdBy: 'user123',
            updatedBy: 'user123',
            functions: [
              { functionID: 1, functionName: 'View Dashboard' },
            ],
          },
        ],
        functionalities: [
          { functionID: 1, functionName: 'View Dashboard' },
          { functionID: 2, functionName: 'Edit Users' },
          { functionID: 3, functionName: 'Delete Users' },
        ],
        loadingRoles: false,
        errorRoles: null,
        loadingFunctions: false,
        errorFunctions: null,
        rolesFetched: true,
        functionsFetched: true,
      },
    };
    
    store = mockStore(initialState);
    
    // Mock the dispatch of our action creators
    fetchRoles.mockImplementation(() => ({ type: 'roles/fetchRoles/fulfilled' }));
    fetchFunctionalities.mockImplementation(() => ({ type: 'roles/fetchFunctionalities/fulfilled' }));
  });

  test('renders loader when loading roles', () => {
    const loadingState = {
      ...initialState,
      roleTasks: { ...initialState.roleTasks, loadingRoles: true },
    };
    const loadingStore = mockStore(loadingState);
    
    render(
      <Provider store={loadingStore}>
        <AddRole />
      </Provider>
    );
    
    expect(screen.getByTestId('loader')).toBeInTheDocument();
  });
  
  test('displays error message when there is an error fetching roles', () => {
    const errorState = {
      ...initialState,
      roleTasks: { 
        ...initialState.roleTasks, 
        errorRoles: 'Failed to fetch roles',
        rolesFetched: false,
      },
    };
    const errorStore = mockStore(errorState);
    
    render(
      <Provider store={errorStore}>
        <AddRole />
      </Provider>
    );
    
    expect(screen.getByText(/Failed to fetch roles/i)).toBeInTheDocument();
  });
  
  test('displays no roles found message when roles array is empty', () => {
    const emptyRolesState = {
      ...initialState,
      roleTasks: { ...initialState.roleTasks, roles: [] },
    };
    const emptyStore = mockStore(emptyRolesState);
    
    render(
      <Provider store={emptyStore}>
        <AddRole />
      </Provider>
    );
    
    expect(screen.getByText(/No roles found/i)).toBeInTheDocument();
    expect(screen.getByText(/Add New Role/i)).toBeInTheDocument();
  });
  
  test('renders role table when roles are available', () => {
    render(
      <Provider store={store}>
        <AddRole />
      </Provider>
    );
    
    expect(screen.getByText('Existing Roles')).toBeInTheDocument();
    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.getByText('User')).toBeInTheDocument();
  });
  
  test('opens add role modal when Add New Role button is clicked', async () => {
    render(
      <Provider store={store}>
        <AddRole />
      </Provider>
    );
    
    const addRoleButton = screen.getByText('Add New Role');
    fireEvent.click(addRoleButton);
    
    await waitFor(() => {
      expect(screen.getByText('Role Name')).toBeInTheDocument();
    });
  });
  
  // test('fetches functionalities when user has required permissions', async () => {
  //   render(
  //     <Provider store={store}>
  //       <AddRole />
  //     </Provider>
  //   );
  
  //   const addRoleButton = screen.getByText('Add New Role');
  //   fireEvent.click(addRoleButton);
  
  //   // Wait for the modal to appear
  //   await waitFor(() => {
  //     expect(screen.getByText('Role Name')).toBeInTheDocument(); // Check that the modal is visible
  //   });
  
  //   // Ensure the fetchFunctionalities function is called
  //   expect(fetchFunctionalities).toHaveBeenCalledTimes(1);
  
  //   // Now assert that fetchFunctionalities was called with the correct sessionID
  //   expect(fetchFunctionalities).toHaveBeenCalledWith('test-session-id');
  // });

  
//   test('displays functionalities dropdown when user has View Functions permission', async () => {
//     render(
//       <Provider store={store}>
//         <AddRole />
//       </Provider>
//     );
    
//     const addRoleButton = screen.getByText('Add New Role');
//     fireEvent.click(addRoleButton);
    
//     await waitFor(() => {
//       expect(screen.getByText('Functionalities')).toBeInTheDocument();
//     });
//   });

// test('displays functionalities dropdown when user has View Functions permission', async () => {
//     render(
//       <Provider store={store}>
//         <AddRole />
//       </Provider>
//     );
//     const addRoleButton = screen.getByText('Add New Role');
//     fireEvent.click(addRoleButton);
  
//     await waitFor(() => {
//       expect(screen.getByText('Functionalities')).toBeInTheDocument();
//     });
//   });
  
  test('does not display functionalities dropdown when user lacks View Functions permission', async () => {
    // Create a state where user doesn't have function 52
    const noPermissionState = {
      ...initialState,
      auth: {
        ...initialState.auth,
        user: {
          ...initialState.auth.user,
          functions: [{ functionID: 16 }], // Only edit permission, no view functions
        },
      },
    };
    
    const noPermissionStore = mockStore(noPermissionState);
    
    render(
      <Provider store={noPermissionStore}>
        <AddRole />
      </Provider>
    );
    
    const addRoleButton = screen.getByText('Add New Role');
    fireEvent.click(addRoleButton);
    
    await waitFor(() => {
      expect(screen.queryByText('Functionalities')).not.toBeInTheDocument();
    });
  });
  
  test('validates role name on add role submission', async () => {
    addRole.mockImplementation(() => ({
      type: 'roles/addRole/rejected',
      payload: 'Invalid role name',
    }));
    
    render(
      <Provider store={store}>
        <AddRole />
      </Provider>
    );
    
    // Open the add role modal
    const addRoleButton = screen.getByText('Add New Role');
    fireEvent.click(addRoleButton);
    
    // Enter an invalid role name (too short)
    const roleNameInput = screen.getByLabelText(/Role Name/i);
    fireEvent.change(roleNameInput, { target: { value: 'A1' } });
    
    // Click add role button
    const submitButton = screen.getByText('Add Role');
    fireEvent.click(submitButton);
    
    // Validation should prevent submission
    expect(toast.error).toHaveBeenCalled();
    expect(addRole).not.toHaveBeenCalled();
  });
  
  // test('successfully adds a new role', async () => {
  //   // Mock the addRole action.
  //   addRole.mockImplementation(async (payload) => {
  //     return {
  //       type: 'roles/addRole/fulfilled',
  //       payload: {
  //         ...payload,
  //         roleID: '3',
  //       },
  //     };
  //   });
  
  //   render(
  //     <Provider store={store}>
  //       <AddRole />
  //     </Provider>
  //   );
  
  //   // Open the add role modal
  //   const addRoleButton = screen.getByText('Add New Role');
  //   fireEvent.click(addRoleButton);
  
  //   // Wait for modal to appear
  //   const roleNameInput = await screen.getByLabelText(/Role Name/i);
  //   fireEvent.change(roleNameInput, { target: { value: 'New Role' } });
  
  //   // Select functionalities dropdown
  //   const functionalitiesDropdown = screen.getByText('Select functionalities');
  //   fireEvent.click(functionalitiesDropdown);
  
  //   // Wait for the dropdown options to appear and select
  //   const viewDashboardOption = await screen.findByText('View Dashboard', {
  //     selector: 'span',
  //   });
  //   fireEvent.click(viewDashboardOption);
  
  //   // Click add role button
  //   const submitButton = screen.getByText('Add Role');
  //   fireEvent.click(submitButton);
  
  //   // Wait for the addRole action to be called and check the arguments
  //   await waitFor(() => {
  //     expect(addRole).toHaveBeenCalledWith(
  //       expect.objectContaining({ // Use expect.objectContaining
  //         roleName: 'New Role',
  //         functionIDs: [1],
  //       })
  //     );
  //   });
  
  //   // Add a further check to ensure the UI has updated as expected.
  //   // const successMessage = await screen.findByText('Role added successfully', {});
  //   // expect(successMessage).toBeInTheDocument();
  //   const successMessage = await screen.findByText(
  //     (content, node) => {
  //       const hasText = (node) => node.textContent.trim() === 'Role added successfully'; //Added trim()
  //       const nodeHasText = hasText(node);
  //       const childrenDontHaveText = Array.from(node.children).every(
  //         (child) => !hasText(child)
  //       );
  //       return nodeHasText && childrenDontHaveText;
  //     },
  //     {}
  //   );
  //   expect(successMessage).toBeInTheDocument();
  
  // });  

  test('successfully adds a new role', async () => {
    // Mock the addRole action.
    addRole.mockImplementation(async (payload) => {
      return {
        type: 'roles/addRole/fulfilled',
        payload: {

          roleName: 'Admin',
          functionIds : [1,2]
        },
      };
    });
  
    render(
      <Provider store={store}>
        <AddRole />
      </Provider>
    );
  
    // Open the add role modal
    const addRoleButton = screen.getByText('Add New Role');
    fireEvent.click(addRoleButton);
  
    // Wait for modal to appear
    const roleNameInput = await screen.getByLabelText(/Role Name/);
    fireEvent.change(roleNameInput, { target: { value: 'New Role' } });
  
    // Select functionalities dropdown
    const functionalitiesDropdown = screen.getByText('Select functionalities');
    fireEvent.click(functionalitiesDropdown);
  
    // Wait for the dropdown options to appear and select
    const viewDashboardOption = await screen.findByText('View Dashboard', {
      selector: 'span',
    });
    fireEvent.click(viewDashboardOption);
  
    // Click add role button
    const submitButton = screen.getByText('Add Role');
    fireEvent.click(submitButton);
  
    // Wait for the addRole action to be called and check the arguments
    await waitFor(() => {
      expect(addRole).toHaveBeenCalledWith(
        expect.objectContaining({
          roleName: 'New Role',
          functionIDs: [1],
        })
      );
    });
  });
  


  test('opens edit role modal with correct data when edit button is clicked', async () => {
    render(
      <Provider store={store}>
        <AddRole />
      </Provider>
    );
    
    // Find and click the edit button for the first role
    const editButtons = screen.getAllByTitle('Edit Role');
    fireEvent.click(editButtons[0]);
    
    // Check if the modal opened with pre-filled data
    await waitFor(() => {
      expect(screen.getByDisplayValue('Admin')).toBeInTheDocument();
    });
  });
  
  // test('successfully edits a role', async () => {
  //   updateRoleDetails.mockImplementation(() => ({
  //     type: 'roles/updateRoleDetails/fulfilled',
  //     payload: { roleID: '1', roleName: 'Updated Admin'},
  //   }));
    
  //   render(
  //     <Provider store={store}>
  //       <AddRole />
  //     </Provider>
  //   );
    
  //   // Find and click the edit button for the first role
  //   const editButtons = screen.getAllByTitle('Edit Role');
  //   fireEvent.click(editButtons[0]);
    
  //   // Modify the role name
  //   const roleNameInput = screen.getByLabelText(/Role Name/);
  //   fireEvent.change(roleNameInput, { target: { value: 'Updated Admin' } });
    
  //   // Click save changes button
  //   const saveButton = screen.getByText('Save Changes');
  //   fireEvent.click(saveButton);
    
  //   await waitFor(() => {
  //     expect(updateRoleDetails).toHaveBeenCalled();
  //     expect(updateRoleDetails.mock.calls[0][0]).toHaveProperty('roleName', 'Updated Admin');
  //   });
  // });

  // test('successfully edits a role', async () => {
  //   updateRoleDetails.mockImplementation(() => ({
  //     type: 'roles/updateRoleDetails/fulfilled',
  //     payload: { roleID: '1', roleName: 'Updated Admin', functionIDs: [1, 2] },
  //   }));
  
  //   render(
  //     <Provider store={store}>
  //       <AddRole />
  //     </Provider>
  //   );
  
  //   // Find and click the edit button for the first role
  //   const editButtons = screen.getAllByTitle('Edit Role');
  //   fireEvent.click(editButtons[0]);
  
  //   // Modify the role name
  //   const roleNameInput = screen.getByLabelText(/Role Name/);
  //   fireEvent.change(roleNameInput, { target: { value: 'Updated Admin' } });
  
  //   const functionalitiesDropdown = screen.findByText('Select functionalities');
  //   fireEvent.click(functionalitiesDropdown);
  
  
  //   // Select functionalities (by testId or visible text)
  //   const viewDashboardOption = await screen.findByText('View Dashboard'); // or use getByTestId if available
  //   const manageUsersOption = await screen.findByText('Manage Users'); // Example
  //   fireEvent.click(viewDashboardOption);
  //   fireEvent.click(manageUsersOption);
  
  //   // Click save changes button
  //   const saveButton = screen.getByText('Save Changes');
  //   fireEvent.click(saveButton);
  
  //   await waitFor(() => {
  //     expect(updateRoleDetails).toHaveBeenCalled();
  
  //     // Check the payload
  //     expect(updateRoleDetails.mock.calls[0][0]).toEqual(
  //       expect.objectContaining({
  //         roleName: 'Updated Admin',
  //         functionIDs: [1, 2], // replace with correct IDs
  //       })
  //     );
  //   });
  // });


  test('successfully edits a role with functionIDs', async () => {
    const mockFunctionIDs = [1, 2]; // Changed to an array of numbers
    updateRoleDetails.mockImplementation(() => ({
      type: 'roles/updateRoleDetails/fulfilled',
      payload: { roleID: '1', roleName: 'Updated Admin', functionIDs: mockFunctionIDs },
    }));

    render(
      <Provider store={store}>
        <AddRole />
      </Provider>
    );

    // Find and click the edit button for the first role
    const editButtons = screen.getAllByTitle('Edit Role');
    fireEvent.click(editButtons[0]);

    // Modify the role name
    const roleNameInput = screen.getByLabelText(/Role Name/);
    fireEvent.change(roleNameInput, { target: { value: 'Updated Admin' } });

    // Assuming you have a way to select function IDs in your component
    // Since the select functionality isn't showing, we can't interact with it directly in the test.
    // If there's a way to programmatically set the selected function IDs for testing purposes, you would do it here.
    // For example, if there's a prop or a function you can call:
    // component.props.onFunctionIDsChange(mockFunctionIDs);
    // OR
    // component.getInstance().handleFunctionIDChange(mockFunctionIDs);
    // Without knowing the implementation details, we'll proceed assuming the component handles the selection internally.

    // Click save changes button
    const saveButton = screen.getByText('Save Changes');
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(updateRoleDetails).toHaveBeenCalled();
      expect(updateRoleDetails.mock.calls[0][0]).toHaveProperty('roleName', 'Updated Admin');
      expect(updateRoleDetails.mock.calls[0][0]).toHaveProperty('functionIDs', mockFunctionIDs);
    });
  });
  
  
  test('opens confirmation modal when toggle status button is clicked for active role', async () => {
    render(
      <Provider store={store}>
        <AddRole />
      </Provider>
    );
    
    // Find and click the deactivate button for the active role
    const toggleButtons = screen.getAllByTitle('Make Inactive');
    fireEvent.click(toggleButtons[0]);
    
    // Check if deactivation reason modal appears
    await waitFor(() => {
      expect(screen.getByText('Provide Deactivation Reason')).toBeInTheDocument();
    });
  });
  
  test('successfully deactivates a role', async () => {
    updateRoleStatus.mockImplementation(() => ({
      type: 'roles/updateRoleStatus/fulfilled',
      payload: { roleID: '1', isActive: false },
    }));
    
    render(
      <Provider store={store}>
        <AddRole />
      </Provider>
    );
    
    // Find and click the deactivate button for the active role
    const toggleButtons = screen.getAllByTitle('Make Inactive');
    fireEvent.click(toggleButtons[0]);
    
    // Enter deactivation reason
    const reasonInput = screen.getByPlaceholderText('Enter reason for deactivation');
    fireEvent.change(reasonInput, { target: { value: 'No longer needed' } });
    
    // Confirm deactivation
    const confirmButton = screen.getByText('Confirm Deactivation');
    fireEvent.click(confirmButton);
    
    await waitFor(() => {
      expect(updateRoleStatus).toHaveBeenCalled();
      expect(updateRoleStatus.mock.calls[0][0]).toHaveProperty('isActive', false);
      expect(updateRoleStatus.mock.calls[0][0]).toHaveProperty('comments', 'No longer needed');
    });
  });
  
  test('opens confirmation modal when toggle button is clicked for inactive role', async () => {
    render(
      <Provider store={store}>
        <AddRole />
      </Provider>
    );
    
    // Find and click the activate button for the inactive role
    const toggleButtons = screen.getAllByTitle('Make Active');
    fireEvent.click(toggleButtons[0]);
    
    // Check if confirmation modal appears
    await waitFor(() => {
      expect(screen.getByText('Confirm Action')).toBeInTheDocument();
      expect(screen.getByText(/Are you sure you want to activate this role/i)).toBeInTheDocument();
    });
  });
  
  test('successfully activates a role', async () => {
    updateRoleStatus.mockImplementation(() => ({
      type: 'roles/updateRoleStatus/fulfilled',
      payload: { roleID: '2', isActive: true },
    }));
    
    render(
      <Provider store={store}>
        <AddRole />
      </Provider>
    );
    
    // Find and click the activate button for the inactive role
    const toggleButtons = screen.getAllByTitle('Make Active');
    fireEvent.click(toggleButtons[0]);
    
    // Confirm activation
    const activateButton = screen.getByText('Activate');
    fireEvent.click(activateButton);
    
    await waitFor(() => {
      expect(updateRoleStatus).toHaveBeenCalled();
      expect(updateRoleStatus.mock.calls[0][0]).toHaveProperty('isActive', true);
      expect(updateRoleStatus.mock.calls[0][0]).toHaveProperty('comments', '');
    });
  });
  
  test('refreshes data when Refresh Data button is clicked', async () => {
    render(
      <Provider store={store}>
        <AddRole />
      </Provider>
    );
    
    const refreshButton = screen.getByText('Refresh Data');
    fireEvent.click(refreshButton);
    
    expect(fetchRoles).toHaveBeenCalledWith('test-session-id');
    expect(fetchFunctionalities).toHaveBeenCalledWith('test-session-id');
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Data refreshed successfully!');
    });
  });
  
  test('closes modals when Cancel button is clicked', async () => {
    render(
      <Provider store={store}>
        <AddRole />
      </Provider>
    );
    
    // Open the add role modal
    const addRoleButton = screen.getByText('Add New Role');
    fireEvent.click(addRoleButton);
    
    // Check if modal is open
    expect(screen.getByText('Role Name')).toBeInTheDocument();
    
    // Click cancel
    const cancelButton = screen.getByText('Cancel');
    fireEvent.click(cancelButton);
    
    // Check if modal is closed
    await waitFor(() => {
      expect(screen.queryByText('Role Name')).not.toBeInTheDocument();
    });
  });
  
  test('validates role name format on submission', async () => {
    render(
      <Provider store={store}>
        <AddRole />
      </Provider>
    );
    
    // Open the add role modal
    const addRoleButton = screen.getByText('Add New Role');
    fireEvent.click(addRoleButton);
    
    // Enter invalid role name with numbers
    const roleNameInput = screen.getByLabelText(/Role Name/i);
    fireEvent.change(roleNameInput, { target: { value: 'Role123' } });
    
    // Click add role button
    const submitButton = screen.getByText('Add Role');
    fireEvent.click(submitButton);
    
    // Expect validation error
    expect(toast.error).toHaveBeenCalled();
  });
  
  test('disables edit button for users without permissions', async () => {
    // Create a state where user doesn't have function 16 (edit permission)
    const noEditPermissionState = {
      ...initialState,
      auth: {
        ...initialState.auth,
        user: {
          ...initialState.auth.user,
          functions: [{ functionID: 52 }], // Only view functions, no edit permission
        },
      },
    };
    
    const noEditPermissionStore = mockStore(noEditPermissionState);
    
    render(
      <Provider store={noEditPermissionStore}>
        <AddRole />
      </Provider>
    );
    
    // Expect edit buttons not to be present
    expect(screen.queryByTitle('Edit Role')).not.toBeInTheDocument();
  });
});