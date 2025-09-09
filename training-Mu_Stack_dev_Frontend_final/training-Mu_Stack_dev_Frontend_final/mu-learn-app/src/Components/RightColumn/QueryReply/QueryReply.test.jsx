import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import QueryReplies from './QueryReply';
import '@testing-library/jest-dom';

// src/Components/RightColumn/QueryReply/QueryReply.test.jsx

// Mock required icons and components
vi.mock('../../../assets/AssetsImport', () => ({
  FaUser: () => <span data-testid="icon-user">User</span>,
  FaClock: () => <span data-testid="icon-clock">Clock</span>,
  FaEdit: () => <span data-testid="icon-edit">Edit</span>,
  FaTrash: () => <span data-testid="icon-trash">Delete</span>,
  FaReply: () => <span data-testid="icon-reply">Reply</span>,
  FaChevronUp: () => <span data-testid="icon-chevron-up">Up</span>,
  FaChevronDown: () => <span data-testid="icon-chevron-down">Down</span>,
  FaAngleDown: () => <span data-testid="icon-angle-down">MoreDown</span>,
}));

// Mock the Like button component
vi.mock('../like/Like', () => ({
  default: ({ replyId, isLiked, likeCount, onLikeStatusChange }) => (
    <button 
      data-testid={`like-button-${replyId}`}
      data-liked={isLiked}
      data-count={likeCount}
      onClick={() => onLikeStatusChange(replyId, !isLiked, isLiked ? likeCount - 1 : likeCount + 1)}
    >
      {isLiked ? 'Unlike' : 'Like'} ({likeCount})
    </button>
  )
}));

// Mock toast notification
vi.mock('react-toastify', () => ({
  toast: {
    info: vi.fn(),
    error: vi.fn(),
    success: vi.fn()
  }
}));

// Mock data
const mockReplies = [
  {
    id: '1',
    replyID: '1',
    content: 'This is reply 1',
    replyText: 'This is reply 1',
    userName: 'User1',
    userID: '101',
    createdDate: '2023-01-01T12:00:00',
    updatedDate: null,
    counter: 5,
    isLikedByUser: true
  },
  {
    id: '2',
    replyID: '2',
    content: 'This is reply 2',
    replyText: 'This is reply 2',
    userName: 'User2',
    userID: '102',
    createdDate: '2023-01-02T12:00:00',
    updatedDate: null,
    likesCounter: 3,
    isLikedByUser: false
  },
  {
    id: '3',
    replyID: '3',
    content: 'This is reply 3',
    replyText: 'This is reply 3',
    userName: 'User3',
    userID: '103',
    createdDate: '2023-01-03T12:00:00',
    updatedDate: null,
    likeCount: 1,
    isLikedByUser: false
  },
  {
    id: '4',
    replyID: '4',
    content: 'This is reply 4',
    replyText: 'This is reply 4',
    userName: 'User4',
    userID: '104',
    createdDate: '2023-01-04T12:00:00',
    updatedDate: null,
    likes: 0,
    isLikedByUser: false
  }
];

// Long reply for truncation tests
const longReply = {
  id: '5',
  replyID: '5',
  content: 'This is a very long reply that should be truncated. '.repeat(20),
  userName: 'User5',
  userID: '105',
  createdDate: '2023-01-05T12:00:00',
  counter: 0,
  isLikedByUser: false
};

// Mock query
const mockQuery = {
  id: 'q1',
  title: 'Test Query',
  content: 'Test query content',
  replies: mockReplies
};

// Mock query with long reply
const mockQueryWithLongReply = {
  id: 'q2',
  title: 'Query with long reply',
  content: 'Content with long reply',
  replies: [...mockReplies, longReply]
};

// Mock query with no replies
const mockQueryNoReplies = {
  id: 'q3',
  title: 'Query with no replies',
  content: 'No replies here',
  replies: []
};

