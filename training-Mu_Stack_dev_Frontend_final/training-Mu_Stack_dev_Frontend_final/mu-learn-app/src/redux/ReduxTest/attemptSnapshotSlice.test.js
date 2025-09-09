
import { describe, it, expect, vi, beforeEach } from "vitest";
import quizAttemptReducer, {
  fetchQuizAttempts,
  fetchQuizAttemptDetails,
  resetQuizAttemptState,
  clearAllCaches
} from "../attemptSnapshotSlice";
import axios from "axios";

// Mock axios
vi.mock("axios");

// Mock environment variables
vi.stubGlobal("import.meta", {
  env: {
    VITE_API_FINAL_QUIZ: "https://api.example.com/final-quiz"
  }
});

// Sample data for testing
const sampleAttempts = [
  {
    quizAttemptID: "101",
    courseID: "1",
    quizName: "React Basics Quiz",
    score: 85,
    totalPossibleScore: 100,
    completionDate: "2023-03-15T10:30:00.000Z"
  },
  {
    quizAttemptID: "102",
    courseID: "1",
    quizName: "React Hooks Quiz",
    score: 92,
    totalPossibleScore: 100,
    completionDate: "2023-03-17T14:45:00.000Z"
  }
];

const sampleAttemptDetails = {
  quizAttemptID: "101",
  courseID: "1",
  quizName: "React Basics Quiz",
  score: 85,
  totalPossibleScore: 100,
  completionDate: "2023-03-15T10:30:00.000Z",
  questions: [
    {
      questionID: "q1",
      questionText: "What is React?",
      userAnswer: "A JavaScript library for building user interfaces",
      correctAnswer: "A JavaScript library for building user interfaces",
      isCorrect: true,
      score: 10
    },
    {
      questionID: "q2",
      questionText: "What is JSX?",
      userAnswer: "JavaScript XML",
      correctAnswer: "JavaScript XML",
      isCorrect: true,
      score: 10
    }
  ]
};

// Initial state for testing
const initialState = {
  attempts: [],
  attemptDetails: null,
  attemptsByCourse: {},
  attemptDetailsCache: {},
  currentCourseID: null,
  loading: false,
  error: null
};

