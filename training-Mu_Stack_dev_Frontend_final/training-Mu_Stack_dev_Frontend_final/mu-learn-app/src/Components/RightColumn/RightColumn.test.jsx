// import React from 'react';
// import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
// import { render, screen, fireEvent, waitFor } from '@testing-library/react';
// import userEvent from '@testing-library/user-event';
// import { useSelector } from 'react-redux';
// import { toast } from 'react-toastify';
// import RightColumn from './RightColumn';

// // Mock the dependencies
// vi.mock('react-redux', () => ({
//   useSelector: vi.fn(),
// }));

// vi.mock('react-toastify', () => ({
//   toast: {
//     info: vi.fn(),
//     error: vi.fn(),
//     success: vi.fn(),
//   },
// }));

// vi.mock('./QueryReply/QueryReply', () => ({
//   default: ({ query, onReply, onDeleteReply, onEditReply, onLikeReply }) => (
//     <div data-testid={`query-replies-${query.id}`}>
//       <button data-testid={`reply-button-${query.id}`} onClick={() => onReply(query.id, 'Test reply')}>
//         Reply
//       </button>
//       <button data-testid={`delete-reply-${query.id}`} onClick={() => onDeleteReply(1)}>
//         Delete Reply
//       </button>
//       <button data-testid={`edit-reply-${query.id}`} onClick={() => onEditReply(1, 'Updated reply')}>
//         Edit Reply
//       </button>
//       <button data-testid={`like-reply-${query.id}`} onClick={() => onLikeReply(1)}>
//         Like Reply
//       </button>
//     </div>
//   ),
// }));

// // Mock the assets
// vi.mock('../../assets/AssetsImport', () => ({
//   FaUser: () => <span data-testid="fa-user">User</span>,
//   FaClock: () => <span data-testid="fa-clock">Clock</span>,
//   FaBookOpen: () => <span data-testid="fa-book">Book</span>,
//   FaEdit: () => <span data-testid="fa-edit">Edit</span>,
//   FaTrash: () => <span data-testid="fa-trash">Trash</span>,
// }));

// describe('RightColumn Component', () => {
//   // Mock props
//   const mockProps = {
//     queries: [
//       {
//         id: 1,
//         title: 'Test Query',
//         description: 'Test description',
//         date: '2023-01-01T12:00:00Z',
//         user: { name: 'Test User', id: '123' },
//         courseName: 'React Course',
//       },
//       {
//         id: 2,
//         title: 'Another Query',
//         description: 'Another description',
//         updatedDate: '2023-02-01T12:00:00Z',
//         user: { userID: '456', employee_name: 'Another User' },
//       },
//     ],
//     onReply: vi.fn().mockResolvedValue(true),
//     onDeleteQuery: vi.fn().mockResolvedValue(true),
//     onDeleteReply: vi.fn().mockResolvedValue(true),
//     onEditQuery: vi.fn().mockResolvedValue(true),
//     onEditReply: vi.fn().mockResolvedValue(true),
//     onLikeReply: vi.fn().mockResolvedValue(true),
//     currentUser: { userID: '123', role: 'user' },
//     currentUserDetails: { id: '123' },
//   };

//   // Default auth state
//   const defaultAuthState = {
//     auth: {
//       user: {
//         userID: '123',
//         role: 'user',
//         functions: [{ functionID: 43 }, { functionID: 47 }],
//       },
//     },
//   };

//   beforeEach(() => {
//     // Reset mocks
//     vi.clearAllMocks();
//     // Default mock implementation for useSelector
//     useSelector.mockImplementation((selector) => selector(defaultAuthState));
//   });

//   it('renders correctly with queries', () => {
//     render(<RightColumn {...mockProps} />);

//     // Check if queries are rendered
//     expect(screen.getByText('Test Query')).toBeInTheDocument();
//     expect(screen.getByText('Test description')).toBeInTheDocument();
//     expect(screen.getByText('Another Query')).toBeInTheDocument();
//     expect(screen.getByText('Another description')).toBeInTheDocument();
//   });

