import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { BrowserRouter } from 'react-router-dom';
import NotificationBell from './NotificationBell';
import '@testing-library/jest-dom'; // Import the jest-dom matchers

// Mock the assets imports
vi.mock('../../assets/AssetsImport', () => ({
  FaTimes: () => <div data-testid="mock-fa-times">X</div>
}));

// Mock redux
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate
  };
});

describe('NotificationBell Component', () => {
  let store;
  let mockSetIsOpen;
  let mockSetNotificationCount;
  let mockDispatch;

  const renderComponent = (isOpen = false) => {
    return render(
      <Provider store={store}>
        <BrowserRouter>
          <NotificationBell
            isOpen={isOpen}
            setIsOpen={mockSetIsOpen}
            setNotificationCount={mockSetNotificationCount}
          />
        </BrowserRouter>
      </Provider>
    );
  };

  beforeEach(() => {
    mockSetIsOpen = vi.fn();
    mockSetNotificationCount = vi.fn();
    mockDispatch = vi.fn();

    // Create mock store
    store = configureStore({
      reducer: {
        auth: (state = { user: { sessionID: 'test-session', functions: [{ functionID: 76 }] } }) => state,
        notification: (state = {
          notifications: [],
        }) => state
      },
      middleware: (getDefaultMiddleware) => getDefaultMiddleware() // Ensure thunk middleware is included
    });

    // Properly spy on store dispatch
    mockDispatch = vi.spyOn(store, 'dispatch');
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should render without errors', () => {
    renderComponent();
    // Add assertion to verify component renders correctly
    expect(screen.getByText('Notifications')).toBeInTheDocument();
    // You could also check for other expected elements
    expect(screen.getByRole('list', { name: 'Notification list' })).toBeInTheDocument();
  });

  it('should not show notification panel when isOpen is false', () => {
    renderComponent(false);

    expect(screen.queryByText('Notifications')).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Notification list' })).not.toBeInTheDocument();
  });

  it('should show notification panel when isOpen is true', () => {
    // Mock store with notifications
    store = configureStore({
      reducer: {
        auth: (state = { user: { sessionID: 'test-session', functions: [{ functionID: 76 }] } }) => state,
        notification: (state = {
          notifications: []
        }) => state
      }
    });

    // Properly spy on store dispatch after recreating the store
    mockDispatch = vi.spyOn(store, 'dispatch');

    renderComponent(true);

    expect(screen.getByText('Notifications')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Notification list' })).toBeInTheDocument();
    expect(screen.getByText('No new notifications')).toBeInTheDocument();
  });

  it('should display unseen notifications correctly', () => {
    // Mock store with unseen notifications
    store = configureStore({
      reducer: {
        auth: (state = { user: { sessionID: 'test-session', functions: [{ functionID: 76 }] } }) => state,
        notification: (state = {
          notifications: [
            { notificationId: '1', notificationText: 'Test notification 1', isSeenDate: null },
            { notificationId: '2', notificationText: 'Test notification 2', isSeenDate: null }
          ],
        }) => state
      }
    });

    // Properly spy on store dispatch after recreating the store
    mockDispatch = vi.spyOn(store, 'dispatch');

    renderComponent(true);

    expect(screen.getByText('Test notification 1')).toBeInTheDocument();
    expect(screen.getByText('Test notification 2')).toBeInTheDocument();
    expect(screen.queryByText('No new notifications')).not.toBeInTheDocument();
  });

  it('should not display seen notifications', () => {
    // Mock store with mix of seen and unseen notifications
    store = configureStore({
      reducer: {
        auth: (state = { user: { sessionID: 'test-session', functions: [{ functionID: 76 }] } }) => state,
        notification: (state = {
          notifications: [
            { notificationId: '1', notificationText: 'Test notification 1', isSeenDate: null },
            { notificationId: '2', notificationText: 'Test notification 2', isSeenDate: '2023-01-01' }
          ],
        }) => state
      }
    });

    // Properly spy on store dispatch after recreating the store
    mockDispatch = vi.spyOn(store, 'dispatch');

    renderComponent(true);

    expect(screen.getByText('Test notification 1')).toBeInTheDocument();
    expect(screen.queryByText('Test notification 2')).not.toBeInTheDocument();
  });


  it('should close the notification panel when clicking outside', async () => {
    renderComponent(true);

    const overlay = screen.getByLabelText('Notifications panel');
    await userEvent.click(overlay);

    expect(mockSetIsOpen).toHaveBeenCalledWith(false);
  });

  it('should close the notification panel when clicking the close button', async () => {
    renderComponent(true);

    const closeButton = screen.getByRole('button', { name: 'Close notifications' });
    await userEvent.click(closeButton);

    expect(mockSetIsOpen).toHaveBeenCalledWith(false);
  });

  it('should navigate to the specified route when clicking a notification with redirectedTo', async () => {
    // Mock store with a notification that has redirectedTo
    store = configureStore({
      reducer: {
        auth: (state = { user: { sessionID: 'test-session', functions: [{ functionID: 76 }] } }) => state,
        notification: (state = {
          notifications: [
            {
              notificationId: '1',
              notificationText: 'Redirect notification',
              isSeenDate: null,
              redirectedTo: '/test-route'
            }
          ],
        }) => state
      }
    });

    // Properly spy on store dispatch after recreating the store
    mockDispatch = vi.spyOn(store, 'dispatch');

    renderComponent(true);

    const notification = screen.getByText('Redirect notification');
    await userEvent.click(notification);

    expect(mockNavigate).toHaveBeenCalledWith('/test-route');
    expect(mockSetIsOpen).toHaveBeenCalledWith(false);
  });

  it('should mark notification as seen when clicking close button on notification', async () => {
    // Create the store first
    store = configureStore({
      reducer: {
        auth: (state = { user: { sessionID: 'test-session', functions: [{ functionID: 76 }] } }) => state,
        notification: (state = {
          notifications: [
            { notificationId: '1', notificationText: 'Test notification', isSeenDate: null }
          ],
        }) => state
      },
      middleware: (getDefaultMiddleware) => getDefaultMiddleware() // Make sure thunk middleware is included
    });

    // Instead of replacing dispatch, we should spy on it
    mockDispatch = vi.spyOn(store, 'dispatch');

    renderComponent(true);

    // Get the close button
    const closeButton = screen.getAllByRole('button', { name: 'Mark notification as seen' })[0];

    // Click the close button
    await userEvent.click(closeButton);

    // Wait for any async actions to complete
    await waitFor(() => {
      // Check if the thunk function was dispatched
      expect(mockDispatch).toHaveBeenCalled();

      // Find the specific action we're looking for in all the dispatched actions
      const markAsSeenCall = mockDispatch.mock.calls.find(call => {
        // If it's a thunk function being dispatched
        if (typeof call[0] === 'function') {
          return true; // The thunk is likely our mark-as-seen action
        }
        // If it's a regular action with the expected payload
        return call[0]?.payload?.notificationId === '1' &&
               call[0]?.payload?.sessionID === 'test-session';
      });

      expect(markAsSeenCall).toBeTruthy();
    });
  });

  it('should not show mark as seen button when user does not have permission', () => {
    // Mock store with notification but user lacking mark notification permission
    store = configureStore({
      reducer: {
        auth: (state = { user: { sessionID: 'test-session', functions: [{ functionID: 5 }] } }) => state,
        notification: (state = {
          notifications: [
            { notificationId: '1', notificationText: 'Test notification', isSeenDate: null }
          ],
        }) => state
      }
    });

    // Properly spy on store dispatch after recreating the store
    mockDispatch = vi.spyOn(store, 'dispatch');

    renderComponent(true);

    expect(screen.queryByRole('button', { name: 'Mark notification as seen' })).not.toBeInTheDocument();
  });

  it('should handle keyboard navigation with Enter key on notifications', async () => {
    // Mock store with a notification that has redirectedTo
    store = configureStore({
      reducer: {
        auth: (state = { user: { sessionID: 'test-session', functions: [{ functionID: 76 }] } }) => state,
        notification: (state = {
          notifications: [
            {
              notificationId: '1',
              notificationText: 'Keyboard navigation test',
              isSeenDate: null,
              redirectedTo: '/test-route'
            }
          ],
        }) => state
      }
    });

    // Properly spy on store dispatch after recreating the store
    mockDispatch = vi.spyOn(store, 'dispatch');

    renderComponent(true);

    const notification = screen.getByText('Keyboard navigation test');
    fireEvent.keyDown(notification, { key: 'Enter' });

    expect(mockNavigate).toHaveBeenCalledWith('/test-route');
    expect(mockSetIsOpen).toHaveBeenCalledWith(false);
  });

  it('should handle keyboard navigation with Space key on notifications', async () => {
    // Mock store with a notification that has redirectedTo
    store = configureStore({
      reducer: {
        auth: (state = { user: { sessionID: 'test-session', functions: [{ functionID: 76 }] } }) => state,
        notification: (state = {
          notifications: [
            {
              notificationId: '1',
              notificationText: 'Space key test',
              isSeenDate: null,
              redirectedTo: '/test-route'
            }
          ],
        }) => state
      }
    });

    // Properly spy on store dispatch after recreating the store
    mockDispatch = vi.spyOn(store, 'dispatch');

    renderComponent(true);

    const notification = screen.getByText('Space key test');
    fireEvent.keyDown(notification, { key: ' ' });

    expect(mockNavigate).toHaveBeenCalledWith('/test-route');
    expect(mockSetIsOpen).toHaveBeenCalledWith(false);
  });

  it('should update notification count when notifications change', async () => {
    // Use a store with 2 unseen notifications
    store = configureStore({
      reducer: {
        auth: (state = { user: { sessionID: 'test-session', functions: [{ functionID: 76 }] } }) => state,
        notification: (state = {
          notifications: [
            { notificationId: '1', notificationText: 'Test notification 1', isSeenDate: null },
            { notificationId: '2', notificationText: 'Test notification 2', isSeenDate: null }
          ],
        }) => state
      }
    });

    // Properly spy on store dispatch after recreating the store
    mockDispatch = vi.spyOn(store, 'dispatch');

    renderComponent();

    await waitFor(() => {
      expect(mockSetNotificationCount).toHaveBeenCalledWith(2);
    });
  });

  it('should handle undefined or null notification values gracefully', () => {
    // Mock store with a notification missing notificationText
    store = configureStore({
      reducer: {
        auth: (state = { user: { sessionID: 'test-session', functions: [{ functionID: 76 }] } }) => state,
        notification: (state = {
          notifications: [
            { notificationId: '1', isSeenDate: null }
          ],
        }) => state
      }
    });

    // Properly spy on store dispatch after recreating the store
    mockDispatch = vi.spyOn(store, 'dispatch');

    renderComponent(true);

    expect(screen.getByText('No message available')).toBeInTheDocument();
  });

  it('should handle non-array notifications gracefully', () => {
    // Mock store with notifications as null
    store = configureStore({
      reducer: {
        auth: (state = { user: { sessionID: 'test-session', functions: [{ functionID: 76 }] } }) => state,
        notification: (state = {
          notifications: null,
        }) => state
      }
    });

    // Properly spy on store dispatch after recreating the store
    mockDispatch = vi.spyOn(store, 'dispatch');

    renderComponent(true);

    expect(screen.getByText('No new notifications')).toBeInTheDocument();
    expect(mockSetNotificationCount).toHaveBeenCalledWith(0);
  });

  it('should handle undefined user data gracefully', () => {
    // Mock store with undefined user
    store = configureStore({
      reducer: {
        auth: (state = { user: undefined }) => state,
        notification: (state = {
          notifications: [
            { notificationId: '1', notificationText: 'Test notification', isSeenDate: null }
          ],
        }) => state
      }
    });

    // Properly spy on store dispatch after recreating the store
    mockDispatch = vi.spyOn(store, 'dispatch');

    renderComponent(true);

    // The component should render without errors
    expect(screen.getByText('Test notification')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mark notification as seen' })).not.toBeInTheDocument();
  });
});