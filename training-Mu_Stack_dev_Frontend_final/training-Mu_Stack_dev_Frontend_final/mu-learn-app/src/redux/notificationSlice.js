import { createSlice } from '@reduxjs/toolkit';
import axios from 'axios';

const initialState = {
  notifications: [],
  loading: false,
  error: null,
  hasFetched: false,
  lastFetchTime: null,
  connectionStatus: 'disconnected' // 'connected', 'disconnected', 'error'
};

export const notificationSlice = createSlice({
  name: "notification",
  initialState,
  reducers: {
    setNotifications: (state, action) => {
      state.notifications = action.payload;
      state.loading = false;
      state.error = null;
      state.hasFetched = true;
      state.lastFetchTime = Date.now();


      // console.log("redux Notifications: ",state.notifications)
    },
    addNotification: (state, action) => {
      state.notifications = [action.payload, ...state.notifications];
    },
    setLoading: (state) => {
      state.loading = true;
    },
    setError: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    resetNotifications: (state) => {
      state.notifications = [];
      state.loading = false;
      state.error = null;
      state.hasFetched = false;
      state.lastFetchTime = null;
    },
    markNotificationAsSeen: (state, action) => {
      const notificationId = action.payload;
      state.notifications = state.notifications.filter(
        notification => notification.notificationId !== notificationId
      );
    },
    setConnectionStatus: (state, action) => {
      state.connectionStatus = action.payload;
    }
  },
});

export const {
  setNotifications,
  addNotification,
  setLoading,
  setError,
  resetNotifications,
  markNotificationAsSeen,
  setConnectionStatus
} = notificationSlice.actions;

// Modified to accept a forceRefresh parameter and respect time-based caching
export const fetchNotifications = (sessionID, forceRefresh = false) => async (dispatch, getState) => {
  const { hasFetched, lastFetchTime } = getState().notification;
  // Fetch if forced or never fetched or last fetch was more than 5 minutes ago
  const shouldFetch = 
    forceRefresh || 
    !hasFetched || 
    !lastFetchTime || 
    (Date.now() - lastFetchTime > 5 * 60 * 1000);
    
  if (shouldFetch) {
    dispatch(setLoading());
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_USER_NOTIFICATION}`,
        {
          headers: {
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );
      
      if (response.data?.statusMessage === 'Success') {
        const notifications = response.data?.responseBody || [];
        dispatch(setNotifications(notifications));
        return notifications;
      } else {
        dispatch(setError(response.data?.responseBody?.message || 'Failed to fetch notifications'));
        return [];
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
      dispatch(setError(error.message || 'Network error'));
      return [];
    }
  }
    
  return getState().notification.notifications;
};

// Action to mark a notification as seen
export const markNotificationSeen = (notificationId, sessionID) => async (dispatch) => {
  if (!notificationId) {
    console.error("Notification ID missing");
    return;
  }
  if (!sessionID) {
    console.error("Session ID missing. User may not be logged in.");
    return;
  }
  
  try {
    const response = await axios.patch(
      `${import.meta.env.VITE_API_USER_NOTIFICATION}`,
      { notificationId },
      {
        headers: {
          Authorization: `Bearer ${sessionID}`,
        },
      }
    );
    // dispatch(markNotificationAsSeen(notificationId));
    
    if (response.data?.statusMessage === 'Success') {
      dispatch(markNotificationAsSeen(notificationId));
    } else {
      console.error('Failed to mark notification as seen:', response.data);
    }
  } catch (error) {
    console.error("Failed to mark notification as seen:", error);
  }
};

export default notificationSlice.reducer;

