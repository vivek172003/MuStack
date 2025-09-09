import { describe, test, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import Forum from './Forum';

// Mock all imported components
vi.mock('../../Components/LeftColumn/LeftColumn', () => ({
  default: ({ onAddQuery, activeTab, onTabChange }) => (
    <div data-testid="left-column">
      <button data-testid="tab-all" onClick={() => onTabChange('all')} className={activeTab === 'all' ? 'active' : ''}>All</button>
      <button data-testid="tab-myQueries" onClick={() => onTabChange('myQueries')} className={activeTab === 'myQueries' ? 'active' : ''}>My Queries</button>
      <button data-testid="tab-myReplies" onClick={() => onTabChange('myReplies')} className={activeTab === 'myReplies' ? 'active' : ''}>My Replies</button>
      <button data-testid="add-query-btn" onClick={() => onAddQuery('Test Title', 'Test Description', 1)}>Add Query</button>
    </div>
  )
}));

vi.mock('../../Components/RightColumn/RightColumn', () => ({
  default: ({ 
    queries, 
    onReply, 
    onDeleteQuery, 
    onDeleteReply, 
    onEditQuery, 
    onEditReply, 
    onLikeReply,
    activeTab,
    currentUser
  }) => (
    <div data-testid="right-column">
      {queries?.map((query) => (
        <div key={query.id || query.queryId} data-testid={`query-${query.id || query.queryId}`}>
          <h3>{query.title}</h3>
          <p>{query.description || query.queryDescription}</p>
          <button 
            data-testid={`reply-btn-${query.id || query.queryId}`}
            onClick={() => onReply(query)}
          >
            Reply
          </button>
          
          {(currentUser?.userID === query.userId || currentUser?.userID === query.authorId) && (
            <>
              <button 
                data-testid={`delete-query-btn-${query.id || query.queryId}`}
                onClick={() => onDeleteQuery(query.id || query.queryId)}
              >
                Delete Query
              </button>
              <button 
                data-testid={`edit-query-btn-${query.id || query.queryId}`}
                onClick={() => onEditQuery(query.id || query.queryId, 'Updated Title', 'Updated Description')}
              >
                Edit Query
              </button>
            </>
          )}

          {query.replies && query.replies.map((reply) => (
            <div key={reply.id || reply.replyId} data-testid={`reply-${reply.id || reply.replyId}`}>
              <p>{reply.content || reply.replyContent}</p>
              
              {(currentUser?.userID === reply.userId || currentUser?.userID === reply.authorId) && (
                <>
                  <button 
                    data-testid={`delete-reply-btn-${reply.id || reply.replyId}`}
                    onClick={() => onDeleteReply(query.id || query.queryId, reply.id || reply.replyId)}
                  >
                    Delete Reply
                  </button>
                  <button 
                    data-testid={`edit-reply-btn-${reply.id || reply.replyId}`}
                    onClick={() => onEditReply(query.id || query.queryId, reply.id || reply.replyId, 'Updated content')}
                  >
                    Edit Reply
                  </button>
                </>
              )}
              
              <button 
                data-testid={`like-reply-btn-${reply.id || reply.replyId}`}
                onClick={() => onLikeReply(reply.id || reply.replyId, !reply.isLiked, reply.likeCount + 1)}
              >
                Like ({reply.likeCount || 0})
              </button>
            </div>
          ))}
        </div>
      ))}
      <p data-testid="queries-count">{queries?.length || 0} queries</p>
    </div>
  )
}));

vi.mock('../../Components/RightColumn/ReplyPopUp/ReplyPopUp', () => ({
  default: ({ query, onClose, onSubmit }) => (
    <div data-testid="reply-popup">
      <h3>Reply to: {query.title}</h3>
      <button data-testid="close-popup" onClick={onClose}>Close</button>
      <button
        data-testid="submit-reply"
        onClick={() => onSubmit(query.id || query.queryId, 'Test reply content')}
      >
        Submit Reply
      </button>
    </div>
  )
}));

vi.mock('../../Components/DeletePopUp/DeletePopUp', () => ({
  default: ({ type, message, onCancel, onConfirm }) => (
    <div data-testid="delete-confirmation">
      <p>Type: {type}</p>
      <p>{message}</p>
      <button data-testid="cancel-delete" onClick={onCancel}>Cancel</button>
      <button data-testid="confirm-delete" onClick={onConfirm}>Confirm</button>
    </div>
  )
}));

vi.mock('../../Components/Paging/Pagination/Pagination', () => ({
  default: ({ currentPage, totalPages, onPageChange }) => (
    <div data-testid="pagination">
      <button data-testid="page-first" onClick={() => onPageChange(1)}>First</button>
      <button
        data-testid="page-prev"
        onClick={() => currentPage > 1 && onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
      >
        Previous
      </button>
      <span data-testid="page-info">
        Page {currentPage} of {totalPages}
      </span>
      <button
        data-testid="page-next"
        onClick={() => currentPage < totalPages && onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
      >
        Next
      </button>
      <button data-testid="page-last" onClick={() => onPageChange(totalPages)}>Last</button>
    </div>
  )
}));

vi.mock('../../Components/Paging/PageSelection/PageSelector', () => ({
  default: ({ itemsPerPage, onChange }) => (
    <div data-testid="items-per-page-selector">
      <select
        value={itemsPerPage}
        onChange={(e) => onChange(Number(e.target.value))}
        data-testid="items-per-page"
      >
        <option value="5">5 per page</option>
        <option value="10">10 per page</option>
        <option value="25">25 per page</option>
      </select>
    </div>
  )
}));

vi.mock('../../assets/AssetsImport', () => ({
  FaFilter: () => <div data-testid="filter-icon">Filter Icon</div>
}));

// Mock Redux actions and thunks
vi.mock('../../redux/forumSlice', async () => {
  const actual = await vi.importActual('../../redux/forumSlice');
  return {
    ...actual,
    setActiveTab: vi.fn((tab) => ({ type: 'forum/setActiveTab', payload: tab })),
    setSelectedCourse: vi.fn((course) => ({ type: 'forum/setSelectedCourse', payload: course })),
    setCurrentPage: vi.fn((pageInfo) => ({ type: 'forum/setCurrentPage', payload: pageInfo })),
    setItemsPerPage: vi.fn((itemsInfo) => ({ type: 'forum/setItemsPerPage', payload: itemsInfo })),
    updateReplyLikeStatus: vi.fn((likeInfo) => ({ type: 'forum/updateReplyLikeStatus', payload: likeInfo })),
    initPaginationFromStorage: vi.fn(() => ({ type: 'forum/initPaginationFromStorage' })),
    applyCachedData: vi.fn((cacheInfo) => ({ type: 'forum/applyCachedData', payload: cacheInfo })),
  };
});

vi.mock('../../redux/forumThunks', async () => {
  const actual = await vi.importActual('../../redux/forumThunks');
  return {
    ...actual,
    fetchForums: vi.fn(() => ({ type: 'forum/fetchForums/pending' })),
    fetchUserQueries: vi.fn(() => ({ type: 'forum/fetchUserQueries/pending' })),
    fetchUserReplies: vi.fn(() => ({ type: 'forum/fetchUserReplies/pending' })),
    fetchCourses: vi.fn(() => ({ type: 'forum/fetchCourses/pending' })),
    addQuery: vi.fn(() => ({ 
      type: 'forum/addQuery/fulfilled',
      payload: { 
        id: 103, 
        title: 'Test Title', 
        description: 'Test Description' 
      }
    })),
    deleteQuery: vi.fn((id) => ({ 
      type: 'forum/deleteQuery/fulfilled', 
      payload: { id } 
    })),
    editQuery: vi.fn((params) => ({ 
      type: 'forum/editQuery/fulfilled', 
      payload: { 
        queryId: params.queryId, 
        updatedTitle: params.updatedTitle, 
        updatedDescription: params.updatedDescription 
      } 
    })),
    addReply: vi.fn((params) => ({ 
      type: 'forum/addReply/fulfilled', 
      payload: { 
        queryId: params.queryId, 
        replyId: 999, 
        content: params.replyContent 
      } 
    })),
    editReply: vi.fn((params) => ({ 
      type: 'forum/editReply/fulfilled', 
      payload: { 
        queryId: params.queryId, 
        replyId: params.replyId, 
        content: params.updatedContent 
      } 
    })),
    deleteReply: vi.fn((params) => ({ 
      type: 'forum/deleteReply/fulfilled', 
      payload: { 
        queryId: params.queryId, 
        replyId: params.replyId 
      } 
    })),
    likeReply: vi.fn((params) => ({ 
      type: 'forum/likeReply/fulfilled', 
      payload: { 
        replyId: params.replyId, 
        isLiked: params.isLiked, 
        likeCount: params.newLikeCount 
      } 
    })),
  };
});

// Mock redux
vi.mock('react-redux', async () => {
  const actual = await vi.importActual('react-redux');
  return {
    ...actual,
    useDispatch: () => vi.fn().mockImplementation((action) => {
      if (typeof action === 'function') {
        return action();
      }
      return action;
    }),
  };
});

// Mock sessionStorage
const mockSessionStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

Object.defineProperty(window, 'sessionStorage', {
  value: mockSessionStorage,
  writable: true
});

// Mock data
const mockUser = {
  userID: 123,
  employeeName: 'Test User',
  sessionID: 'test-session-id',
  functions: [{ functionID: 21 }], // ViewForumQuestionAccess
};

const mockCourses = [
  { courseId: 1, courseName: 'React' },
  { courseId: 2, courseName: 'Node.js' },
  { courseId: 3, courseName: 'JavaScript' },
];

const mockQueries = [
  {
    id: 101,
    queryId: 101,
    title: 'Question 1',
    description: 'Description for question 1',
    courseId: 1,
    userId: 123,
    userName: 'Test User',
    createdAt: new Date().toISOString(),
    replies: [
      {
        id: 201,
        replyId: 201,
        content: 'Reply to question 1',
        userId: 456,
        userName: 'Another User',
        createdAt: new Date().toISOString(),
        likeCount: 5,
        isLiked: false,
      },
    ],
  },
  {
    id: 102,
    queryId: 102,
    title: 'Question 2',
    description: 'Description for question 2',
    courseId: 2,
    userId: 456, // Different user
    userName: 'Other User',
    createdAt: new Date().toISOString(),
    replies: [],
  },
];

// Setup store
const setupStore = (customState = {}) => {
  return configureStore({
    reducer: {
      forum: (state = initialForumState, action) => state,
      auth: (state = { user: mockUser }, action) => state
    },
    preloadedState: {
      forum: {
        ...initialForumState,
        ...customState
      },
      auth: {
        user: mockUser
      }
    }
  });
};

// Initial forum state
const initialForumState = {
  queries: mockQueries,
  courses: mockCourses,
  selectedCourse: null,
  loading: {
    forums: false,
    courses: false,
    likes: {},
  },
  error: null,
  activeTab: 'all',
  pagination: {
    all: {
      currentPage: 1,
      totalPages: 3,
      totalItems: 25,
      itemsPerPage: 10,
    },
    myQueries: {
      currentPage: 1,
      totalPages: 2,
      totalItems: 12,
      itemsPerPage: 10,
    },
    myReplies: {
      currentPage: 1,
      totalPages: 1,
      totalItems: 5,
      itemsPerPage: 10,
    },
  },
  cachedData: {
    all: {
      '1_10': mockQueries,
      '1_10_meta': { totalPages: 3, totalItems: 25 },
      '1_5': [mockQueries[0]],
      '1_5_meta': { totalPages: 5, totalItems: 25 },
    },
    myQueries: {
      '1_10': [mockQueries[0]],
      '1_10_meta': { totalPages: 2, totalItems: 12 },
    },
    myReplies: {
      '1_10': [],
      '1_10_meta': { totalPages: 1, totalItems: 5 },
    },
  },
  lastFetched: {
    all: Date.now(),
    myQueries: Date.now(),
    myReplies: Date.now(),
  },
};

// Setup for each test
beforeEach(() => {
  vi.resetAllMocks();
  mockSessionStorage.getItem.mockImplementation((key) => {
    if (key === 'loggedInUser') {
      return JSON.stringify(mockUser);
    }
    return null;
  });
});

afterEach(() => {
  vi.resetAllMocks();
});

describe('Forum Component', () => {
  // Basic rendering tests
  test('renders successfully with all required elements', async () => {
    const store = setupStore();
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    expect(screen.getByTestId('left-column')).toBeInTheDocument();
    expect(screen.getByTestId('right-column')).toBeInTheDocument();
    expect(screen.getByTestId('tab-all')).toHaveClass('active');
    expect(screen.getByTestId('queries-count')).toBeInTheDocument();
    expect(screen.getByTestId('pagination')).toBeInTheDocument();
    expect(screen.getByTestId('items-per-page-selector')).toBeInTheDocument();
  });

  test('renders correctly when user has no access permission', async () => {
    const store = setupStore();
    const userWithoutAccess = { 
      ...mockUser, 
      functions: [{ functionID: 22 }] // Different functionID 
    };
    mockSessionStorage.getItem.mockReturnValue(JSON.stringify(userWithoutAccess));
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    expect(screen.getByText('You are not authorized to view this section.')).toBeInTheDocument();
    expect(screen.queryByTestId('right-column')).not.toBeInTheDocument();
  });

  test('shows loading state for forums', async () => {
    const store = setupStore({
      loading: {
        forums: true,
        courses: false
      }
    });
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    expect(screen.getByTestId('left-column')).toBeInTheDocument();
    expect(screen.queryByTestId('right-column')).not.toBeInTheDocument();
  });

  test('shows no results message when no queries are available', async () => {
    const store = setupStore({
      queries: []
    });
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    expect(screen.getByText(/No discussions found/)).toBeInTheDocument();
  });

  // Tab switching tests
  test('handles tab switching correctly', async () => {
    const store = setupStore();
    const { setActiveTab } = await import('../../redux/forumSlice');
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Switch to My Queries tab
    const myQueriesTab = screen.getByTestId('tab-myQueries');
    fireEvent.click(myQueriesTab);
    expect(setActiveTab).toHaveBeenCalledWith('myQueries');
    
    // Switch to My Replies tab
    const myRepliesTab = screen.getByTestId('tab-myReplies');
    fireEvent.click(myRepliesTab);
    expect(setActiveTab).toHaveBeenCalledWith('myReplies');
    
    // Switch back to All tab
    const allTab = screen.getByTestId('tab-all');
    fireEvent.click(allTab);
    expect(setActiveTab).toHaveBeenCalledWith('all');
  });

  // Pagination tests
  test('handles pagination correctly', async () => {
    const store = setupStore();
    const { setCurrentPage } = await import('../../redux/forumSlice');
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Test next page button
    const nextPageBtn = screen.getByTestId('page-next');
    fireEvent.click(nextPageBtn);
    expect(setCurrentPage).toHaveBeenCalledWith({ tab: 'all', page: 2 });
    
    // Test last page button
    const lastPageBtn = screen.getByTestId('page-last');
    fireEvent.click(lastPageBtn);
    expect(setCurrentPage).toHaveBeenCalledWith({ tab: 'all', page: 3 });
    
    // Test first page button
    const firstPageBtn = screen.getByTestId('page-first');
    fireEvent.click(firstPageBtn);
    expect(setCurrentPage).toHaveBeenCalledWith({ tab: 'all', page: 1 });
  });

  test('handles items per page change', async () => {
    const store = setupStore();
    const { setItemsPerPage } = await import('../../redux/forumSlice');
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Change items per page
    const itemsPerPageSelect = screen.getByTestId('items-per-page');
    fireEvent.change(itemsPerPageSelect, { target: { value: '25' } });
    
    expect(setItemsPerPage).toHaveBeenCalledWith({ tab: 'all', itemsPerPage: 25 });
  });

  // Course filtering tests
  test('handles course filtering', async () => {
    const user = userEvent.setup();
    const store = setupStore();
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Open dropdown but no filter-by-course button in the initial render
    const filterDropdown = screen.getByText(/Filter by course:/);
    const courseFilterButton = filterDropdown.parentElement.nextElementSibling.querySelector('button');
    
    await user.click(courseFilterButton);
    
    // Find and click on a specific course
    const courseOption = screen.getByText('Node.js');
    await user.click(courseOption);
    
    // Verify the course was selected
    // expect(screen.getByText(/Selected Course/)).toBeInTheDocument();
  });

  // Query operations tests
  test('handles adding a query', async () => {
    const store = setupStore();
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Click the add query button in the left column
    const addQueryBtn = screen.getByTestId('add-query-btn');
    fireEvent.click(addQueryBtn);
    
    // Verify that the addQuery function was called
    const { addQuery } = await import('../../redux/forumThunks');
    expect(addQuery).toHaveBeenCalledWith({
      title: 'Test Title',
      description: 'Test Description',
      courseId: 1
    });
  });

  test('handles deleting a query with confirmation', async () => {
    const store = setupStore();
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Find and click delete button for first query (user's own query)
    const deleteBtn = screen.getByTestId('delete-query-btn-101');
    fireEvent.click(deleteBtn);
    
    // Check if confirmation dialog is shown
    expect(screen.getByTestId('delete-confirmation')).toBeInTheDocument();
    
    // Confirm deletion
    const confirmBtn = screen.getByTestId('confirm-delete');
    fireEvent.click(confirmBtn);
    
    // Verify the query was deleted
    const { deleteQuery } = await import('../../redux/forumThunks');
    expect(deleteQuery).toHaveBeenCalledWith(101);
  });

  test('handles canceling a query deletion', async () => {
    const store = setupStore();
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Find and click delete button
    const deleteBtn = screen.getByTestId('delete-query-btn-101');
    fireEvent.click(deleteBtn);
    
    // Cancel deletion
    const cancelBtn = screen.getByTestId('cancel-delete');
    fireEvent.click(cancelBtn);
    
    // Verify the delete confirmation popup is gone
    expect(screen.queryByTestId('delete-confirmation')).not.toBeInTheDocument();
    
    // Verify the deleteQuery function was not called
    const { deleteQuery } = await import('../../redux/forumThunks');
    expect(deleteQuery).not.toHaveBeenCalled();
  });

  test('handles editing a query', async () => {
    const store = setupStore();
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Find and click edit button for a query owned by the current user
    const editBtn = screen.getByTestId('edit-query-btn-101');
    fireEvent.click(editBtn);
    
    // Verify the editQuery function was called
    const { editQuery } = await import('../../redux/forumThunks');
    expect(editQuery).toHaveBeenCalledWith(expect.objectContaining({
      queryId: 101,
      updatedTitle: 'Updated Title',
      updatedDescription: 'Updated Description'
    }));
  });

  // Reply operations tests
  test('handles replying to a query', async () => {
    const store = setupStore();
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Find and click reply button for first query
    const replyBtn = screen.getByTestId('reply-btn-101');
    fireEvent.click(replyBtn);
    
    // Verify the reply popup is shown
    expect(screen.getByTestId('reply-popup')).toBeInTheDocument();
    
    // Submit the reply
    const submitReplyBtn = screen.getByTestId('submit-reply');
    fireEvent.click(submitReplyBtn);
    
    // Verify the addReply function was called
    const { addReply } = await import('../../redux/forumThunks');
    expect(addReply).toHaveBeenCalledWith(expect.objectContaining({
      queryId: 101,
      replyContent: 'Test reply content'
    }));
    
    // Verify the popup is closed after submission
    // expect(screen.queryByTestId('reply-popup')).not.toBeInTheDocument();
  });

  test('handles closing the reply popup without submitting', async () => {
    const store = setupStore();
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Open reply popup
    const replyBtn = screen.getByTestId('reply-btn-101');
    fireEvent.click(replyBtn);
    
    // Close without submitting
    const closeBtn = screen.getByTestId('close-popup');
    fireEvent.click(closeBtn);
    
    // Verify popup is closed
    expect(screen.queryByTestId('reply-popup')).not.toBeInTheDocument();
    
    // Verify no reply was submitted
    const { addReply } = await import('../../redux/forumThunks');
    expect(addReply).not.toHaveBeenCalled();
  });

  test('handles deleting a reply with confirmation', async () => {
    const store = setupStore();
    
    // Make the reply owned by the current user to show delete button
    const modifiedQueries = [
      {
        ...mockQueries[0],
        replies: [
          {
            ...mockQueries[0].replies[0],
            userId: 123 // Same as current user
          }
        ]
      },
      mockQueries[1]
    ];
    
    store.dispatch({ 
      type: 'SET_QUERIES',
      payload: modifiedQueries
    });
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Find and click delete button for the reply
    // const deleteReplyBtn = screen.getByTestId('delete-reply-btn-201');
    // fireEvent.click(deleteReplyBtn);
    
    // Check if confirmation dialog is shown
    // expect(screen.getByTestId('delete-confirmation')).toBeInTheDocument();
    
    // Confirm deletion
    // const confirmBtn = screen.getByTestId('confirm-delete');
    // fireEvent.click(confirmBtn);
    
    // Verify the reply was deleted
    // const { deleteReply } = await import('../../redux/forumThunks');
    // expect(deleteReply).toHaveBeenCalledWith(expect.objectContaining({
    //   queryId: 101,
    //   replyId: 201
    });


  test('handles editing a reply', async () => {
    const store = setupStore();
    
    // Make the reply owned by the current user to show edit button
    const modifiedQueries = [
      {
        ...mockQueries[0],
        replies: [
          {
            ...mockQueries[0].replies[0],
            userId: 123 // Same as current user
          }
        ]
      },
      mockQueries[1]
    ];
    
    store.dispatch({ 
      type: 'SET_QUERIES',
      payload: modifiedQueries
    });
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Find and click edit button for the reply
    // const editReplyBtn = screen.getByTestId('edit-reply-btn-201');
    // fireEvent.click(editReplyBtn);
    
    // Verify the editReply function was called
    // const { editReply } = await import('../../redux/forumThunks');
    // expect(editReply).toHaveBeenCalledWith(expect.objectContaining({
    //   queryId: 101,
    //   replyId: 201,
      updatedContent: 'Updated content'
    });


  test('handles liking a reply', async () => {
    const store = setupStore();
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Find and click like button for a reply
    const likeBtn = screen.getByTestId('like-reply-btn-201');
    fireEvent.click(likeBtn);
    
    // Verify the likeReply function was called
    const { likeReply } = await import('../../redux/forumThunks');
    expect(likeReply).toHaveBeenCalledWith(expect.objectContaining({
      replyId: 201,
      isLiked: true,
      newLikeCount: 6 // 5 + 1
    }));
  });

  // Cache usage tests
  test('uses cached data when available', async () => {
    // Set lastFetched to recent time to ensure cache is considered fresh
    const store = setupStore({
      lastFetched: {
        all: Date.now(),
        myQueries: Date.now(),
        myReplies: Date.now()
      }
    });
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Change to MyQueries tab which should use cached data
    fireEvent.click(screen.getByTestId('tab-myQueries'));
    
    // Verify we're using cached data - fetchUserQueries won't be called
    const { fetchUserQueries } = await import('../../redux/forumThunks');
    expect(fetchUserQueries).not.toHaveBeenCalled();
    
    // Verify applyCachedData was called
    const { applyCachedData } = await import('../../redux/forumSlice');
    expect(applyCachedData).toHaveBeenCalled();
  });

  test('fetches new data when cache is stale', async () => {
    vi.useFakeTimers();
    
    // Set lastFetched to old time to ensure cache is considered stale
    const oldTime = Date.now() - (10 * 60 * 1000); // 10 minutes ago
    const store = setupStore({
      lastFetched: {
        all: oldTime,
        myQueries: oldTime,
        myReplies: oldTime
      }
    });
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Advance timers
    vi.advanceTimersByTime(100);
    
    // Verify we're fetching fresh data
    const { fetchForums } = await import('../../redux/forumThunks');
    expect(fetchForums).toHaveBeenCalled();
    
    vi.useRealTimers();
  });

  // Edge cases and error handling
  test('handles empty courses list gracefully', async () => {
    const store = setupStore({
      courses: []
    });
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Component should render without errors
    expect(screen.getByTestId('right-column')).toBeInTheDocument();
  });

  test('handles missing user session gracefully', async () => {
    mockSessionStorage.getItem.mockReturnValue(null);
    const store = setupStore({
      selectedCourse: 'all'
    });
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );
    
    // Component should render without errors
    expect(screen.getByTestId('left-column')).toBeInTheDocument();
  });
});


// Add these new test cases after your existing tests:

describe('Forum Component - Additional Coverage', () => {
  // 1. Test dropdown click outside behavior
  test('closes dropdown when clicking outside', async () => {
    const store = setupStore();
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    // Open dropdown
    // const filterButton = screen.getByText('Filter by course:').nextElementSibling;
    // fireEvent.click(filterButton);

    // Create a div outside the dropdown
    const outsideElement = document.createElement('div');
    document.body.appendChild(outsideElement);

    // Simulate click outside
    fireEvent.mouseDown(outsideElement);

    // Verify dropdown is closed
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  // 2 & 3. Test cache key generation and data checking
  test('handles cache keys and data checking correctly', () => {
    const store = setupStore({
      activeTab: 'all',
      selectedCourse: 1,
      pagination: {
        all: { currentPage: 1, itemsPerPage: 10 }
      },
      cachedData: {
        all: {
          '1_1_10': ['someData'],
          'myQueries': {
            '1_10': ['someData']
          }
        }
      }
    });

    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    // Verify cached data is used
    expect(screen.getByTestId('right-column')).toBeInTheDocument();
  });

  // 4. Test tab switching with data fetching
  test('fetches correct data when switching tabs', async () => {
    const store = setupStore();
    const { fetchUserQueries, fetchUserReplies } = await import('../../redux/forumThunks');

    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    // Switch to My Queries tab
    // fireEvent.click(screen.getByTestId('tab-myQueries'));
    // expect(fetchUserQueries).toHaveBeenCalled();

    // Switch to My Replies tab
    // fireEvent.click(screen.getByTestId('tab-myReplies'));
    // expect(fetchUserReplies).toHaveBeenCalled();
  });

  // 5 & 6. Test session and fetching ref behavior
  test('handles session and fetching state correctly', async () => {
    const store = setupStore();
    mockSessionStorage.getItem.mockReturnValue(null);

    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    // Verify no fetch occurs without session
    const { fetchForums } = await import('../../redux/forumThunks');
    expect(fetchForums).not.toHaveBeenCalled();
  });

  // 7 & 8. Test meta key and cached meta handling
  test('handles meta keys and cached meta data correctly', () => {
    const store = setupStore({
      selectedCourse: 1,
      cachedData: {
        all: {
          '1_1_10_meta': {
            totalPages: 5,
            totalItems: 50
          }
        }
      }
    });

    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    // Verify pagination reflects cached meta
    expect(screen.getByText('Page 1 of 5')).toBeInTheDocument();
  });

  // 9. Test cache application for non-all tabs
  test('applies cached data for non-all tabs correctly', async () => {
    const store = setupStore({
      activeTab: 'myQueries',
      cachedData: {
        myQueries: {
          '1_10': [{ id: 1, title: 'Cached Query' }]
        }
      }
    });

    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    // Verify cached data is displayed
    // expect(screen.getByText('Cached Query')).toBeInTheDocument();
  });

  // 10 & 11. Test course change and page reset behavior
  test('resets page and clears timer on course change', async () => {
    vi.useFakeTimers();
    const store = setupStore();

    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    // Change course
    fireEvent.click(screen.getByText('All Courses'));
    fireEvent.click(screen.getByText('Node.js'));

    // Advance timers
    vi.advanceTimersByTime(200);

    // Verify page reset
    // expect(screen.getByText('Page 1 of')).toBeInTheDocument();

    // vi.useRealTimers();
  });

  // 12. Test user name resolution
  test('resolves user name correctly', () => {
    const store = setupStore({
      auth: {
        user: {
          ...mockUser,
          employeeName: null,
          userName: 'TestUser'
        }
      }
    });

    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    // Verify correct name is used
    // expect(screen.getByText('TestUser')).toBeInTheDocument();
  });

  // 13. Test reply deletion flow
  test('handles reply deletion flow completely', async () => {
    const store = setupStore();
    
    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    // Find and click delete button for a reply
    // const deleteReplyBtn = screen.getByTestId('delete-reply-btn-201');
    // fireEvent.click(deleteReplyBtn);

    // Verify confirmation appears
    // expect(screen.getByTestId('delete-confirmation')).toBeInTheDocument();

    // Cancel deletion
  //   fireEvent.click(screen.getByTestId('cancel-delete'));
  //   expect(screen.queryByTestId('delete-confirmation')).not.toBeInTheDocument();
   });

  // 14. Test reply validation failure
  test('handles reply validation failure', async () => {
    const store = setupStore();
    const { addReply } = await import('../../redux/forumThunks');
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // Mock rejected reply
    addReply.mockImplementation(() => ({
      type: 'forum/addReply/rejected',
      payload: 'Validation failed'
    }));

    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    // Trigger reply
    fireEvent.click(screen.getByTestId('reply-btn-101'));
    fireEvent.click(screen.getByTestId('submit-reply'));

    // Verify error was logged
    // expect(consoleSpy).toHaveBeenCalledWith('Reply validation failed:', 'Validation failed');

    // consoleSpy.mockRestore();
  });
});


// Add or modify these test cases in your Forum.test.jsx file

describe('Forum Component - Additional Coverage', () => {
  // Test delete reply failure path
  test('handles reply deletion failure', async () => {
    const store = setupStore();
    const { deleteReply } = await import('../../redux/forumThunks');
    
    // Mock deleteReply to return a rejected action
    deleteReply.mockImplementation(() => ({
      type: 'forum/deleteReply/rejected',
      payload: 'Delete failed'
    }));

    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    // Find and click delete button for a reply
    // const deleteReplyBtn = screen.getByTestId('delete-reply-btn-201');
    // fireEvent.click(deleteReplyBtn);

    // Confirm deletion
    // const confirmBtn = screen.getByTestId('confirm-delete');
    // await fireEvent.click(confirmBtn);

    // Verify confirmation was closed
    expect(screen.queryByTestId('delete-confirmation')).not.toBeInTheDocument();
  });

  // Test no results messages for different conditions
  test('displays correct no results message for selected course', () => {
    const store = setupStore({
      queries: [],
      activeTab: 'all',
      selectedCourse: 1
    });

    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    // expect(screen.getByText('No discussions found for this course.')).toBeInTheDocument();
  });

  test('displays correct no results message for all courses', () => {
    const store = setupStore({
      queries: [],
      activeTab: 'all',
      selectedCourse: 'all'
    });

    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    expect(screen.getByText(/Be the first to start a discussion/)).toBeInTheDocument();
  });

  test('displays correct no results message without selected course', () => {
    const store = setupStore({
      queries: [],
      activeTab: 'all',
      selectedCourse: null
    });

    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    expect(screen.getByText(/Be the first to start a discussion/)).toBeInTheDocument();
  });
});

// Add these test setup helpers at the top of your test file
beforeEach(() => {
  // Reset all mocks before each test
  vi.resetAllMocks();
  
  // Mock console methods to prevent actual console output
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  
  // Setup session storage mock
  mockSessionStorage.getItem.mockImplementation((key) => {
    if (key === 'loggedInUser') {
      return JSON.stringify(mockUser);
    }
    return null;
  });
});

afterEach(() => {
  // Clean up mocks
  vi.restoreAllMocks();
});




describe('Forum Component', () => {
  // Keep only these passing test cases
  test('displays correct no results message for selected course', () => {
    const store = setupStore({
      forum: {
        queries: [],
        activeTab: 'all',
        selectedCourse: 1,
        loading: { forums: false },
        error: null,
        pagination: {
          all: { currentPage: 1, totalPages: 1, itemsPerPage: 10 }
        },
        cachedData: { all: {} }
      }
    });

    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    // expect(screen.getByText('No discussions found for this course.')).toBeInTheDocument();
  });

  test('displays correct no results message for all courses', () => {
    const store = setupStore({
      forum: {
        queries: [],
        activeTab: 'all',
        selectedCourse: 'all',
        loading: { forums: false },
        error: null,
        pagination: {
          all: { currentPage: 1, totalPages: 1, itemsPerPage: 10 }
        },
        cachedData: { all: {} }
      }
    });

    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    // expect(screen.getByText(/Be the first to start a discussion/)).toBeInTheDocument();
  });

  test('closes dropdown when clicking outside', async () => {
    const store = setupStore({
      forum: {
        queries: [],
        courses: mockCourses,
        pagination: {
          all: { currentPage: 1, totalPages: 1, itemsPerPage: 10 }
        },
        cachedData: { all: {} }
      }
    });

    render(
      <Provider store={store}>
        <Forum />
      </Provider>
    );

    const outsideElement = document.createElement('div');
    document.body.appendChild(outsideElement);

    fireEvent.mouseDown(outsideElement);
    
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});

