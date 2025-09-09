import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_KNOWLEDGE_TEST;

// Async thunk for fetching questions
export const fetchKnowledgeTestQuestions = createAsyncThunk(
  "knowledgeTest/fetchKnowledgeTestQuestions",
  async ({ courseID, topicID, sessionID }, { rejectWithValue }) => {
    try {
      if (!courseID || !topicID || !sessionID) {
        throw new Error("Missing required parameters");
      }

      const response = await axios.get(`${BASE_URL}`, {
        params: { courseID, topicID },
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionID}`,
        },
      });

      if (!response.data?.questions) {
        throw new Error("Invalid response format: Missing questions data");
      }

      // Return with course and topic IDs for state organization
      return {
        questions: response.data.questions,
        courseID,
        topicID,
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Error fetching knowledge test questions"
      );
    }
  },
  {
    // This condition prevents unnecessary API calls if we already have the

    condition: ({ courseID, topicID, force = false }, { getState }) => {
      // If force is true, always fetch new questions
      if (force) {
        return true;
      }

      const { knowledgeTest } = getState();

      // Check if we already have questions for this course and topic
      if (
        knowledgeTest.questionsByCourseAndTopic[courseID]?.[topicID]?.length > 0
      ) {
        console.log(
          "Using cached knowledge test questions for course:",
          courseID,
          "topic:",
          topicID
        );
        return false; // Skip API call
      }

      return true; // Proceed with API call
    },
  }
);

// Async thunk for submitting the test
export const submitKnowledgeTest = createAsyncThunk(
  "knowledgeTest/submitTest",
  async (
    { courseID, topicID, attemptSnapshot, sessionID },
    { rejectWithValue }
  ) => {
    try {
      if (!courseID || !topicID || !attemptSnapshot || !sessionID) {
        throw new Error("Missing required parameters for submission");
      }

      const response = await axios.post(
        `${BASE_URL}`,
        { courseID, topicID, attemptSnapshot },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );

      if (!response.data) {
        throw new Error("Invalid response format: Missing response data");
      }

      // Return with course and topic IDs for state management
      return {
        ...response.data,
        courseID,
        topicID,
      };
    } catch (error) {
      console.error("Knowledge Test Submission Error:", error);
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Error submitting the knowledge test"
      );
    }
  }
);

const knowledgeTestSlice = createSlice({
  name: "knowledgeTest",
  initialState: {
    questions: [], // Current active questions
    loading: false,
    error: null,
    submissionResult: null,
    score: 0,
    attemptSnapshot: [],
    currentCourseID: null,
    currentTopicID: null,
    questionsByCourseAndTopic: {}, // Structure to store questions by course and topic
  },
  reducers: {
    resetTest: (state) => {
      // Reset the test state but keep the cached questions
      state.submissionResult = null;
      state.error = null;
      state.score = 0;
      state.attemptSnapshot = [];

      // Load fresh questions from cache if available
      if (state.currentCourseID && state.currentTopicID) {
        const cachedQuestions =
          state.questionsByCourseAndTopic[state.currentCourseID]?.[
            state.currentTopicID
          ];
        if (cachedQuestions) {
          state.questions = cachedQuestions;
        }
      }
    },

    // Load questions for a specific course and topic from cache
    loadQuestionsForTopic: (state, action) => {
      const { courseID, topicID } = action.payload;

      // If we have questions for this course and topic, load them
      if (state.questionsByCourseAndTopic[courseID]?.[topicID]) {
        state.questions = state.questionsByCourseAndTopic[courseID][topicID];
        state.currentCourseID = courseID;
        state.currentTopicID = topicID;
        state.error = null;

        // Always reset submission data when loading questions from cache
        // This ensures a fresh test experience each time
        state.submissionResult = null;
        state.score = 0;
        state.attemptSnapshot = [];
      }
    },

    // Clear questions for a specific course (e.g., when changing courses)
    clearCourseQuestions: (state, action) => {
      const { courseID } = action.payload;

      if (state.questionsByCourseAndTopic[courseID]) {
        delete state.questionsByCourseAndTopic[courseID];
      }

      // Reset current data if we're clearing the current course
      if (state.currentCourseID === courseID) {
        state.questions = [];
        state.currentCourseID = null;
        state.currentTopicID = null;
        state.submissionResult = null;
        state.score = 0;
        state.attemptSnapshot = [];
      }
    },

    // Clear all cached data (e.g., for logout)
    clearAllCachedData: (state) => {
      state.questionsByCourseAndTopic = {};
      state.questions = [];
      state.submissionResult = null;
      state.score = 0;
      state.attemptSnapshot = [];
      state.currentCourseID = null;
      state.currentTopicID = null;
      state.error = null;
    },

    // Clear active test state without affecting cached data
    clearActiveTest: (state) => {
      state.submissionResult = null;
      state.score = 0;
      state.attemptSnapshot = [];
      state.error = null;
    },

    // Add back the removed function to fix import error
    clearKnowledgeTestQuestions: (state) => {
      state.questions = [];
      state.loading = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchKnowledgeTestQuestions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchKnowledgeTestQuestions.fulfilled, (state, action) => {
        const { questions, courseID, topicID } = action.payload;
        state.loading = false;

        // Store in nested structure
        if (!state.questionsByCourseAndTopic[courseID]) {
          state.questionsByCourseAndTopic[courseID] = {};
        }
        state.questionsByCourseAndTopic[courseID][topicID] = questions;

        // Update current questions
        state.questions = questions;
        state.currentCourseID = courseID;
        state.currentTopicID = topicID;

        // Always reset submission data when fetching questions
        state.submissionResult = null;
        state.score = 0;
        state.attemptSnapshot = [];
      })
      .addCase(fetchKnowledgeTestQuestions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Error loading questions";
      })
      .addCase(submitKnowledgeTest.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(submitKnowledgeTest.fulfilled, (state, action) => {
        const { ...result } = action.payload;
        state.loading = false;
        state.submissionResult = result;
        state.score = result.marksObtained || 0;
        state.attemptSnapshot = result.attemptSnapshot || [];

        // We store the result only in the current session state
        // No longer storing in a persistent structure by course/topic
      })
      .addCase(submitKnowledgeTest.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Error submitting the test";
      });
  },
});

export const {
  resetTest,
  loadQuestionsForTopic,
  clearCourseQuestions,
  clearAllCachedData,
  clearActiveTest,
  clearKnowledgeTestQuestions,
} = knowledgeTestSlice.actions;

export default knowledgeTestSlice.reducer; //original