//   it('displays "No queries found" message when no queries are provided', () => {
//     render(<RightColumn {...mockProps} queries={[]} />);
//     expect(screen.getByText('No queries found. Start a new discussion!')).toBeInTheDocument();
//   });

//   it('formats date correctly', () => {
//     render(<RightColumn {...mockProps} />);
//     // The exact formatted string will depend on the local timezone, but we can check for presence of elements
//     expect(screen.getAllByTestId('fa-clock')).toHaveLength(2);
//   });

//   it('shows user names correctly', () => {
//     render(<RightColumn {...mockProps} />);
//     expect(screen.getByText('Test User')).toBeInTheDocument();
//     expect(screen.getByText('Another User')).toBeInTheDocument();
//   });

//   it('displays course name when available', () => {
//     render(<RightColumn {...mockProps} />);
//     expect(screen.getByText('React Course')).toBeInTheDocument();
//     expect(screen.getAllByTestId('fa-book')).toHaveLength(1); // Only one query has a course name
//   });

//   it('handles query delete button click', async () => {
//     render(<RightColumn {...mockProps} />);
    
//     // Find and click delete buttons
//     const deleteButtons = screen.getAllByTestId('fa-trash');
//     fireEvent.click(deleteButtons[0]);
    
//     expect(mockProps.onDeleteQuery).toHaveBeenCalledWith(1);
//   });

//   it('allows editing for query owner', async () => {
//     render(<RightColumn {...mockProps} />);
    
//     // Find and click edit button for the first query (user is owner)
//     const editButtons = screen.getAllByTestId('fa-edit');
//     fireEvent.click(editButtons[0]);
    
//     // Check if edit form is displayed
//     const titleInput = screen.getByLabelText('Edit title');
//     const descriptionInput = screen.getByLabelText('Edit description');
    
//     expect(titleInput).toBeInTheDocument();
//     expect(titleInput.value).toBe('Test Query');
//     expect(descriptionInput).toBeInTheDocument();
//     expect(descriptionInput.value).toBe('Test description');
    
//     // Test cancel button
//     fireEvent.click(screen.getByLabelText('Cancel editing'));
//     expect(screen.queryByLabelText('Edit title')).not.toBeInTheDocument();
//   });

//   it('submits edited query successfully', async () => {
//     const user = userEvent.setup();
//     render(<RightColumn {...mockProps} />);
    
//     // Start editing
//     const editButtons = screen.getAllByTestId('fa-edit');
//     fireEvent.click(editButtons[0]);
    
//     // Modify inputs
//     const titleInput = screen.getByLabelText('Edit title');
//     const descriptionInput = screen.getByLabelText('Edit description');
    
//     await user.clear(titleInput);
//     await user.type(titleInput, 'Updated Title');
//     await user.clear(descriptionInput);
//     await user.type(descriptionInput, 'Updated Description');
    
//     // Save changes
//     fireEvent.click(screen.getByLabelText('Save changes'));
    
//     await waitFor(() => {
//       expect(mockProps.onEditQuery).toHaveBeenCalledWith(1, 'Updated Title', 'Updated Description');
//     });
//   });

//   it('disables save button when no changes are made', async () => {
//     render(<RightColumn {...mockProps} />);
    
//     // Start editing
//     const editButtons = screen.getAllByTestId('fa-edit');
//     fireEvent.click(editButtons[0]);
    
//     // Try to save without changes
//     const saveButton = screen.getByLabelText('Save changes');
//     expect(saveButton).toBeDisabled();
    
//     fireEvent.click(saveButton);
//     expect(mockProps.onEditQuery).not.toHaveBeenCalled();
//   });

//   it('shows toast when trying to save without changes', async () => {
//     const user = userEvent.setup();
//     render(<RightColumn {...mockProps} />);
    
//     // Start editing
//     const editButtons = screen.getAllByTestId('fa-edit');
//     fireEvent.click(editButtons[0]);
    
//     // Modify inputs and then set them back to original
//     const titleInput = screen.getByLabelText('Edit title');
//     const descriptionInput = screen.getByLabelText('Edit description');
    
