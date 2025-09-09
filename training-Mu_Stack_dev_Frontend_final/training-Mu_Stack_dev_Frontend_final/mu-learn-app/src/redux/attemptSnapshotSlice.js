import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_FINAL_QUIZ;

// Fetch quiz attempts list
export const fetchQuizAttempts = createAsyncThunk(
  "quizAttempt/fetchQuizAttempts",
  async ({ sessionID, courseID }, { rejectWithValue, getState }) => {
    // Check if we already have attempts for this course
    const { attemptsByCourse } = getState().quizAttempt;
    
    // Return cached data if we already have attempts for this course
    if (attemptsByCourse[courseID] && attemptsByCourse[courseID].length > 0) {
      console.log("Using cached quiz attempts for course:", courseID);
      return { attempts: attemptsByCourse[courseID], courseID };
    }
    
    console.log("Fetching quiz attempts for course:", courseID);
    try {
      const response = await axios.get(
        `${BASE_URL}/quiz-history/?courseID=${courseID}`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );
      return { 
        attempts: response.data?.attemptHistory, 
        courseID 
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data.statusMessage || "Failed to fetch quiz attempts"
      );
    }
  }
);

// Fetch quiz attempt details
export const fetchQuizAttemptDetails = createAsyncThunk(
  "quizAttempt/fetchQuizAttemptDetails",
  async ({ quizAttemptID, sessionID, courseID }, { rejectWithValue, getState }) => {
    // Check if we already have details for this attempt
    const { attemptDetailsCache } = getState().quizAttempt;
    
    // Return cached data if we already have details for this attempt
    if (attemptDetailsCache[quizAttemptID]) {
      console.log("Using cached details for attempt:", quizAttemptID);
      return { 
        attemptDetails: attemptDetailsCache[quizAttemptID], 
        quizAttemptID 
      };
    }
    
    console.log("Fetching quiz attempt details for attempt:", quizAttemptID);
    try {
      const response = await axios.get(
        `${BASE_URL}/detailed-quiz-history/?quizAttemptID=${quizAttemptID}&courseID=${courseID}`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );
      return { 
        attemptDetails: response.data, 
        quizAttemptID 
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data.statusMessage || "Failed to fetch attempt details"
      );
    }
  }
);

const quizAttemptSlice = createSlice({
  name: "quizAttempt",
  initialState: {
    attempts: [], // Current course attempts
    attemptDetails: null, // Current attempt details
    attemptsByCourse: {}, // Cache for storing attempts by courseID
    attemptDetailsCache: {}, // Cache for storing attempt details by ID
    currentCourseID: null,
    loading: false,
    error: null,
  },
  reducers: {
    resetQuizAttemptState: (state) => {
      state.attempts = [];
      state.attemptDetails = null;
      state.currentCourseID = null;
      state.error = null;
      // Note: We're not clearing the caches here to maintain data between navigations
    },
    clearAllCaches: (state) => {
      state.attemptsByCourse = {};
      state.attemptDetailsCache = {};
    }
  },
  extraReducers: (builder) => {
    builder
      // Handle fetchQuizAttempts
      .addCase(fetchQuizAttempts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchQuizAttempts.fulfilled, (state, action) => {
        const { attempts, courseID } = action.payload;
        state.loading = false;
        state.attempts = attempts;
        state.currentCourseID = courseID;
        
        // Cache the attempts for this course
        state.attemptsByCourse[courseID] = attempts;
      })
      .addCase(fetchQuizAttempts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to load quiz attempts";
      })

      // Handle fetchQuizAttemptDetails
      .addCase(fetchQuizAttemptDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchQuizAttemptDetails.fulfilled, (state, action) => {
        const { attemptDetails, quizAttemptID } = action.payload;
        state.loading = false;
        state.attemptDetails = attemptDetails;
        
        // Cache the attempt details
        state.attemptDetailsCache[quizAttemptID] = attemptDetails;
      })
      .addCase(fetchQuizAttemptDetails.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to load attempt details";
      });
  },
});

export const { resetQuizAttemptState, clearAllCaches } = quizAttemptSlice.actions;
export default quizAttemptSlice.reducer;