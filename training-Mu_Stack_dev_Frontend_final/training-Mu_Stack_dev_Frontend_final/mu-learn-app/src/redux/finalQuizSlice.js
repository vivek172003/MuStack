import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  fetchQuizData,
  submitQuizData,
} from "./../Components/QuizTemplete/QuizApiCalls";

// Thunk to fetch quiz data
export const fetchFinalQuiz = createAsyncThunk(
  "finalQuiz/fetchFinalQuiz",
  async ({ courseID, sessionID }, { rejectWithValue, getState }) => {
    try {
      // Check if we already have the quiz data for this course
      const state = getState();
      const cachedQuizData = state.finalQuiz.cachedQuizzes[courseID];

      // If we have cached data, return it instead of making an API call
      if (cachedQuizData) {
        console.log("Using cached quiz data for course:", courseID);
        return cachedQuizData;
      }

      // Otherwise, fetch the data from the API
      const quizData = await fetchQuizData(courseID, sessionID);
      return quizData;
    } catch (error) {
      return rejectWithValue(error.message || "Failed to fetch quiz");
    }
  }
);

// Thunk to submit quiz answers
export const submitFinalQuiz = createAsyncThunk(
  "finalQuiz/submitFinalQuiz",
  async ({ sessionID, courseID, answers }, { rejectWithValue }) => {
    try {
      const result = await submitQuizData(sessionID, courseID, answers);
      return result;
    } catch (error) {
      return rejectWithValue(error.message || "Failed to submit quiz");
    }
  }
);

const initialState = {
  finalQuiz: {
    questions: [],
    totalMarks: 0,
  },
  cachedQuizzes: {}, // Store quizzes by courseID
  finalCurrentQuestionIndex: 0,
  finalSelectedAnswers: [],
  finalVisitedQuestions: [],
  finalIsStarted: false,
  finalIsSubmitted: false,
  finalScore: 0,
  finalIsLoading: false,
  finalError: null,
  finalSubmitSuccess: false,
  currentCourseID: null,
};

const finalQuizSlice = createSlice({
  name: "finalQuiz",
  initialState,
  reducers: {
    startFinalQuiz: (state) => {
      state.finalIsStarted = true;
      state.finalCurrentQuestionIndex = 0;
      state.finalVisitedQuestions = [0];
    },
    goToNextFinalQuestion: (state) => {
      if (
        state.finalCurrentQuestionIndex <
        state.finalQuiz.questions.length - 1
      ) {
        state.finalCurrentQuestionIndex += 1;

        // Mark question as visited
        if (
          !state.finalVisitedQuestions.includes(state.finalCurrentQuestionIndex)
        ) {
          state.finalVisitedQuestions.push(state.finalCurrentQuestionIndex);
        }
      }
    },
    goToPreviousFinalQuestion: (state) => {
      if (state.finalCurrentQuestionIndex > 0) {
        state.finalCurrentQuestionIndex -= 1;
      }
    },
    setFinalSelectedAnswer: (state, action) => {
      const { questionIndex, option } = action.payload;

      // If only questionIndex is provided, just navigate to that question
      if (questionIndex !== undefined && option === undefined) {
        state.finalCurrentQuestionIndex = questionIndex;

        // Mark question as visited if not already
        if (!state.finalVisitedQuestions.includes(questionIndex)) {
          state.finalVisitedQuestions.push(questionIndex);
        }
        return;
      }

      // Otherwise update the selected answer
      if (state.finalSelectedAnswers[questionIndex] === undefined) {
        // Initialize the array if needed
        while (state.finalSelectedAnswers.length <= questionIndex) {
          state.finalSelectedAnswers.push(null);
        }
      }

      state.finalSelectedAnswers[questionIndex] = option;

      // Mark question as visited
      if (!state.finalVisitedQuestions.includes(questionIndex)) {
        state.finalVisitedQuestions.push(questionIndex);
      }
    },
    resetFinalQuiz: (state) => {
      // Reset quiz state but keep the cached quizzes
      const cachedQuizzes = state.cachedQuizzes;
      Object.assign(state, { ...initialState, cachedQuizzes });
    },
    clearFinalQuizCache: (state) => {
      // Clear the cached quizzes for a specific course or all courses
      state.cachedQuizzes = {};
    },
  },
  extraReducers: (builder) => {
    builder
      // Handle fetchFinalQuiz
      .addCase(fetchFinalQuiz.pending, (state) => {
        state.finalIsLoading = true;
        state.finalError = null;
      })
      .addCase(fetchFinalQuiz.fulfilled, (state, action) => {
        state.finalIsLoading = false;
        state.finalQuiz = action.payload;

        // Cache the quiz data by courseID
        const courseID = action.meta.arg.courseID;
        state.cachedQuizzes[courseID] = action.payload;
        state.currentCourseID = courseID;

        // Initialize selectedAnswers array based on question count
        state.finalSelectedAnswers = new Array(
          action.payload.questions?.length || 0
        ).fill(null);

        // Reset other quiz state
        state.finalIsSubmitted = false;
        state.finalScore = 0;
        state.finalVisitedQuestions = [0]; // Start with the first question marked as visited
      })
      .addCase(fetchFinalQuiz.rejected, (state, action) => {
        state.finalIsLoading = false;
        state.finalError = action.payload;
      })

      // Handle submitFinalQuiz
      .addCase(submitFinalQuiz.pending, (state) => {
        state.finalIsLoading = true;
        state.finalError = null;
      })
      .addCase(submitFinalQuiz.fulfilled, (state, action) => {
        state.finalIsLoading = false;
        state.finalIsSubmitted = true;
        state.finalSubmitSuccess = true;

        // Extract score from response
        if (
          action.payload.responseBody?.marksObtained
        ) {
          state.finalScore = action.payload.responseBody.marksObtained;
        }
      })
      .addCase(submitFinalQuiz.rejected, (state, action) => {
        state.finalIsLoading = false;
        state.finalError = action.payload;
        state.finalSubmitSuccess = false;
      });
  },
});

export const {
  startFinalQuiz,
  goToNextFinalQuestion,
  goToPreviousFinalQuestion,
  setFinalSelectedAnswer,
  resetFinalQuiz,
  clearFinalQuizCache,
} = finalQuizSlice.actions;

export default finalQuizSlice.reducer;
