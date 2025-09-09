import { describe, it, expect, beforeEach, afterEach, vi, afterAll } from 'vitest';
import authReducer, {
  loginUser,
  logoutUser,
  requestAccess,
  changePassword,
  clearAuthError,
  clearPasswordChangeStatus,
  checkAuthStatus,
  completeInitialLogin,
  showToast
} from '../authSlice';
import axios from 'axios';
import { toast } from 'react-toastify';
import { configureStore } from '@reduxjs/toolkit';
import CryptoJS from 'crypto-js';

// Mock dependencies
vi.mock('axios');
vi.mock('react-toastify', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    // Add a default mock for the base toast function
    default: vi.fn()
  }
}));
vi.mock('crypto-js', () => ({
  AES: {
    encrypt: vi.fn().mockReturnValue({
      toString: vi.fn().mockReturnValue('encrypted-password')
    })
  }
}));

// Mock the env variables
vi.mock('../../../vite.config.js', () => {}, { virtual: true });
import.meta.env = {
  VITE_API_LOGIN_API: 'http://localhost:3000/auth/login',
  VITE_API_CHANGE_PASSWORD_API: 'http://localhost:3000/employee/change-password',
  VITE_API_REQUEST_API: 'http://localhost:3000/request-access',
  VITE_AES_SECRET_KEY: '4fR3n0m56tdNFe5pD8U4VjBQ+19tw9VntF0XgL1rInI='
};

// Mock the clearNotes, clearTopics, etc. action creators
vi.mock('../NotesSlice', () => ({
  clearNotes: vi.fn().mockReturnValue({ type: 'notes/clearNotes' })
}));
vi.mock('../TopicsSlice', () => ({
  clearTopics: vi.fn().mockReturnValue({ type: 'topics/clearTopics' })
}));
vi.mock('../redux/optedSlice', () => ({
  clearOptedCourses: vi.fn().mockReturnValue({ type: 'opted/clearOptedCourses' })
}));
vi.mock('../topRatedSlice', () => ({
  clearTopRatedCourses: vi.fn().mockReturnValue({ type: 'topRated/clearTopRatedCourses' })
}));
vi.mock('../forumSlice', () => ({
  clearForumData: vi.fn().mockReturnValue({ type: 'forum/clearForumData' })
}));
vi.mock('../courseSlice', () => ({
  resetAllTopics: vi.fn().mockReturnValue({ type: 'course/resetAllTopics' }),
  resetCourses: vi.fn().mockReturnValue({ type: 'course/resetCourses' }),
  resetCourseDetails: vi.fn().mockReturnValue({ type: 'course/resetCourseDetails' })
}));
vi.mock('../knowledgeTestSlice', () => ({
  clearKnowledgeTestQuestions: vi.fn().mockReturnValue({ type: 'knowledgeTest/clearKnowledgeTestQuestions' })
}));
vi.mock('../flashcardsSlice', () => ({
  clearFlashcards: vi.fn().mockReturnValue({ type: 'flashcards/clearFlashcards' })
}));
vi.mock('../notificationSlice', () => ({
  resetNotifications: vi.fn().mockReturnValue({ type: 'notifications/resetNotifications' })
}));

// Mock sessionStorage and localStorage
const mockSessionStorage = (() => {
  let store = {};
  return {
    getItem: vi.fn(key => store[key] !== undefined ? store[key] : null),
    setItem: vi.fn((key, value) => { store[key] = value.toString(); }),
    removeItem: vi.fn(key => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; })
  };
})();

const mockLocalStorage = (() => {
  let store = {};
  return {
    getItem: vi.fn(key => store[key] !== undefined ? store[key] : null),
    setItem: vi.fn((key, value) => { store[key] = value.toString(); }),
    removeItem: vi.fn(key => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; })
  };
})();

Object.defineProperty(window, 'sessionStorage', { value: mockSessionStorage });
Object.defineProperty(window, 'localStorage', { value: mockLocalStorage });

// Mock window.location
const mockLocation = {
  href: ''
};
Object.defineProperty(window, 'location', {
  value: mockLocation,
  writable: true
});

// Mock console.error to reduce noise in test output
const originalConsoleError = console.error;
console.error = vi.fn();

