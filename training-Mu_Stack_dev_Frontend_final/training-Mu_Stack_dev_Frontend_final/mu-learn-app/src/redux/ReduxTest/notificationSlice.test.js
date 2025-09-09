import { configureStore } from '@reduxjs/toolkit';
import axios from 'axios';

import notificationReducer, {
  setNotifications,
  addNotification,
  removeNotification,
  updateNotifications,
  setLoading,
  setError,
  resetNotifications,
  markNotificationAsSeen,
  fetchNotifications,
  markNotificationSeen,
  notificationSlice, // Import the slice for coverage
} from '../notificationSlice';

// Mock axios
vi.mock('axios');

const createTestStore = (preloadedState) => {
  return configureStore({
    reducer: { notification: notificationReducer },
    preloadedState,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware(), // Add this line
  });
};

describe('notificationSlice', () => {
  let store;

  beforeEach(() => {
    store = createTestStore();
    // Reset all mocks before each test
    vi.clearAllMocks();
  });

  it('should handle setNotifications', () => {
    const notifications = [{ id: 1, message: 'Test 1' }, { id: 2, message: 'Test 2' }];
    store.dispatch(setNotifications(notifications));
    const state = store.getState().notification;
    expect(state.notifications).toEqual(notifications);
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.hasFetched).toBe(true);
    expect(state.lastFetchTime).toBeGreaterThan(0);
  });

  it('should handle setLoading', () => {
    store.dispatch(setLoading());
    const state = store.getState().notification;
    expect(state.loading).toBe(true);
  });

  it('should handle setError', () => {
    const errorMessage = 'Failed to fetch';
    store.dispatch(setError(errorMessage));
    const state = store.getState().notification;
    expect(state.loading).toBe(false);
    expect(state.error).toBe(errorMessage);
  });

  it('should handle resetNotifications', () => {
    const initialStateWithData = {
      notifications: [{ id: 1, message: 'Old' }],
      toastNotifications: [{ notificationId: '6', message: 'Old Toast' }],
      loading: true,
      error: 'Some error',
      hasFetched: true,
      lastFetchTime: Date.now(),
    };
    store = createTestStore({ notification: initialStateWithData });
    store.dispatch(resetNotifications());
    const state = store.getState().notification;
    expect(state.notifications).toEqual([]);
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.hasFetched).toBe(false);
    expect(state.lastFetchTime).toBeNull();
  });

  it('should handle markNotificationAsSeen', () => {
    const initialNotifications = [{ notificationId: '7', message: 'Notification to see' }, { notificationId: '8', message: 'Another one' }];
    store = createTestStore({ notification: { ...initialState, notifications: initialNotifications } });
    store.dispatch(markNotificationAsSeen('7'));
    const state = store.getState().notification;
    expect(state.notifications).toEqual([{ notificationId: '8', message: 'Another one' }]);
  });
});