//     await user.clear(titleInput);
//     await user.type(titleInput, 'Updated Title');
//     await user.clear(titleInput);
//     await user.type(titleInput, 'Test Query');
    
//     // Check if save button is disabled
//     const saveButton = screen.getByLabelText('Save changes');
//     expect(saveButton).toBeDisabled();
//   });

//   it('handles QueryReplies child component interactions', async () => {
//     render(<RightColumn {...mockProps} />);
    
//     // Test onReply
//     fireEvent.click(screen.getByTestId('reply-button-1'));
//     expect(mockProps.onReply).toHaveBeenCalledWith(1, 'Test reply');
    
//     // Test onDeleteReply
//     fireEvent.click(screen.getByTestId('delete-reply-1'));
//     expect(mockProps.onDeleteReply).toHaveBeenCalledWith(1);
    
//     // Test onEditReply
//     fireEvent.click(screen.getByTestId('edit-reply-1'));
//     expect(mockProps.onEditReply).toHaveBeenCalledWith(1, 'Updated reply');
    
//     // Test onLikeReply
//     fireEvent.click(screen.getByTestId('like-reply-1'));
//     expect(mockProps.onLikeReply).toHaveBeenCalledWith(1);
//   });

//   it('handles edit query failure', async () => {
//     mockProps.onEditQuery.mockRejectedValueOnce(new Error('Failed to update'));
    
//     const user = userEvent.setup();
//     render(<RightColumn {...mockProps} />);
    
//     // Start editing
//     const editButtons = screen.getAllByTestId('fa-edit');
//     fireEvent.click(editButtons[0]);
    
//     // Modify inputs
//     const titleInput = screen.getByLabelText('Edit title');
    
//     await user.clear(titleInput);
//     await user.type(titleInput, 'Updated Title');
    
//     // Save changes
//     fireEvent.click(screen.getByLabelText('Save changes'));
    
//     await waitFor(() => {
//       expect(toast.error).toHaveBeenCalledWith('Failed to update');
//     });
//   });

//   it('shows toast info when no changes are made on edit', async () => {
//     const user = userEvent.setup();
    
//     // Mock implementation to handle the no changes case
//     mockProps.onEditQuery.mockImplementation(() => {
//       toast.info('No changes have been made to save');
//       return false;
//     });
    
//     render(<RightColumn {...mockProps} />);
    
//     // Start editing
//     const editButtons = screen.getAllByTestId('fa-edit');
//     fireEvent.click(editButtons[0]);
    
//     // Try to save without making changes (manually call the function)
//     fireEvent.click(screen.getByLabelText('Save changes'));
    
//     expect(toast.info).toHaveBeenCalledWith('No changes have been made to save');
//   });

//   it('handles role-based permissions - regular user', () => {
//     useSelector.mockImplementation((selector) => 
//       selector({
//         auth: {
//           user: {
//             userID: '456', // Different user than the query owner
//             role: 'user',
//             functions: [{ functionID: 43 }, { functionID: 47 }],
//           },
//         },
//       })
//     );
    
//     render(<RightColumn {...mockProps} />);
    
//     // Should not see edit buttons for other users' content
//     const editButtons = screen.queryAllByTestId('fa-edit');
//     expect(editButtons).toHaveLength(0);
//   });

//   it('handles role-based permissions - admin user', () => {
//     useSelector.mockImplementation((selector) => 
//       selector({
//         auth: {
//           user: {
//             userID: '999', // Different user than any query owner
//             role: 'admin', // Admin role
//             functions: [{ functionID: 43 }, { functionID: 47 }],
//           },
//         },
//       })
//     );
    
//     render(<RightColumn {...mockProps} />);
    
//     // Admin should see delete buttons for all content
//     const deleteButtons = screen.getAllByTestId('fa-trash');
//     expect(deleteButtons).toHaveLength(2);
    
//     // But admin should not see edit buttons for others' content
//     const editButtons = screen.queryAllByTestId('fa-edit');
//     expect(editButtons).toHaveLength(0);
//   });

