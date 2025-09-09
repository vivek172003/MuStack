import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { toast } from "react-toastify"; // Added toast import
import { clearNotes } from "./NotesSlice";
import { clearTopics } from "./TopicsSlice";
import { clearOptedCourses } from "../redux/optedSlice";
import { clearTopRatedCourses } from "./topRatedSlice";
import { clearForumData } from "./forumSlice";
import { PURGE } from "redux-persist";
import {
  resetAllTopics,
  resetCourses,
  resetCourseDetails,
} from "./courseSlice";
import { clearKnowledgeTestQuestions } from "./knowledgeTestSlice";
import { clearFlashcards } from "./flashcardsSlice";
import { resetNotifications } from "./notificationSlice";

import CryptoJS from "crypto-js";

const secretKey = import.meta.env.VITE_AES_SECRET_KEY;
console.log(secretKey);

// Async thunk for changing password
export const changePassword = createAsyncThunk(
  "auth/changePassword",
  async ({ email, oldPassword, newPassword }, { rejectWithValue }) => {
    try {
      // Encrypt passwords
      const encryptedOldPassword = CryptoJS.AES.encrypt(
        oldPassword,
        secretKey
      ).toString();

      const encryptedNewPassword = CryptoJS.AES.encrypt(
        newPassword,
        secretKey
      ).toString();

      // Get access token from session storag
      const response = await axios.post(
        `${import.meta.env.VITE_API_CHANGE_PASSWORD_API}`,
        {
          email: email,
          password: encryptedOldPassword,
          newPassword: encryptedNewPassword,
        }
      );

      toast.success("Password changed successfully!");
      return response.data;
    } catch (error) {
      console.error("Change Password Error:", error);

      // Handle specific error responses
      if (error.response?.status === 401) {
        toast.error("Current password is incorrect");
        return rejectWithValue("Current password is incorrect");
      }

      const message =
        error.response?.data?.statusMessage ||
        error.message ||
        "Failed to change password";
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

// Async thunk for login
export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async ({ username, password }, { rejectWithValue, dispatch }) => {
    // Encrypt password
    const encryptedPassword = CryptoJS.AES.encrypt(
      password,
      secretKey
    ).toString();
    console.log(encryptedPassword);
    try {
      // Clear persisted state on login to ensure fresh data
      dispatch({ type: PURGE, key: "root", result: () => null });
      dispatch(clearNotes());
      dispatch(clearTopics());
      dispatch(resetAllTopics());
      dispatch(resetCourseDetails());
      dispatch(resetCourses());
      dispatch(clearOptedCourses());
      dispatch(clearTopRatedCourses());
      dispatch(clearForumData());
      dispatch(clearKnowledgeTestQuestions());
      dispatch(clearFlashcards());

      const loginResponse = await axios.post(
        `${import.meta.env.VITE_API_LOGIN_API}`,
        { email: username, password: encryptedPassword }
      );

      const user = loginResponse.data;

     
      if (!user?.responseBody?.accessToken) {
        toast.error("Your account has been disabled. Please contact admin.");
        return rejectWithValue(
          "Your account has been disabled. Please contact admin."
        );
      }

      const userData = {
        userID: user.responseBody.userID,
        employeeName: user.responseBody.employeeName,
        email: user.responseBody.email,
        employeeID: user.responseBody.employeeID,
        activeStatus: user.responseBody.isActive,
        role: user.responseBody.role,
        sessionID: user.responseBody.accessToken,
        roleID: user.responseBody.roleID,
        functions: user.responseBody.functions,
      };

      sessionStorage.setItem("loggedInUser", JSON.stringify(userData));
      // Set initial login flag in sessionStorage to track first login
      sessionStorage.setItem("isInitialLogin", "true");
      toast.success(`Welcome back, ${userData.employeeName}!`);
      return userData;
    } catch (error) {
      console.error("Login Error:", error);

      // Add this block - Improved error handling
      if (error.response?.status === 401) {
        toast.error("Invalid email ID or password");
        return rejectWithValue("Invalid email ID or password");
      }

      const message =
        error.response?.data?.message ||
        error?.response?.data?.error || 
        error.message ||
        "Something went wrong";
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

// Async thunk for requesting access
export const requestAccess = createAsyncThunk(
  "auth/requestAccess",
  async ({ fullName, requestEmail, employeeId }, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_REQUEST_API}`,
        {
          employeeID: employeeId,
          employeeName: fullName,
          email: requestEmail,
        }
      );

      toast.success("Access request submitted successfully!");
      return response.data.responseBody;
    } catch (error) {
      console.error("Request Access Error:", error);
      const message =
        error.response?.data?.statusMessage ||
        error.message ||
        "Failed to submit request";
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

// Async thunk for logout
export const logoutUser = createAsyncThunk(
  "auth/logoutUser",
  async (_, { dispatch }) => {
    try {
      // Clear sessionStorage
      const user = JSON.parse(sessionStorage.getItem("loggedInUser"));
      const userName = user?.employeeName || "User";

      sessionStorage.removeItem("loggedInUser");
      // Reset the initial login flag when logging out
      sessionStorage.removeItem("isInitialLogin");
      // Clear localStorage forum pagination
      localStorage.removeItem("forumPagination");
      // Clear Redux slices
      dispatch(clearNotes());
      dispatch(clearTopics());
      dispatch(resetAllTopics());
      dispatch(resetCourseDetails());
      dispatch(resetCourses());
      dispatch(clearOptedCourses());
      dispatch(clearTopRatedCourses());
      dispatch(clearForumData());
      dispatch(clearKnowledgeTestQuestions());
      dispatch(clearFlashcards());
      dispatch(resetNotifications());
      // Purge persisted state
      dispatch({ type: PURGE, key: "root", result: () => null });

      toast.success(`${userName}. You've been logged out successfully.`);
      window.location.href = "/login"; // hard redirect to reload everything
      return null;
    } catch (error) {
      console.error("Logout Error:", error);
      toast.error("Failed to logout. Please try again.");
      throw new Error(error.message || "Failed to logout");
    }
  }
);

// Check if user is already logged in (for initial state)
const checkInitialAuthState = () => {
  const storedUser = JSON.parse(sessionStorage.getItem("loggedInUser"));
  return {
    user: storedUser || { notificationCount: 0 },
    loading: false,
    error: null,
    accessRequestSuccess: false,
    passwordChangeSuccess: false,
    isAuthenticated: !!storedUser,
    isInitialLogin: sessionStorage.getItem("isInitialLogin") === "true",
  };
};

const authSlice = createSlice({
  name: "auth",
  initialState: checkInitialAuthState(),
  reducers: {
    clearAuthError: (state) => {
      state.error = null;
    },
    clearPasswordChangeStatus: (state) => {
      state.passwordChangeSuccess = false;
    },
    checkAuthStatus: (state) => {
      const user = JSON.parse(sessionStorage.getItem("loggedInUser"));
      state.isAuthenticated = !!user;
      state.user = user || { notificationCount: 0 };
      // Check initial login flag
      state.isInitialLogin =
        sessionStorage.getItem("isInitialLogin") === "true";
    },
    // Mark that initial login is complete (call this after navigation from login)
    completeInitialLogin: (state) => {
      state.isInitialLogin = false;
      sessionStorage.removeItem("isInitialLogin");
    },
    // New reducer to show toast messages
    showToast: (_, action) => {
      const { type, message } = action.payload;
      switch (type) {
        case "success":
          toast.success(message);
          break;
        case "error":
          toast.error(message);
          break;
        case "info":
          toast.info(message);
          break;
        case "warning":
          toast.warning(message);
          break;
        default:
          toast(message);
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Change Password
      .addCase(changePassword.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.passwordChangeSuccess = false;
      })
      .addCase(changePassword.fulfilled, (state) => {
        state.loading = false;
        state.passwordChangeSuccess = true;
        state.error = null;
      })
      .addCase(changePassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to change password";
        state.passwordChangeSuccess = false;
      })
      // Login
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.isInitialLogin = true; // Set initial login flag
        state.error = null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;

        // Transform server error messages to user-friendly message
        if (
          action.payload &&
          (action.payload.includes("server error") ||
            action.payload.includes("Authentication failed"))
        ) {
          state.error = "Invalid email ID or password";
        } else {
          state.error = action.payload || "Login failed";
        }
      })
      // Request Access
      .addCase(requestAccess.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.accessRequestSuccess = false;
      })
      .addCase(requestAccess.fulfilled, (state) => {
        state.loading = false;
        state.accessRequestSuccess = true;
      })
      .addCase(requestAccess.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.accessRequestSuccess = false;
      })
      // Logout
      .addCase(logoutUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.loading = false;
        state.user = null;
        state.isAuthenticated = false;
        state.isInitialLogin = false;
      })
      .addCase(logoutUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const {
  clearAuthError,
  clearPasswordChangeStatus,
  checkAuthStatus,
  completeInitialLogin,
  showToast,
} = authSlice.actions;
export default authSlice.reducer;