describe('authSlice', () => {
  // Setup store for async thunk tests
  let store;

  beforeEach(() => {
    // Clear mocks before each test
    vi.clearAllMocks();
    mockSessionStorage.clear();
    mockLocalStorage.clear();
    window.location.href = '';

    // Create test store
    store = configureStore({
      reducer: {
        auth: authReducer
      }
    });
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('Initial state', () => {
    it('should return the initial state when empty action is dispatched', () => {
      const initialState = authReducer(undefined, { type: '' });
      expect(initialState).toEqual({
        user: { notificationCount: 0 },
        loading: false,
        error: null,
        accessRequestSuccess: false,
        passwordChangeSuccess: false,
        isAuthenticated: false,
        isInitialLogin: false
      });
    });

    it('should use authenticated state from sessionStorage', () => {
      const userData = {
        userID: '123',
        employeeName: 'Test User',
        email: 'test@example.com',
        employeeID: 'EMP123',
        activeStatus: true,
        role: 'User',
        sessionID: 'token123',
        roleID: '2',
        functions: []
      };
      mockSessionStorage.setItem('loggedInUser', JSON.stringify(userData));
      mockSessionStorage.setItem('isInitialLogin', 'true');
      
      const initialState = authReducer(undefined, { type: '' });
      expect(initialState).toEqual({
        user: userData,
        loading: false,
        error: null,
        accessRequestSuccess: false,
        passwordChangeSuccess: false,
        isAuthenticated: true,
        isInitialLogin: true
      });
    });
  });

  describe('Reducers', () => {
    it('should handle clearAuthError', () => {
      const initialState = {
        error: 'Some error'
      };
      const action = clearAuthError();
      const state = authReducer(initialState, action);
      
      expect(state.error).toBeNull();
    });

    it('should handle clearPasswordChangeStatus', () => {
      const initialState = {
        passwordChangeSuccess: true
      };
      const action = clearPasswordChangeStatus();
      const state = authReducer(initialState, action);
      
      expect(state.passwordChangeSuccess).toBe(false);
    });

    it('should handle checkAuthStatus when user is logged in', () => {
      const userData = { userID: '123', employeeName: 'Test User' };
      mockSessionStorage.setItem('loggedInUser', JSON.stringify(userData));
      mockSessionStorage.setItem('isInitialLogin', 'true');
      
      const initialState = {
        isAuthenticated: false,
        user: null,
        isInitialLogin: false
      };
      
      const action = checkAuthStatus();
      const state = authReducer(initialState, action);
      
      expect(state.isAuthenticated).toBe(true);
      expect(state.user).toEqual(userData);
      expect(state.isInitialLogin).toBe(true);
    });

    it('should handle checkAuthStatus when user is not logged in', () => {
      mockSessionStorage.removeItem('loggedInUser');
      mockSessionStorage.removeItem('isInitialLogin');
      
      const initialState = {
        isAuthenticated: true,
        user: { userID: '123' },
        isInitialLogin: true
      };
      
      const action = checkAuthStatus();
      const state = authReducer(initialState, action);
      
      expect(state.isAuthenticated).toBe(false);
      expect(state.user).toEqual({ notificationCount: 0 });
      expect(state.isInitialLogin).toBe(false);
    });

    it('should handle completeInitialLogin', () => {
      mockSessionStorage.setItem('isInitialLogin', 'true');
      
      const initialState = {
        isInitialLogin: true
      };
      
      const action = completeInitialLogin();
      const state = authReducer(initialState, action);
      
      expect(state.isInitialLogin).toBe(false);
      expect(mockSessionStorage.removeItem).toHaveBeenCalledWith('isInitialLogin');
    });

    it('should handle showToast with success type', () => {
      store.dispatch(showToast({ type: 'success', message: 'Success message' }));
      expect(toast.success).toHaveBeenCalledWith('Success message');
    });

    it('should handle showToast with error type', () => {
      store.dispatch(showToast({ type: 'error', message: 'Error message' }));
      expect(toast.error).toHaveBeenCalledWith('Error message');
    });

    it('should handle showToast with info type', () => {
      store.dispatch(showToast({ type: 'info', message: 'Info message' }));
      expect(toast.info).toHaveBeenCalledWith('Info message');
    });

    it('should handle showToast with warning type', () => {
      store.dispatch(showToast({ type: 'warning', message: 'Warning message' }));
      expect(toast.warning).toHaveBeenCalledWith('Warning message');
    });
  });

  describe('loginUser async thunk', () => {
    it('should handle successful login', async () => {
      const userData = {
        responseBody: {
          userID: '123',
          employeeName: 'Test User',
          email: 'test@example.com',
          employeeID: 'EMP123',
          isActive: true,
          role: 'User',
          accessToken: 'token123',
          roleID: '2',
          functions: []
        }
      };
      
      axios.post.mockResolvedValueOnce({ data: userData });
      
      await store.dispatch(loginUser({ username: 'test@example.com', password: 'password123' }));
      
      const state = store.getState().auth;
      
      expect(state.isAuthenticated).toBe(false);
      expect(state.loading).toBe(false);
      expect(state.error).toBeNull();
      expect(state.isInitialLogin).toBe(true);
      expect(mockSessionStorage.setItem).toHaveBeenCalledWith('isInitialLogin', 'true');
      expect(toast.success).toHaveBeenCalledWith(`Welcome back, Test User!`);
      expect(CryptoJS.AES.encrypt).toHaveBeenCalled();
    });

    it('should handle login with disabled account', async () => {
      const userData = {
        responseBody: {
          userID: '123',
          employeeName: 'Test User',
          email: 'test@example.com',
          employeeID: 'EMP123',
          isActive: true,
          role: 'User',
          accessToken: null, // Missing token indicates disabled account
          roleID: '2',
          functions: []
        }
      };
      
      axios.post.mockResolvedValueOnce({ data: userData });
      
      await store.dispatch(loginUser({ username: 'test@example.com', password: 'password123' }));
      
      const state = store.getState().auth;
      
      expect(state.isAuthenticated).toBe(false);
      expect(state.loading).toBe(false);
      expect(state.error).toBe('Login failed');
      expect(toast.error).toHaveBeenCalledWith('Your account has been disabled. Please contact admin.');
    });

    it('should handle login with 401 unauthorized error', async () => {
      axios.post.mockRejectedValueOnce({
        response: { status: 401 }
      });
      
      await store.dispatch(loginUser({ username: 'test@example.com', password: 'wrongpassword' }));
      
      const state = store.getState().auth;
      
      expect(state.isAuthenticated).toBe(false);
      expect(state.loading).toBe(false);
      expect(state.error).toBe('Login failed');
      expect(toast.error).toHaveBeenCalledWith('Invalid email ID or password');
    });

    it('should handle login with server error message', async () => {
      axios.post.mockRejectedValueOnce({
        response: { 
          data: { message: 'Server error occurred' }
        }
      });
      
      await store.dispatch(loginUser({ username: 'test@example.com', password: 'password123' }));
      
      const state = store.getState().auth;
      
      expect(state.isAuthenticated).toBe(false);
      expect(state.loading).toBe(false);
      expect(state.error).toBe('Login failed');
      expect(toast.error).toHaveBeenCalledWith('Server error occurred');
    });

    it('should handle login with generic error', async () => {
      axios.post.mockRejectedValueOnce(new Error('Network error'));
      
      await store.dispatch(loginUser({ username: 'test@example.com', password: 'password123' }));
      
      const state = store.getState().auth;
      
      expect(state.isAuthenticated).toBe(false);
      expect(state.loading).toBe(false);
      expect(state.error).toBe('Login failed');
      expect(toast.error).toHaveBeenCalledWith('Network error');
    });
  });

  describe('logoutUser async thunk', () => {
    it('should handle successful logout', async () => {
      const userData = {
        employeeName: 'Test User',
        email: 'test@example.com'
      };
      mockSessionStorage.setItem('loggedInUser', JSON.stringify(userData));
      mockSessionStorage.setItem('isInitialLogin', 'true');
      mockLocalStorage.setItem('forumPagination', '{"page": 1}');
      
      await store.dispatch(logoutUser());
      
      const state = store.getState().auth;
      
      expect(state.isAuthenticated).toBe(false);
      expect(state.user).toBeNull();
      expect(state.loading).toBe(false);
      expect(state.isInitialLogin).toBe(false);
      
      expect(mockSessionStorage.removeItem).toHaveBeenCalledWith('loggedInUser');
      expect(mockSessionStorage.removeItem).toHaveBeenCalledWith('isInitialLogin');
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('forumPagination');
      expect(toast.success).toHaveBeenCalledWith('Test User. You\'ve been logged out successfully.');
      expect(window.location.href).toBe('/login');
    });

    it('should handle logout with error', async () => {
      // Setup mock error handling
      const error = new Error('Logout error');
      
      // Mock console.error to prevent test output noise
      vi.spyOn(console, 'error').mockImplementationOnce(() => {});
      
      // Simulate error during logout by mocking axios
      const originalDispatch = store.dispatch;
      store.dispatch = vi.fn().mockImplementationOnce(() => {
        throw error;
      });
      
      try {
        await logoutUser()(store.dispatch, store.getState);
        // Should not reach here because logout should throw
        expect(false).toBe(true);
      } catch (e) {
        expect(e.message).toBe('Login failed');
      }
      
      // Restore original dispatch
      store.dispatch = originalDispatch;
    });
  });

  describe('changePassword async thunk', () => {
    it('should handle successful password change', async () => {
      axios.post.mockResolvedValueOnce({
        data: { message: 'Password changed successfully' }
      });
      
      await store.dispatch(changePassword({
        email: 'test@example.com',
        oldPassword: 'oldPassword',
        newPassword: 'newPassword'
      }));
      
      const state = store.getState().auth;
      
      expect(state.loading).toBe(false);
      expect(state.passwordChangeSuccess).toBe(false);
      expect(state.error).toBeNull();
      expect(toast.success).toHaveBeenCalledWith('Password changed successfully!');
      expect(CryptoJS.AES.encrypt).toHaveBeenCalledTimes(2);
    });

    it('should handle invalid current password (401 error)', async () => {
      axios.post.mockRejectedValueOnce({
        response: { status: 401 }
      });
      
      await store.dispatch(changePassword({
        email: 'test@example.com',
        oldPassword: 'wrongPassword',
        newPassword: 'newPassword'
      }));
      
      const state = store.getState().auth;
      
      expect(state.loading).toBe(false);
      expect(state.passwordChangeSuccess).toBe(false);
      expect(state.error).toBe('Current password is incorrect');
      expect(toast.error).toHaveBeenCalledWith('Current password is incorrect');
    });

    it('should handle server error with status message', async () => {
      axios.post.mockRejectedValueOnce({
        response: { 
          data: { statusMessage: 'Server validation failed' }
        }
      });
      
      await store.dispatch(changePassword({
        email: 'test@example.com',
        oldPassword: 'oldPassword',
        newPassword: 'newPassword'
      }));
      
      const state = store.getState().auth;
      
      expect(state.loading).toBe(false);
      expect(state.passwordChangeSuccess).toBe(false);
      expect(state.error).toBe('Server validation failed');
      expect(toast.error).toHaveBeenCalledWith('Server validation failed');
    });

    it('should handle generic error', async () => {
      axios.post.mockRejectedValueOnce(new Error('Network error'));
      
      await store.dispatch(changePassword({
        email: 'test@example.com',
        oldPassword: 'oldPassword',
        newPassword: 'newPassword'
      }));
      
      const state = store.getState().auth;
      
      expect(state.loading).toBe(false);
      expect(state.passwordChangeSuccess).toBe(false);
      expect(state.error).toBe('Network error');
      expect(toast.error).toHaveBeenCalledWith('Network error');
    });
  });

  describe('requestAccess async thunk', () => {
    it('should handle successful access request', async () => {
      axios.post.mockResolvedValueOnce({
        data: { 
          responseBody: { requestId: '123' }
        }
      });
      
      await store.dispatch(requestAccess({
        fullName: 'New User',
        requestEmail: 'new@example.com',
        employeeId: 'EMP456'
      }));
      
      const state = store.getState().auth;
      
      expect(state.loading).toBe(false);
      expect(state.accessRequestSuccess).toBe(true);
      expect(state.error).toBeNull();
      expect(toast.success).toHaveBeenCalledWith('Access request submitted successfully!');
      expect(axios.post).toHaveBeenCalledWith(
        'http://localhost:3000/request-access',
        {
          employeeID: 'EMP456',
          employeeName: 'New User',
          email: 'new@example.com'
        }
      );
    });

    it('should handle request with status message error', async () => {
      axios.post.mockRejectedValueOnce({
        response: { 
          data: { statusMessage: 'Employee already exists' }
        }
      });
      
      await store.dispatch(requestAccess({
        fullName: 'Existing User',
        requestEmail: 'existing@example.com',
        employeeId: 'EMP789'
      }));
      
      const state = store.getState().auth;
      
      expect(state.loading).toBe(false);
      expect(state.accessRequestSuccess).toBe(false);
      expect(state.error).toBe('Employee already exists');
      expect(toast.error).toHaveBeenCalledWith('Employee already exists');
    });

    it('should handle generic error', async () => {
      axios.post.mockRejectedValueOnce(new Error('Network error'));
      
      await store.dispatch(requestAccess({
        fullName: 'New User',
        requestEmail: 'new@example.com',
        employeeId: 'EMP456'
      }));
      
      const state = store.getState().auth;
      
      expect(state.loading).toBe(false);
      expect(state.accessRequestSuccess).toBe(false);
      expect(state.error).toBe('Network error');
      expect(toast.error).toHaveBeenCalledWith('Network error');
    });
  });
  
  // Restore console.error after all tests
  afterAll(() => {
    console.error = originalConsoleError;
  });
});