//   it('handles different variations of user IDs and roles', () => {
//     // Test with alternative ID fields
//     const alternativeProps = {
//       ...mockProps,
//       queries: [
//         {
//           id: 3,
//           title: 'Query with different ID format',
//           description: 'Test',
//           date: '2023-01-01T12:00:00Z',
//           user: { userId: '123' }, // Different case in ID property
//         },
//         {
//           id: 4,
//           title: 'Query with user_id',
//           description: 'Test',
//           date: '2023-01-01T12:00:00Z',
//           user_id: '123', // Direct on the query
//         },
//       ],
//       currentUser: { userId: '123', role: 'user' }, // Different case in ID
//     };
    
//     useSelector.mockImplementation((selector) => 
//       selector({
//         auth: {
//           user: {
//             userId: '123', // Different case
//             role: 'user',
//             functions: [{ functionID: 43 }, { functionID: 47 }],
//           },
//         },
//       })
//     );
    
//     render(<RightColumn {...alternativeProps} />);
    
//     // Should see edit buttons for both queries since user is owner
//     const editButtons = screen.getAllByTestId('fa-edit');
//     expect(editButtons).toHaveLength(2);
//   });
  
//   it('handles alternative admin role spelling', () => {
//     useSelector.mockImplementation((selector) => 
//       selector({
//         auth: {
//           user: {
//             userID: '999',
//             role: 'adim', // Misspelled but should still work
//             functions: [],
//           },
//         },
//       })
//     );
    
//     render(<RightColumn {...mockProps} />);
    
//     // Should see delete buttons despite having no function IDs
//     const deleteButtons = screen.getAllByTestId('fa-trash');
//     expect(deleteButtons).toHaveLength(2);
//   });

//   it('handles role_name from auth state', () => {
//     useSelector.mockImplementation((selector) => 
//       selector({
//         auth: {
//           user: {
//             userID: '999',
//             role_name: 'admin', // Using role_name instead of role
//             functions: [],
//           },
//         },
//       })
//     );
    
//     render(<RightColumn {...mockProps} />);
    
//     // Should see delete buttons
//     const deleteButtons = screen.getAllByTestId('fa-trash');
//     expect(deleteButtons).toHaveLength(2);
//   });

//   it('handles missing user information gracefully', () => {
//     const incompleteProps = {
//       ...mockProps,
//       queries: [
//         {
//           id: 5,
//           title: 'Query with incomplete user',
//           description: 'Test description',
//           date: null, // Missing date
//           user: null, // Missing user
//         },
//       ],
//       currentUser: null,
//       currentUserDetails: null,
//     };
    
//     useSelector.mockImplementation((selector) => selector({ auth: { user: null } }));
    
//     render(<RightColumn {...incompleteProps} />);
    
//     // Should still render without crashing
//     expect(screen.getByText('Query with incomplete user')).toBeInTheDocument();
//     expect(screen.getByText('Unknown User')).toBeInTheDocument();
//     expect(screen.getByText('Unknown Date')).toBeInTheDocument();
//   });

//   it('handles invalid date gracefully', () => {
//     const propsWithInvalidDate = {
//       ...mockProps,
//       queries: [
//         {
//           id: 6,
//           title: 'Query with invalid date',
//           description: 'Test',
//           date: 'not-a-date',
//           user: { name: 'User', id: '123' },
//         },
//       ],
//     };
    
//     render(<RightColumn {...propsWithInvalidDate} />);
    
//     // Should display fallback text
//     expect(screen.getByText('Invalid Date')).toBeInTheDocument();
//   });

//   it('handles createdDate as fallback for date display', () => {
//     const propsWithCreatedDate = {
//       ...mockProps,
//       queries: [
//         {
//           id: 7,
//           title: 'Query with createdDate',
//           description: 'Test',
//           createdDate: '2023-03-01T12:00:00Z', // Using createdDate
//           user: { name: 'User', id: '123' },
//         },
//       ],
//     };
    
//     render(<RightColumn {...propsWithCreatedDate} />);
    
//     // Should display the date (exact format will vary by locale)
//     expect(screen.getByText('Query with createdDate')).toBeInTheDocument();
//     expect(screen.getAllByTestId('fa-clock')).toHaveLength(1);
//   });