describe("quizAttemptSlice", () => {
  beforeEach(() => {
    // Reset mocks before each test
    vi.resetAllMocks();
  });

  describe("reducer", () => {
    it("should return the initial state", () => {
      expect(quizAttemptReducer(undefined, { type: undefined })).toEqual(initialState);
    });

    it("should handle resetQuizAttemptState", () => {
      // Setup state with existing data
      const stateWithData = {
        ...initialState,
        attempts: sampleAttempts,
        attemptDetails: sampleAttemptDetails,
        currentCourseID: "1",
        error: "Some error",
        attemptsByCourse: { "1": sampleAttempts },
        attemptDetailsCache: { "101": sampleAttemptDetails }
      };

      // Reset state
      const result = quizAttemptReducer(stateWithData, resetQuizAttemptState());

      // Verify result
      expect(result.attempts).toEqual([]);
      expect(result.attemptDetails).toBeNull();
      expect(result.currentCourseID).toBeNull();
      expect(result.error).toBeNull();
      
      // Caches should remain
      expect(result.attemptsByCourse).toEqual({ "1": sampleAttempts });
      expect(result.attemptDetailsCache).toEqual({ "101": sampleAttemptDetails });
    });
    
    it("should handle clearAllCaches", () => {
      // Setup state with cached data
      const stateWithCaches = {
        ...initialState,
        attemptsByCourse: { "1": sampleAttempts },
        attemptDetailsCache: { "101": sampleAttemptDetails }
      };

      // Clear caches
      const result = quizAttemptReducer(stateWithCaches, clearAllCaches());

      // Verify caches are cleared
      expect(result.attemptsByCourse).toEqual({});
      expect(result.attemptDetailsCache).toEqual({});
    });
  });

  describe("fetchQuizAttempts thunk", () => {
    it("should fetch quiz attempts when not in cache", async () => {
      // Mock API response
      axios.get.mockResolvedValue({
        data: {
          attemptHistory: sampleAttempts
        }
      });

      // Mock getState and dispatch
      const getState = vi.fn().mockReturnValue({
        quizAttempt: {
          attemptsByCourse: {}
        }
      });

      const dispatch = vi.fn();
      const thunkParams = { courseID: "1", sessionID: "session123" };
      const thunk = fetchQuizAttempts(thunkParams);
      const result = await thunk(dispatch, getState);

      // Check API call was made with correct parameters
      expect(axios.get).toHaveBeenCalledWith(
        "https://api.example.com/final-quiz/quiz-history/?courseID=1",
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer session123"
          }
        }
      );

      // Verify returned payload
      expect(result.payload.attempts).toEqual(sampleAttempts);
      expect(result.payload.courseID).toBe("1");
    });

    it("should use cached attempts when available", async () => {
      // Setup state with cached data
      const getState = vi.fn().mockReturnValue({
        quizAttempt: {
          attemptsByCourse: {
            "1": sampleAttempts
          }
        }
      });

      const dispatch = vi.fn();
      const thunkParams = { courseID: "1", sessionID: "session123" };
      const thunk = fetchQuizAttempts(thunkParams);
      const result = await thunk(dispatch, getState);

      // API should not be called
      expect(axios.get).not.toHaveBeenCalled();

      // Verify cached data was returned
      expect(result.payload.attempts).toEqual(sampleAttempts);
      expect(result.payload.courseID).toBe("1");
    });

    it("should handle API errors when fetching attempts", async () => {
      // Mock API error
      const errorMessage = "Failed to load data";
      axios.get.mockRejectedValue({
        response: {
          data: {
            statusMessage: errorMessage
          }
        }
      });

      // Setup state
      const getState = vi.fn().mockReturnValue({
        quizAttempt: {
          attemptsByCourse: {}
        }
      });

      const dispatch = vi.fn();
      const rejectWithValue = vi.fn(value => value);
      const thunkParams = { courseID: "1", sessionID: "session123" };
      const thunk = fetchQuizAttempts(thunkParams);
      const result = await thunk(dispatch, getState, { rejectWithValue });

      // Verify error handling
      expect(result.payload).toBe(errorMessage);
    });

    it("should handle API errors with default message", async () => {
      // Mock API error without specific message
      axios.get.mockRejectedValue({
        response: {}
      });

      // Setup state
      const getState = vi.fn().mockReturnValue({
        quizAttempt: {
          attemptsByCourse: {}
        }
      });

      const dispatch = vi.fn();
      const rejectWithValue = vi.fn(value => value);
      const thunkParams = { courseID: "1", sessionID: "session123" };
      const thunk = fetchQuizAttempts(thunkParams);
      const result = await thunk(dispatch, getState, { rejectWithValue });

      // Verify default error message
      expect(result.payload).toBe("Failed to fetch quiz attempts");
    });
  });

  describe("fetchQuizAttemptDetails thunk", () => {
    it("should fetch attempt details when not in cache", async () => {
      // Mock API response
      axios.get.mockResolvedValue({
        data: sampleAttemptDetails
      });

      // Mock getState
      const getState = vi.fn().mockReturnValue({
        quizAttempt: {
          attemptDetailsCache: {}
        }
      });

      const dispatch = vi.fn();
      const thunkParams = {
        quizAttemptID: "101",
        courseID: "1",
        sessionID: "session123"
      };
      const thunk = fetchQuizAttemptDetails(thunkParams);
      const result = await thunk(dispatch, getState);

      // Check API call was made with correct parameters
      expect(axios.get).toHaveBeenCalledWith(
        "https://api.example.com/final-quiz/detailed-quiz-history/?quizAttemptID=101&courseID=1",
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer session123"
          }
        }
      );

      // Verify returned payload
      expect(result.payload.attemptDetails).toEqual(sampleAttemptDetails);
      expect(result.payload.quizAttemptID).toBe("101");
    });

    it("should use cached details when available", async () => {
      // Setup state with cached data
      const getState = vi.fn().mockReturnValue({
        quizAttempt: {
          attemptDetailsCache: {
            "101": sampleAttemptDetails
          }
        }
      });

      const dispatch = vi.fn();
      const thunkParams = {
        quizAttemptID: "101",
        courseID: "1",
        sessionID: "session123"
      };
      const thunk = fetchQuizAttemptDetails(thunkParams);
      const result = await thunk(dispatch, getState);

      // API should not be called
      expect(axios.get).not.toHaveBeenCalled();

      // Verify cached data was returned
      expect(result.payload.attemptDetails).toEqual(sampleAttemptDetails);
      expect(result.payload.quizAttemptID).toBe("101");
    });

    it("should handle API errors when fetching details", async () => {
      // Mock API error
      const errorMessage = "Failed to load details";
      axios.get.mockRejectedValue({
        response: {
          data: {
            statusMessage: errorMessage
          }
        }
      });

      // Setup state
      const getState = vi.fn().mockReturnValue({
        quizAttempt: {
          attemptDetailsCache: {}
        }
      });

      const dispatch = vi.fn();
      const rejectWithValue = vi.fn(value => value);
      const thunkParams = {
        quizAttemptID: "101",
        courseID: "1",
        sessionID: "session123"
      };
      const thunk = fetchQuizAttemptDetails(thunkParams);
      const result = await thunk(dispatch, getState, { rejectWithValue });

      // Verify error handling
      expect(result.payload).toBe(errorMessage);
    });

    it("should handle API errors with default message", async () => {
      // Mock API error without specific message
      axios.get.mockRejectedValue({
        response: {}
      });

      // Setup state
      const getState = vi.fn().mockReturnValue({
        quizAttempt: {
          attemptDetailsCache: {}
        }
      });

      const dispatch = vi.fn();
      const rejectWithValue = vi.fn(value => value);
      const thunkParams = {
        quizAttemptID: "101",
        courseID: "1",
        sessionID: "session123"
      };
      const thunk = fetchQuizAttemptDetails(thunkParams);
      const result = await thunk(dispatch, getState, { rejectWithValue });

      // Verify default error message
      expect(result.payload).toBe("Failed to fetch attempt details");
    });
  });

  describe("extraReducers", () => {
    it("should handle fetchQuizAttempts.pending", () => {
      const action = { type: fetchQuizAttempts.pending.type };
      const state = quizAttemptReducer(initialState, action);
      expect(state.loading).toBe(true);
      expect(state.error).toBeNull();
    });

    it("should handle fetchQuizAttempts.fulfilled", () => {
      const payload = {
        attempts: sampleAttempts,
        courseID: "1"
      };
      const action = { type: fetchQuizAttempts.fulfilled.type, payload };
      const state = quizAttemptReducer(initialState, action);

      expect(state.loading).toBe(false);
      expect(state.attempts).toEqual(sampleAttempts);
      expect(state.currentCourseID).toBe("1");
      expect(state.attemptsByCourse["1"]).toEqual(sampleAttempts);
    });

    it("should handle fetchQuizAttempts.rejected", () => {
      const errorMessage = "Failed to load";
      const action = {
        type: fetchQuizAttempts.rejected.type,
        payload: errorMessage
      };
      const state = quizAttemptReducer(initialState, action);

      expect(state.loading).toBe(false);
      expect(state.error).toBe(errorMessage);
    });

    it("should handle fetchQuizAttempts.rejected with default error", () => {
      const action = {
        type: fetchQuizAttempts.rejected.type
      };
      const state = quizAttemptReducer(initialState, action);

      expect(state.loading).toBe(false);
      expect(state.error).toBe("Failed to load quiz attempts");
    });

    it("should handle fetchQuizAttemptDetails.pending", () => {
      const action = { type: fetchQuizAttemptDetails.pending.type };
      const state = quizAttemptReducer(initialState, action);
      expect(state.loading).toBe(true);
      expect(state.error).toBeNull();
    });

    it("should handle fetchQuizAttemptDetails.fulfilled", () => {
      const payload = {
        attemptDetails: sampleAttemptDetails,
        quizAttemptID: "101"
      };
      const action = { type: fetchQuizAttemptDetails.fulfilled.type, payload };
      const state = quizAttemptReducer(initialState, action);

      expect(state.loading).toBe(false);
      expect(state.attemptDetails).toEqual(sampleAttemptDetails);
      expect(state.attemptDetailsCache["101"]).toEqual(sampleAttemptDetails);
    });

    it("should handle fetchQuizAttemptDetails.rejected", () => {
      const errorMessage = "Failed to load details";
      const action = {
        type: fetchQuizAttemptDetails.rejected.type,
        payload: errorMessage
      };
      const state = quizAttemptReducer(initialState, action);

      expect(state.loading).toBe(false);
      expect(state.error).toBe(errorMessage);
    });

    it("should handle fetchQuizAttemptDetails.rejected with default error", () => {
      const action = {
        type: fetchQuizAttemptDetails.rejected.type
      };
      const state = quizAttemptReducer(initialState, action);

      expect(state.loading).toBe(false);
      expect(state.error).toBe("Failed to load attempt details");
    });
  });

  describe("state updates and transitions", () => {
    it("should preserve other state when fetching attempts", () => {
      // Setup initial state with some existing data
      const stateWithDetails = {
        ...initialState,
        attemptDetails: sampleAttemptDetails,
        attemptDetailsCache: { "101": sampleAttemptDetails }
      };

      // First set to pending
      let state = quizAttemptReducer(stateWithDetails, {
        type: fetchQuizAttempts.pending.type
      });

      // Then fulfill
      state = quizAttemptReducer(state, {
        type: fetchQuizAttempts.fulfilled.type,
        payload: {
          attempts: sampleAttempts,
          courseID: "1"
        }
      });

      // Verify attempts were updated while preserving attempt details
      expect(state.attempts).toEqual(sampleAttempts);
      expect(state.attemptDetails).toEqual(sampleAttemptDetails);
      expect(state.attemptDetailsCache).toEqual({ "101": sampleAttemptDetails });
    });

    it("should preserve other state when fetching details", () => {
      // Setup initial state with some existing data
      const stateWithAttempts = {
        ...initialState,
        attempts: sampleAttempts,
        attemptsByCourse: { "1": sampleAttempts },
        currentCourseID: "1"
      };

      // First set to pending
      let state = quizAttemptReducer(stateWithAttempts, {
        type: fetchQuizAttemptDetails.pending.type
      });

      // Then fulfill
      state = quizAttemptReducer(state, {
        type: fetchQuizAttemptDetails.fulfilled.type,
        payload: {
          attemptDetails: sampleAttemptDetails,
          quizAttemptID: "101"
        }
      });

      // Verify details were updated while preserving attempts
      expect(state.attemptDetails).toEqual(sampleAttemptDetails);
      expect(state.attempts).toEqual(sampleAttempts);
      expect(state.attemptsByCourse).toEqual({ "1": sampleAttempts });
      expect(state.currentCourseID).toBe("1");
    });

    it("should handle errors without losing existing data", () => {
      // Setup state with existing data
      const stateWithData = {
        ...initialState,
        attempts: sampleAttempts,
        attemptsByCourse: { "1": sampleAttempts },
        currentCourseID: "1"
      };

      // Handle rejected action
      const state = quizAttemptReducer(stateWithData, {
        type: fetchQuizAttemptDetails.rejected.type,
        payload: "Error message"
      });

      // Verify error is set but data is preserved
      expect(state.error).toBe("Error message");
      expect(state.attempts).toEqual(sampleAttempts);
      expect(state.attemptsByCourse).toEqual({ "1": sampleAttempts });
      expect(state.currentCourseID).toBe("1");
    });
  });
});