// Setup render function with store
const setupComponent = (
  query = mockQuery,
  userRole = 'User',
  userId = '101',
  userFunctions = [{ functionID: 23 }]
) => {
  const onReply = vi.fn();
  const onDeleteReply = vi.fn();
  const onEditReply = vi.fn().mockResolvedValue(true);
  const onLikeReply = vi.fn();

  const store = configureStore({
    reducer: {
      auth: () => ({
        user: {
          userID: userId,
          role: userRole,
          role_name: userRole,
          functions: userFunctions
        }
      })
    }
  });

  return {
    ...render(
      <Provider store={store}>
        <QueryReplies
          query={query}
          onReply={onReply}
          onDeleteReply={onDeleteReply}
          onEditReply={onEditReply}
          onLikeReply={onLikeReply}
        />
      </Provider>
    ),
    onReply,
    onDeleteReply,
    onEditReply,
    onLikeReply,
    store
  };
};

describe('QueryReplies Component', () => {
  // Cleanup between tests
  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering Tests', () => {
    it('should render in collapsed state initially', () => {
      setupComponent();
      
      // Check for show replies button
      expect(screen.getByText(/Show Replies/)).toBeInTheDocument();
      expect(screen.getByText(/\(4\)/)).toBeInTheDocument(); // 4 replies count
      
      // No replies should be visible yet
      expect(screen.queryByText('This is reply 1')).not.toBeInTheDocument();
    });

    it('should render reply button when user has reply access', () => {
      setupComponent(mockQuery, 'User', '101', [{ functionID: 23 }]);
      
      expect(screen.getByText('Reply')).toBeInTheDocument();
    });
    
    it('should not render reply button when user lacks reply access', () => {
      setupComponent(mockQuery, 'User', '101', [{ functionID: 24 }]);
      
      expect(screen.queryByText('Reply')).not.toBeInTheDocument();
    });

    it('should show message when no replies exist', async () => {
      setupComponent(mockQueryNoReplies);
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      expect(screen.getByText(/No replies yet/)).toBeInTheDocument();
    });
  });

  describe('Expansion and Collapse', () => {
    it('should expand and show replies when toggled', async () => {
      setupComponent();
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Should show the first 3 replies (default pagination)
      expect(screen.getByText('This is reply 1')).toBeInTheDocument();
      expect(screen.getByText('This is reply 2')).toBeInTheDocument();
      expect(screen.getByText('This is reply 3')).toBeInTheDocument();
      
      // The 4th reply shouldn't be visible until loading more
      expect(screen.queryByText('This is reply 4')).not.toBeInTheDocument();
      
      // Should show "Hide Replies" now
      expect(screen.getByText(/Hide Replies/)).toBeInTheDocument();
    });

    it('should collapse and hide replies when toggled again', async () => {
      setupComponent();
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Collapse again
      await userEvent.click(screen.getByText(/Hide Replies/));
      
      // No replies should be visible
      expect(screen.queryByText('This is reply 1')).not.toBeInTheDocument();
      
      // Should show "Show Replies" again
      expect(screen.getByText(/Show Replies/)).toBeInTheDocument();
    });
  });

  describe('Permission-based UI', () => {
    it('should show edit button only for reply owner', async () => {
      setupComponent(mockQuery, 'User', '101'); // User with ID 101 owns reply 1
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Should have edit button for owned reply
      const editButtons = screen.getAllByTestId('icon-edit');
      expect(editButtons.length).toBe(1); // Only one edit button for the owned reply
    });

    it('should show delete button for owner and admin users', async () => {
      setupComponent(mockQuery, 'Admin', '999'); // Admin who doesn't own any replies
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Admin should see delete buttons for all replies
      const deleteButtons = screen.getAllByTestId('icon-trash');
      expect(deleteButtons.length).toBe(4); // All replies have delete button
    });

    it('regular users should only see delete button for their own replies', async () => {
      setupComponent(mockQuery, 'User', '102'); // User who owns only reply 2
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Should have one delete button for owned reply
      const deleteButtons = screen.getAllByTestId('icon-trash');
      expect(deleteButtons.length).toBe(1);
    });
  });

  describe('Reply Interactions', () => {
    it('should call onReply when reply button is clicked', async () => {
      const { onReply } = setupComponent();
      
      await userEvent.click(screen.getByText('Reply'));
      
      expect(onReply).toHaveBeenCalledWith(mockQuery);
    });

    it('should start editing a reply when edit button is clicked', async () => {
      setupComponent(mockQuery, 'User', '101'); // User who owns reply 1
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Click edit button on the first reply
      const editButtons = screen.getAllByTestId('icon-edit');
      await userEvent.click(editButtons[0]);
      
      // Should show textarea with reply content
      const textarea = screen.getByRole('textbox');
      expect(textarea).toBeInTheDocument();
      expect(textarea.value).toBe('This is reply 1');
      
      // Should show Cancel and Save Changes buttons
      expect(screen.getByText('Cancel')).toBeInTheDocument();
      expect(screen.getByText('Save Changes')).toBeInTheDocument();
    });

    it('should cancel editing when Cancel button is clicked', async () => {
      setupComponent(mockQuery, 'User', '101'); // User who owns reply 1
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Start editing
      const editButtons = screen.getAllByTestId('icon-edit');
      await userEvent.click(editButtons[0]);
      
      // Click Cancel
      await userEvent.click(screen.getByText('Cancel'));
      
      // Should no longer show textarea
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      
      // Reply content should be visible again
      expect(screen.getByText('This is reply 1')).toBeInTheDocument();
    });

    it('should call onEditReply when Save Changes is clicked with modified content', async () => {
      const { onEditReply } = setupComponent(mockQuery, 'User', '101');
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Start editing
      const editButtons = screen.getAllByTestId('icon-edit');
      await userEvent.click(editButtons[0]);
      
      // Change textarea content
      const textarea = screen.getByRole('textbox');
      await userEvent.clear(textarea);
      await userEvent.type(textarea, 'Updated reply content');
      
      // Save changes
      await userEvent.click(screen.getByText('Save Changes'));
      
      // Should call onEditReply with correct arguments
      expect(onEditReply).toHaveBeenCalledWith('q1', '1', 'Updated reply content');
    });

    it('should show toast warning when trying to save unchanged content', async () => {
      const { toast } = await import('react-toastify');
      setupComponent(mockQuery, 'User', '101');
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Start editing
      const editButtons = screen.getAllByTestId('icon-edit');
      await userEvent.click(editButtons[0]);
      
      // Click Save without modifying the content
      await userEvent.click(screen.getByText('Save Changes'));
      
      // Should show toast warning
      expect(toast.info).toHaveBeenCalledWith('No changes have been made to save');
    });

    it('should call onDeleteReply when delete button is clicked', async () => {
      const { onDeleteReply } = setupComponent(mockQuery, 'User', '101');
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Click delete button
      const deleteButtons = screen.getAllByTestId('icon-trash');
      await userEvent.click(deleteButtons[0]);
      
      // Should call onDeleteReply with correct arguments
      expect(onDeleteReply).toHaveBeenCalledWith('q1', '1');
    });

    it('should toggle like status when like button is clicked', async () => {
      const { onLikeReply } = setupComponent();
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Click like button on a reply
      await userEvent.click(screen.getByTestId('like-button-1'));
      
      // Should call onLikeReply with correct arguments
      expect(onLikeReply).toHaveBeenCalledWith('1', false, 4); // Unliking, so count goes from 5 to 4
    });
  });

  describe('Pagination and Loading More', () => {
    it('should show Load More button when there are more replies', async () => {
      setupComponent();
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Should show Load More button
      expect(screen.getByText(/Load More Replies/)).toBeInTheDocument();
      expect(screen.getByText(/3 of 4/)).toBeInTheDocument();
    });

    it('should load more replies when Load More button is clicked', async () => {
      setupComponent();
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Initially, fourth reply shouldn't be visible
      expect(screen.queryByText('This is reply 4')).not.toBeInTheDocument();
      
      // Click Load More
      await userEvent.click(screen.getByText(/Load More Replies/));
      
      // Mock the async delay
      await waitFor(() => {
        expect(screen.getByText('This is reply 4')).toBeInTheDocument();
      }, { timeout: 1000 });
      
      // Should not show Load More button anymore
      expect(screen.queryByText(/Load More Replies/)).not.toBeInTheDocument();
    });
  });

  describe('TruncatedReply Component', () => {
    it('should truncate long replies and show "Show more" button', async () => {
      setupComponent(mockQueryWithLongReply);
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Load more to see the long reply
      await userEvent.click(screen.getByText(/Load More Replies/));
      
      // Wait for the long reply to appear
      await waitFor(() => {
        expect(screen.getByText(/Show more/)).toBeInTheDocument();
      }, { timeout: 1000 });
    });

    it('should expand truncated replies when "Show more" is clicked', async () => {
      setupComponent(mockQueryWithLongReply);
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Load more to see the long reply
      await userEvent.click(screen.getByText(/Load More Replies/));
      
      // Wait for the long reply to appear and click "Show more"
      await waitFor(async () => {
        await userEvent.click(screen.getByText(/Show more/));
        expect(screen.getByText(/Show less/)).toBeInTheDocument();
      }, { timeout: 1000 });
    });
  });

  describe('Helper Functions', () => {
    it('should format dates correctly', () => {
      setupComponent();
      
      // Expand replies to see formatted dates
      userEvent.click(screen.getByText(/Show Replies/));
      
      // Check the actual implementation through the rendered output
      // This is an indirect test of the formatDateTime function
      expect(screen.getAllByTestId('icon-clock').length).toBeGreaterThan(0);
    });
    
    it('should handle null or undefined dates', async () => {
      const replyWithBadDate = {
        id: '6',
        replyID: '6',
        content: 'Reply with bad date',
        userName: 'User6',
        userID: '106',
        createdDate: null,
        counter: 0,
        isLikedByUser: false
      };
      
      const queryWithBadDate = {
        ...mockQuery,
        replies: [...mockReplies, replyWithBadDate]
      };
      
      setupComponent(queryWithBadDate);
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Load more to see all replies
      await userEvent.click(screen.getByText(/Load More Replies/));
      
      // The component should not crash with bad date
      await waitFor(() => {
        expect(screen.getByText('Reply with bad date')).toBeInTheDocument();
      }, { timeout: 1000 });
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle replies with missing properties gracefully', async () => {
      const replyWithMissingProps = {
        id: '7', // Only has ID, missing other properties
      };
      
      const queryWithBadReply = {
        ...mockQuery,
        replies: [...mockReplies, replyWithMissingProps]
      };
      
      setupComponent(queryWithBadReply);
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Load more to see all replies
      await userEvent.click(screen.getByText(/Load More Replies/));
      
      // Component should render without crashing
      await waitFor(() => {
        expect(screen.getAllByTestId('icon-user').length).toBe(5); // 5 replies with user icon
      }, { timeout: 1000 });
    });

    it('should handle errors during like/unlike operations', async () => {
      const { onLikeReply } = setupComponent();
      
      // Make onLikeReply throw an error
      onLikeReply.mockImplementation(() => {
        throw new Error('Like error');
      });
      
      // Expand replies
      await userEvent.click(screen.getByText(/Show Replies/));
      
      // Click like button (should not crash despite error)
      await userEvent.click(screen.getByTestId('like-button-1'));
      
      // Component should still be rendered
      expect(screen.getByText('This is reply 1')).toBeInTheDocument();
    });

    it('should handle undefined user in Redux store', async () => {
      // Create store with undefined user
      const store = configureStore({
        reducer: {
          auth: () => ({ user: undefined })
        }
      });
      
      const onReply = vi.fn();
      const onDeleteReply = vi.fn();
      const onEditReply = vi.fn();
      const onLikeReply = vi.fn();
      
      render(
        <Provider store={store}>
          <QueryReplies
            query={mockQuery}
            onReply={onReply}
            onDeleteReply={onDeleteReply}
            onEditReply={onEditReply}
            onLikeReply={onLikeReply}
          />
        </Provider>
      );
      
      // Component should render without crashing
      expect(screen.getByText(/Show Replies/)).toBeInTheDocument();
      
      // No reply button should be visible (no permissions)
      expect(screen.queryByText('Reply')).not.toBeInTheDocument();
    });
  });
});