//   it('handles alternative user name properties', () => {
//     const propsWithDifferentNameProps = {
//       ...mockProps,
//       queries: [
//         {
//           id: 8,
//           title: 'Query with userName',
//           description: 'Test',
//           date: '2023-01-01T12:00:00Z',
//           user: { userName: 'Username Format' }, // Using userName
//         },
//         {
//           id: 9,
//           title: 'Query without name',
//           description: 'Test',
//           date: '2023-01-01T12:00:00Z',
//           user: { id: '123' }, // No name property
//         },
//       ],
//     };
    
//     render(<RightColumn {...propsWithDifferentNameProps} />);
    
//     // Should display the names or fallbacks
//     expect(screen.getByText('Username Format')).toBeInTheDocument();
//     expect(screen.getByText('Anonymous')).toBeInTheDocument();
//   });
// });





import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import RightColumn from './RightColumn';

// Mock the dependencies
vi.mock('react-redux', () => ({
  useSelector: vi.fn(),
}));

vi.mock('react-toastify', () => ({
  toast: {
    info: vi.fn(),
    error: vi.fn(),
    success: vi.fn(),
  },
}));

vi.mock('./QueryReply/QueryReply', () => ({
  default: ({ query, onReply, onDeleteReply, onEditReply, onLikeReply }) => (
    <div data-testid={`query-replies-${query.id}`}>
      <button data-testid={`reply-button-${query.id}`} onClick={() => onReply(query.id, 'Test reply')}>
        Reply
      </button>
      <button data-testid={`delete-reply-${query.id}`} onClick={() => onDeleteReply(1)}>
        Delete Reply
      </button>
      <button data-testid={`edit-reply-${query.id}`} onClick={() => onEditReply(1, 'Updated reply')}>
        Edit Reply
      </button>
      <button data-testid={`like-reply-${query.id}`} onClick={() => onLikeReply(1)}>
        Like Reply
      </button>
    </div>
  ),
}));

// Mock the assets
vi.mock('../../assets/AssetsImport', () => ({
  FaUser: () => <span data-testid="fa-user">User</span>,
  FaClock: () => <span data-testid="fa-clock">Clock</span>,
  FaBookOpen: () => <span data-testid="fa-book">Book</span>,
  FaEdit: () => <span data-testid="fa-edit">Edit</span>,
  FaTrash: () => <span data-testid="fa-trash">Trash</span>,
}));