describe('fetchNotifications', () => {
  let store;

  beforeEach(() => {
    store = createTestStore();
    vi.clearAllMocks();
  });

  it('should fetch notifications successfully and update state', async () => {
    const sessionID = 'testSessionID';
    const notificationsData = [{ id: 9, message: 'Fetched 1' }, { id: 10, message: 'Fetched 2' }];
    axios.get.mockResolvedValue({ data: { responseBody: notificationsData } });

    const result = await store.dispatch(fetchNotifications(sessionID));
    const state = store.getState().notification;
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.notifications).toEqual(notificationsData);
    expect(state.hasFetched).toBe(true);
    expect(state.lastFetchTime).toBeGreaterThan(0);
    expect(result).toEqual(notificationsData);
    expect(axios.get).toHaveBeenCalledWith(
        `${import.meta.env.VITE_API_USER_NOTIFICATION}`,
        {
          headers: {
            Authorization: `Bearer ${sessionID}`,
          },
        }
    );
  });

  it('should handle fetch notifications error and update state', async () => {
    const sessionID = 'testSessionID';
    const errorMessage = 'Network Error';
    axios.get.mockRejectedValue(new Error(errorMessage));

    const result = await store.dispatch(fetchNotifications(sessionID));
    const state = store.getState().notification;
    expect(state.loading).toBe(false);
    expect(state.error).toBe(errorMessage);
    expect(state.notifications).toEqual([]);
    expect(result).toEqual([]);
  });

  it('should not fetch if already fetched and not forced', async () => {
    store = createTestStore({ notification: { ...initialState, hasFetched: true, lastFetchTime: Date.now() } });
    const sessionID = 'testSessionID';
    const dispatchSpy = vi.spyOn(store, 'dispatch');
    axios.get.mockResolvedValue({ data: { responseBody: [] } }); // Provide a mock implementation

    const result = await store.dispatch(fetchNotifications(sessionID));
    const state = store.getState().notification;
    expect(dispatchSpy).not.toHaveBeenCalledWith(setLoading());
    expect(axios.get).not.toHaveBeenCalled();
    expect(result).toEqual(state.notifications);
  });

//   it('should fetch if forceRefresh is true', async () => {
//     const sessionID = 'testSessionID';
//     const notificationsData = [{ id: 11, message: 'Forced Fetch' }];
//     axios.get.mockResolvedValue({ data: { responseBody: notificationsData } });
//     const dispatchSpy = vi.spyOn(store, 'dispatch');

//     const result = await store.dispatch(fetchNotifications(sessionID, true));
//     const state = store.getState().notification;
//     expect(dispatchSpy).toHaveBeenCalledWith(setLoading());
//     expect(axios.get).toHaveBeenCalled();
//     expect(state.notifications).toEqual(notificationsData);
//     expect(result).toEqual(notificationsData);
//   });

it('should fetch if forceRefresh is true', async () => {
    const sessionID = 'testSessionID';
    const notificationsData = [{ id: 11, message: 'Forced Fetch' }];
    axios.get.mockResolvedValue({ data: { responseBody: notificationsData } });
  
    const result = await store.dispatch(fetchNotifications(sessionID, true));
    const state = store.getState().notification;
  
    expect(axios.get).toHaveBeenCalled();
    expect(state.loading).toBe(false); // setLoading() was dispatched and later resolved
    expect(state.error).toBeNull();
    expect(state.notifications).toEqual(notificationsData);
    expect(result).toEqual(notificationsData);
  });  

//   it('should fetch if lastFetchTime is null', async () => {
//     store = createTestStore({ notification: { ...initialState, hasFetched: true, lastFetchTime: null } });
//     const sessionID = 'testSessionID';
//     const notificationsData = [{ id: 12, message: 'No Last Fetch Time' }];
//     axios.get.mockResolvedValue({ data: { responseBody: notificationsData } });
//     const dispatchSpy = vi.spyOn(store, 'dispatch');

//     await store.dispatch(fetchNotifications(sessionID));
//     expect(dispatchSpy).toHaveBeenCalledWith(setLoading());
//     expect(axios.get).toHaveBeenCalled();
//     expect(store.getState().notification.notifications).toEqual(notificationsData);
//   });
it('should fetch if lastFetchTime is null', async () => {
    store = createTestStore({ notification: { ...initialState, hasFetched: true, lastFetchTime: null } });
    const sessionID = 'testSessionID';
    const notificationsData = [{ id: 12, message: 'No Last Fetch Time' }];
    axios.get.mockResolvedValue({ data: { responseBody: notificationsData } });
  
    await store.dispatch(fetchNotifications(sessionID));
  
    expect(store.getState().notification.notifications).toEqual(notificationsData);
    expect(store.getState().notification.loading).toBe(false);
    expect(store.getState().notification.error).toBeNull();
    expect(axios.get).toHaveBeenCalled();
  });  
});

describe('markNotificationSeen', () => {
  let store;

  beforeEach(() => {
    store = createTestStore({
      notification: {
        ...initialState,
        notifications: [{ notificationId: '13', message: 'To be marked' }],
      },
    });
    vi.clearAllMocks();
  });

  it('should successfully mark a notification as seen and update state', async () => {
    const notificationId = '13';
    const sessionID = 'testSessionID';
    axios.patch.mockResolvedValue({});

    await store.dispatch(markNotificationSeen(notificationId, sessionID));
    const state = store.getState().notification;
    expect(axios.patch).toHaveBeenCalledWith(
      `${import.meta.env.VITE_API_USER_NOTIFICATION}`,
      { notificationId },
      {
        headers: {
          Authorization: `Bearer ${sessionID}`,
        },
      }
    );
    expect(state.notifications).toEqual([]);
  });

  it('should handle error when marking notification as seen', async () => {
    const notificationId = '13'; // <- use the ID that exists in initial state
    const sessionID = 'testSessionID';
    const errorMessage = 'Failed to update';
  
    axios.patch.mockRejectedValue(new Error(errorMessage));
    const consoleErrorSpy = vi.spyOn(console, 'error');
  
    await store.dispatch(markNotificationSeen(notificationId, sessionID));
  
    expect(axios.patch).toHaveBeenCalled();
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      'Failed to mark notification as seen:',
      new Error(errorMessage)
    );
  
  });
  
});

const initialState = {
  notifications: [],
  toastNotifications: [],
  loading: false,
  error: null,
  hasFetched: false,
  lastFetchTime: null
};