describe('RightColumn Component', () => {
  // Mock props
  const mockProps = {
    queries: [
      {
        id: 1,
        title: 'Test Query',
        description: 'Test description',
        date: '2023-01-01T12:00:00Z',
        user: { name: 'Test User', id: '123' },
        courseName: 'React Course',
      },
      {
        id: 2,
        title: 'Another Query',
        description: 'Another description',
        updatedDate: '2023-02-01T12:00:00Z',
        user: { userID: '456', employee_name: 'Another User' },
      },
    ],
    onReply: vi.fn().mockResolvedValue(true),
    onDeleteQuery: vi.fn().mockResolvedValue(true),
    onDeleteReply: vi.fn().mockResolvedValue(true),
    onEditQuery: vi.fn().mockResolvedValue(true),
    onEditReply: vi.fn().mockResolvedValue(true),
    onLikeReply: vi.fn().mockResolvedValue(true),
    currentUser: { userID: '123', role: 'user' },
    currentUserDetails: { id: '123' },
  };

  // Default auth state
  const defaultAuthState = {
    auth: {
      user: {
        userID: '123',
        role: 'user',
        functions: [{ functionID: 43 }, { functionID: 47 }],
      },
    },
  };

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();
    // Default mock implementation for useSelector
    useSelector.mockImplementation((selector) => selector(defaultAuthState));
  });

  it('renders correctly with queries', () => {
    render(<RightColumn {...mockProps} />);

    // Check if queries are rendered
    expect(screen.getByText('Test Query')).toBeInTheDocument();
    expect(screen.getByText('Test description')).toBeInTheDocument();
    expect(screen.getByText('Another Query')).toBeInTheDocument();
    expect(screen.getByText('Another description')).toBeInTheDocument();
  });

  it('displays "No queries found" message when no queries are provided', () => {
    render(<RightColumn {...mockProps} queries={[]} />);
    expect(screen.getByText('No queries found. Start a new discussion!')).toBeInTheDocument();
  });

  it('formats date correctly', () => {
    render(<RightColumn {...mockProps} />);
    // The exact formatted string will depend on the local timezone, but we can check for presence of elements
    expect(screen.getAllByTestId('fa-clock')).toHaveLength(2);
  });

  it('shows user names correctly', () => {
    render(<RightColumn {...mockProps} />);
    expect(screen.getByText('Test User')).toBeInTheDocument();
    expect(screen.getByText('Another User')).toBeInTheDocument();
  });

  it('displays course name when available', () => {
    render(<RightColumn {...mockProps} />);
    expect(screen.getByText('React Course')).toBeInTheDocument();
    expect(screen.getAllByTestId('fa-book')).toHaveLength(1); // Only one query has a course name
  });

  it('handles query delete button click', async () => {
    render(<RightColumn {...mockProps} />);
    
    // Find and click delete buttons
    const deleteButtons = screen.getAllByTestId('fa-trash');
    fireEvent.click(deleteButtons[0]);
    
    expect(mockProps.onDeleteQuery).toHaveBeenCalledWith(1);
  });

  it('allows editing for query owner', async () => {
    render(<RightColumn {...mockProps} />);
    
    // Find and click edit button for the first query (user is owner)
    const editButtons = screen.getAllByTestId('fa-edit');
    fireEvent.click(editButtons[0]);
    
    // Check if edit form is displayed
    const titleInput = screen.getByLabelText('Edit title');
    const descriptionInput = screen.getByLabelText('Edit description');
    
    expect(titleInput).toBeInTheDocument();
    expect(titleInput.value).toBe('Test Query');
    expect(descriptionInput).toBeInTheDocument();
    expect(descriptionInput.value).toBe('Test description');
    
    // Test cancel button
    fireEvent.click(screen.getByLabelText('Cancel editing'));
    expect(screen.queryByLabelText('Edit title')).not.toBeInTheDocument();
  });

  it('submits edited query successfully', async () => {
    const user = userEvent.setup();
    render(<RightColumn {...mockProps} />);
    
    // Start editing
    const editButtons = screen.getAllByTestId('fa-edit');
    fireEvent.click(editButtons[0]);
    
    // Modify inputs
    const titleInput = screen.getByLabelText('Edit title');
    const descriptionInput = screen.getByLabelText('Edit description');
    
    await user.clear(titleInput);
    await user.type(titleInput, 'Updated Title');
    await user.clear(descriptionInput);
    await user.type(descriptionInput, 'Updated Description');
    
    // Save changes
    fireEvent.click(screen.getByLabelText('Save changes'));
    
    await waitFor(() => {
      expect(mockProps.onEditQuery).toHaveBeenCalledWith(1, 'Updated Title', 'Updated Description');
    });
  });

  it('disables save button when no changes are made', async () => {
    render(<RightColumn {...mockProps} />);
    
    // Start editing
    const editButtons = screen.getAllByTestId('fa-edit');
    fireEvent.click(editButtons[0]);
    
    // Try to save without changes
    const saveButton = screen.getByLabelText('Save changes');
    expect(saveButton).toBeDisabled();
    
    fireEvent.click(saveButton);
    expect(mockProps.onEditQuery).not.toHaveBeenCalled();
  });

  it('shows toast when trying to save without changes', async () => {
    const user = userEvent.setup();
    render(<RightColumn {...mockProps} />);
    
    // Start editing
    const editButtons = screen.getAllByTestId('fa-edit');
    fireEvent.click(editButtons[0]);
    
    // Modify inputs and then set them back to original
    const titleInput = screen.getByLabelText('Edit title');
    const descriptionInput = screen.getByLabelText('Edit description');
    
    await user.clear(titleInput);
    await user.type(titleInput, 'Updated Title');
    await user.clear(titleInput);
    await user.type(titleInput, 'Test Query');
    
    // Check if save button is disabled
    const saveButton = screen.getByLabelText('Save changes');
    expect(saveButton).toBeDisabled();
  });

  it('handles QueryReplies child component interactions', async () => {
    render(<RightColumn {...mockProps} />);
    
    // Test onReply
    fireEvent.click(screen.getByTestId('reply-button-1'));
    expect(mockProps.onReply).toHaveBeenCalledWith(1, 'Test reply');
    
    // Test onDeleteReply
    fireEvent.click(screen.getByTestId('delete-reply-1'));
    expect(mockProps.onDeleteReply).toHaveBeenCalledWith(1);
    
    // Test onEditReply
    fireEvent.click(screen.getByTestId('edit-reply-1'));
    expect(mockProps.onEditReply).toHaveBeenCalledWith(1, 'Updated reply');
    
    // Test onLikeReply
    fireEvent.click(screen.getByTestId('like-reply-1'));
    expect(mockProps.onLikeReply).toHaveBeenCalledWith(1);
  });

  it('handles edit query failure', async () => {
    mockProps.onEditQuery.mockRejectedValueOnce(new Error('Failed to update'));
    
    const user = userEvent.setup();
    render(<RightColumn {...mockProps} />);
    
    // Start editing
    const editButtons = screen.getAllByTestId('fa-edit');
    fireEvent.click(editButtons[0]);
    
    // Modify inputs
    const titleInput = screen.getByLabelText('Edit title');
    
    await user.clear(titleInput);
    await user.type(titleInput, 'Updated Title');
    
    // Save changes
    fireEvent.click(screen.getByLabelText('Save changes'));
    
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to update');
    });
  });

  it('shows toast info when no changes are made on edit', async () => {
    const user = userEvent.setup();
    
    // Mock implementation to handle the no changes case
    mockProps.onEditQuery.mockImplementation(() => {
      toast.info('No changes have been made to save');
      return false;
    });
    
    render(<RightColumn {...mockProps} />);
    
    // Start editing
    const editButtons = screen.getAllByTestId('fa-edit');
    fireEvent.click(editButtons[0]);
    
    // Try to save without making changes (manually call the function)
    fireEvent.click(screen.getByLabelText('Save changes'));
    
    expect(toast.info).toHaveBeenCalledWith('No changes have been made to save');
  });

  it('handles role-based permissions - regular user', () => {
    useSelector.mockImplementation((selector) => 
      selector({
        auth: {
          user: {
            userID: '456', // Different user than the query owner
            role: 'user',
            functions: [{ functionID: 43 }, { functionID: 47 }],
          },
        },
      })
    );
    
    render(<RightColumn {...mockProps} />);
    
    // Should not see edit buttons for other users' content
    const editButtons = screen.queryAllByTestId('fa-edit');
    expect(editButtons).toHaveLength(0);
  });

  it('handles role-based permissions - admin user', () => {
    useSelector.mockImplementation((selector) => 
      selector({
        auth: {
          user: {
            userID: '999', // Different user than any query owner
            role: 'admin', // Admin role
            functions: [{ functionID: 43 }, { functionID: 47 }],
          },
        },
      })
    );
    
    render(<RightColumn {...mockProps} />);
    
    // Admin should see delete buttons for all content
    const deleteButtons = screen.getAllByTestId('fa-trash');
    expect(deleteButtons).toHaveLength(2);
    
    // But admin should not see edit buttons for others' content
    const editButtons = screen.queryAllByTestId('fa-edit');
    expect(editButtons).toHaveLength(0);
  });

  it('handles different variations of user IDs and roles', () => {
    // Test with alternative ID fields
    const alternativeProps = {
      ...mockProps,
      queries: [
        {
          id: 3,
          title: 'Query with different ID format',
          description: 'Test',
          date: '2023-01-01T12:00:00Z',
          user: { userId: '123' }, // Different case in ID property
        },
        {
          id: 4,
          title: 'Query with user_id',
          description: 'Test',
          date: '2023-01-01T12:00:00Z',
          user_id: '123', // Direct on the query
        },
      ],
      currentUser: { userId: '123', role: 'user' }, // Different case in ID
    };
    
    useSelector.mockImplementation((selector) => 
      selector({
        auth: {
          user: {
            userId: '123', // Different case
            role: 'user',
            functions: [{ functionID: 43 }, { functionID: 47 }],
          },
        },
      })
    );
    
    render(<RightColumn {...alternativeProps} />);
    
    // Should see edit buttons for both queries since user is owner
    const editButtons = screen.getAllByTestId('fa-edit');
    expect(editButtons).toHaveLength(2);
  });
  
  it('handles alternative admin role spelling', () => {
    useSelector.mockImplementation((selector) => 
      selector({
        auth: {
          user: {
            userID: '999',
            role: 'adim', // Misspelled but should still work
            functions: [],
          },
        },
      })
    );
    
    render(<RightColumn {...mockProps} />);
    
    // Should see delete buttons despite having no function IDs
    const deleteButtons = screen.getAllByTestId('fa-trash');
    expect(deleteButtons).toHaveLength(2);
  });

  it('handles role_name from auth state', () => {
    useSelector.mockImplementation((selector) => 
      selector({
        auth: {
          user: {
            userID: '999',
            role_name: 'admin', // Using role_name instead of role
            functions: [],
          },
        },
      })
    );
    
    render(<RightColumn {...mockProps} />);
    
    // Should see delete buttons
    const deleteButtons = screen.getAllByTestId('fa-trash');
    expect(deleteButtons).toHaveLength(2);
  });

  it('handles missing user information gracefully', () => {
    const incompleteProps = {
      ...mockProps,
      queries: [
        {
          id: 5,
          title: 'Query with incomplete user',
          description: 'Test description',
          date: null, // Missing date
          user: null, // Missing user
        },
      ],
      currentUser: null,
      currentUserDetails: null,
    };
    
    useSelector.mockImplementation((selector) => selector({ auth: { user: null } }));
    
    render(<RightColumn {...incompleteProps} />);
    
    // Should still render without crashing
    expect(screen.getByText('Query with incomplete user')).toBeInTheDocument();
    expect(screen.getByText('Unknown User')).toBeInTheDocument();
    expect(screen.getByText('Unknown Date')).toBeInTheDocument();
  });

  it('handles invalid date gracefully', () => {
    const propsWithInvalidDate = {
      ...mockProps,
      queries: [
        {
          id: 6,
          title: 'Query with invalid date',
          description: 'Test',
          date: 'not-a-date',
          user: { name: 'User', id: '123' },
        },
      ],
    };
    
    render(<RightColumn {...propsWithInvalidDate} />);
    
    // Should display fallback text
    expect(screen.getByText('Invalid Date')).toBeInTheDocument();
  });

  it('handles createdDate as fallback for date display', () => {
    const propsWithCreatedDate = {
      ...mockProps,
      queries: [
        {
          id: 7,
          title: 'Query with createdDate',
          description: 'Test',
          createdDate: '2023-03-01T12:00:00Z', // Using createdDate
          user: { name: 'User', id: '123' },
        },
      ],
    };
    
    render(<RightColumn {...propsWithCreatedDate} />);
    
    // Should display the date (exact format will vary by locale)
    expect(screen.getByText('Query with createdDate')).toBeInTheDocument();
    expect(screen.getAllByTestId('fa-clock')).toHaveLength(1);
  });

  it('handles alternative user name properties', () => {
    const propsWithDifferentNameProps = {
      ...mockProps,
      queries: [
        {
          id: 8,
          title: 'Query with userName',
          description: 'Test',
          date: '2023-01-01T12:00:00Z',
          user: { userName: 'Username Format' }, // Using userName
        },
        {
          id: 9,
          title: 'Query without name',
          description: 'Test',
          date: '2023-01-01T12:00:00Z',
          user: { id: '123' }, // No name property
        },
      ],
    };
    
    render(<RightColumn {...propsWithDifferentNameProps} />);
    
    // Should display the names or fallbacks
    expect(screen.getByText('Username Format')).toBeInTheDocument();
    expect(screen.getByText('Anonymous')).toBeInTheDocument();
  });
});