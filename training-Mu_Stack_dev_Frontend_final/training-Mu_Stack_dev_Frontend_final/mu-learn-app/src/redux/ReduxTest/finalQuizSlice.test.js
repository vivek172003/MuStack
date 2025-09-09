import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import finalQuizReducer, {
  startFinalQuiz,
  goToNextFinalQuestion,
  goToPreviousFinalQuestion,
  setFinalSelectedAnswer,
  resetFinalQuiz,
  clearFinalQuizCache,
  fetchFinalQuiz,
  submitFinalQuiz,
} from "../finalQuizSlice"; // Adjust the import path as needed
import * as QuizApiCalls from "../../Components/QuizTemplete/QuizApiCalls";

// Mock the API calls
vi.mock("./../Components/QuizTemplete/QuizApiCalls", () => ({
  fetchQuizData: vi.fn(),
  submitQuizData: vi.fn(),
}));

describe("finalQuizSlice", () => {
  // Initial state for reference
  const initialState = {
    finalQuiz: {
      questions: [],
      totalMarks: 0,
    },
    cachedQuizzes: {},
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

  // Sample quiz data for testing
  const sampleQuizData = {
    questions: [
      {
        id: 1,
        question: "What is Redux?",
        options: [
          "A state management library",
          "A UI framework",
          "A database",
          "A programming language",
        ],
        answer: 0,
      },
      {
        id: 2,
        question: "What is a reducer?",
        options: [
          "A component",
          "A pure function that updates state",
          "A middleware",
          "An action creator",
        ],
        answer: 1,
      },
      {
        id: 3,
        question: "What does RTK stand for?",
        options: [
          "React Testing Kit",
          "Redux Thunk Kit",
          "Redux Toolkit",
          "React TypeScript Kit",
        ],
        answer: 2,
      },
    ],
    totalMarks: 30,
  };

  // Clean up mocks after each test
  afterEach(() => {
    vi.clearAllMocks();
  });

  // Test reducers
  describe("reducers", () => {
    it("should return the initial state", () => {
      expect(finalQuizReducer(undefined, { type: undefined })).toEqual(initialState);
    });

    it("should handle startFinalQuiz", () => {
      const state = finalQuizReducer(initialState, startFinalQuiz());
      expect(state.finalIsStarted).toBe(true);
      expect(state.finalCurrentQuestionIndex).toBe(0);
      expect(state.finalVisitedQuestions).toEqual([0]);
    });

    it("should handle goToNextFinalQuestion", () => {
      // Set up a state with multiple questions
      const stateWithQuestions = {
        ...initialState,
        finalQuiz: sampleQuizData,
        finalCurrentQuestionIndex: 0,
        finalVisitedQuestions: [0],
      };

      // Go to next question
      const newState = finalQuizReducer(stateWithQuestions, goToNextFinalQuestion());
      expect(newState.finalCurrentQuestionIndex).toBe(1);
      expect(newState.finalVisitedQuestions).toEqual([0, 1]);

      // Go to next question again
      const finalState = finalQuizReducer(newState, goToNextFinalQuestion());
      expect(finalState.finalCurrentQuestionIndex).toBe(2);
      expect(finalState.finalVisitedQuestions).toEqual([0, 1, 2]);

      // Try to go beyond the last question (should not change)
      const unchangedState = finalQuizReducer(finalState, goToNextFinalQuestion());
      expect(unchangedState.finalCurrentQuestionIndex).toBe(2);
    });

    it("should handle goToPreviousFinalQuestion", () => {
      // Set up a state at question 2
      const stateAtQuestion2 = {
        ...initialState,
        finalQuiz: sampleQuizData,
        finalCurrentQuestionIndex: 2,
        finalVisitedQuestions: [0, 1, 2],
      };

      // Go to previous question
      const newState = finalQuizReducer(stateAtQuestion2, goToPreviousFinalQuestion());
      expect(newState.finalCurrentQuestionIndex).toBe(1);

      // Go to previous question again
      const finalState = finalQuizReducer(newState, goToPreviousFinalQuestion());
      expect(finalState.finalCurrentQuestionIndex).toBe(0);

      // Try to go before the first question (should not change)
      const unchangedState = finalQuizReducer(finalState, goToPreviousFinalQuestion());
      expect(unchangedState.finalCurrentQuestionIndex).toBe(0);
    });

    it("should handle setFinalSelectedAnswer - navigation only", () => {
      const state = finalQuizReducer(
        {
          ...initialState,
          finalQuiz: sampleQuizData,
          finalVisitedQuestions: [0],
        },
        setFinalSelectedAnswer({ questionIndex: 2 })
      );

      expect(state.finalCurrentQuestionIndex).toBe(2);
      expect(state.finalVisitedQuestions).toEqual([0, 2]);
    });

    it("should handle setFinalSelectedAnswer - with answer selection", () => {
      // Initial state with sample quiz
      const stateWithQuiz = {
        ...initialState,
        finalQuiz: sampleQuizData,
      };

      // Select an answer for question 0
      const state1 = finalQuizReducer(
        stateWithQuiz,
        setFinalSelectedAnswer({ questionIndex: 0, option: 2 })
      );
      expect(state1.finalSelectedAnswers[0]).toBe(2);
      expect(state1.finalVisitedQuestions).toEqual([0]);

      // Select an answer for question 2 (skipping question 1)
      const state2 = finalQuizReducer(
        state1,
        setFinalSelectedAnswer({ questionIndex: 2, option: 1 })
      );
      expect(state2.finalSelectedAnswers[0]).toBe(2);
      expect(state2.finalSelectedAnswers[1]).toBe(null);
      expect(state2.finalSelectedAnswers[2]).toBe(1);
      expect(state2.finalVisitedQuestions).toEqual([0, 2]);

      // Change answer for question 0
      const state3 = finalQuizReducer(
        state2,
        setFinalSelectedAnswer({ questionIndex: 0, option: 0 })
      );
      expect(state3.finalSelectedAnswers[0]).toBe(0);
    });

    it("should handle resetFinalQuiz", () => {
      // Set up a state with some data
      const stateWithData = {
        ...initialState,
        finalQuiz: sampleQuizData,
        finalIsStarted: true,
        finalCurrentQuestionIndex: 2,
        finalSelectedAnswers: [0, 1, 2],
        finalVisitedQuestions: [0, 1, 2],
        cachedQuizzes: { "course-123": sampleQuizData },
      };

      const resetState = finalQuizReducer(stateWithData, resetFinalQuiz());
      
      // Should reset to initial state but keep cached quizzes
      expect(resetState).toEqual({
        ...initialState,
        cachedQuizzes: { "course-123": sampleQuizData },
      });
    });

    it("should handle clearFinalQuizCache", () => {
      // Set up a state with cached quizzes
      const stateWithCache = {
        ...initialState,
        cachedQuizzes: {
          "course-123": sampleQuizData,
          "course-456": { ...sampleQuizData, totalMarks: 50 },
        },
      };

      const clearedState = finalQuizReducer(stateWithCache, clearFinalQuizCache());
      expect(clearedState.cachedQuizzes).toEqual({});
    });
  });

  // Test thunks
  describe("thunks", () => {
    // Mock dispatch and getState
    let dispatch;
    let getState;

    beforeEach(() => {
      dispatch = vi.fn();
      getState = vi.fn();
    });

    describe("fetchFinalQuiz", () => {
      it("should fetch quiz data from API when not cached", async () => {
        // Setup mock state without cached quiz
        getState.mockReturnValue({
          finalQuiz: {
            cachedQuizzes: {},
          },
        });

        // Setup API response
        QuizApiCalls.fetchQuizData.mockResolvedValue(sampleQuizData);

        // Call the thunk
        const thunk = fetchFinalQuiz({ courseID: "course-123", sessionID: "session-456" });
        const result = await thunk(dispatch, getState);

        // Verify API was called
        expect(QuizApiCalls.fetchQuizData).toHaveBeenCalledWith("course-123", "session-456");
        
        // Verify the result
        expect(result.payload).toEqual(sampleQuizData);
      });

      it("should use cached quiz data when available", async () => {
        // Setup mock state with cached quiz
        getState.mockReturnValue({
          finalQuiz: {
            cachedQuizzes: {
              "course-123": sampleQuizData,
            },
          },
        });

        // Call the thunk
        const thunk = fetchFinalQuiz({ courseID: "course-123", sessionID: "session-456" });
        const result = await thunk(dispatch, getState);

        // Verify API was NOT called
        expect(QuizApiCalls.fetchQuizData).not.toHaveBeenCalled();
        
        // Verify cached data was returned
        expect(result.payload).toEqual(sampleQuizData);
      });

      it("should handle API errors", async () => {
        // Setup mock state without cached quiz
        getState.mockReturnValue({
          finalQuiz: {
            cachedQuizzes: {},
          },
        });

        // Setup API error
        const errorMessage = "Network error";
        QuizApiCalls.fetchQuizData.mockRejectedValue(new Error(errorMessage));

        // Call the thunk
        const thunk = fetchFinalQuiz({ courseID: "course-123", sessionID: "session-456" });
        const result = await thunk(dispatch, getState, { rejectWithValue: (value) => value });

        // Verify error handling
        expect(result).toBe(errorMessage);
      });
    });

    describe("submitFinalQuiz", () => {
      it("should submit quiz answers to the API", async () => {
        // Setup submission data
        const submitData = {
          sessionID: "session-456",
          courseID: "course-123",
          answers: [0, 1, 2],
        };

        // Setup API response
        const apiResponse = {
          responseBody: {
            marksObtained: 25,
            totalMarks: 30,
          },
        };
        QuizApiCalls.submitQuizData.mockResolvedValue(apiResponse);

        // Call the thunk
        const thunk = submitFinalQuiz(submitData);
        const result = await thunk(dispatch, getState);

        // Verify API was called with correct parameters
        expect(QuizApiCalls.submitQuizData).toHaveBeenCalledWith(
          submitData.sessionID,
          submitData.courseID,
          submitData.answers
        );
        
        // Verify the result
        expect(result.payload).toEqual(apiResponse);
      });

      it("should handle submission errors", async () => {
        // Setup submission data
        const submitData = {
          sessionID: "session-456",
          courseID: "course-123",
          answers: [0, 1, 2],
        };

        // Setup API error
        const errorMessage = "Submission failed";
        QuizApiCalls.submitQuizData.mockRejectedValue(new Error(errorMessage));

        // Call the thunk
        const thunk = submitFinalQuiz(submitData);
        const result = await thunk(dispatch, getState, { rejectWithValue: (value) => value });

        // Verify error handling
        expect(result).toBe(errorMessage);
      });
    });
  });

  // Test the extraReducers (thunk action handlers)
  describe("extraReducers", () => {
    describe("fetchFinalQuiz handling", () => {
      it("should handle fetchFinalQuiz.pending", () => {
        const action = { type: fetchFinalQuiz.pending.type };
        const state = finalQuizReducer(initialState, action);
        
        expect(state.finalIsLoading).toBe(true);
        expect(state.finalError).toBeNull();
      });

      it("should handle fetchFinalQuiz.fulfilled", () => {
        const action = {
          type: fetchFinalQuiz.fulfilled.type,
          payload: sampleQuizData,
          meta: {
            arg: {
              courseID: "course-123"
            }
          }
        };
        
        const state = finalQuizReducer(initialState, action);
        
        expect(state.finalIsLoading).toBe(false);
        expect(state.finalQuiz).toEqual(sampleQuizData);
        expect(state.cachedQuizzes["course-123"]).toEqual(sampleQuizData);
        expect(state.currentCourseID).toBe("course-123");
        expect(state.finalSelectedAnswers).toEqual([null, null, null]);
        expect(state.finalVisitedQuestions).toEqual([0]);
        expect(state.finalIsSubmitted).toBe(false);
      });

      it("should handle fetchFinalQuiz.rejected", () => {
        const errorMessage = "Failed to fetch quiz";
        const action = {
          type: fetchFinalQuiz.rejected.type,
          payload: errorMessage
        };
        
        const state = finalQuizReducer(initialState, action);
        
        expect(state.finalIsLoading).toBe(false);
        expect(state.finalError).toBe(errorMessage);
      });
    });

    describe("submitFinalQuiz handling", () => {
      it("should handle submitFinalQuiz.pending", () => {
        const action = { type: submitFinalQuiz.pending.type };
        const state = finalQuizReducer(initialState, action);
        
        expect(state.finalIsLoading).toBe(true);
        expect(state.finalError).toBeNull();
      });

      it("should handle submitFinalQuiz.fulfilled", () => {
        const action = {
          type: submitFinalQuiz.fulfilled.type,
          payload: {
            responseBody: {
              marksObtained: 25,
              totalMarks: 30
            }
          }
        };
        
        const state = finalQuizReducer(initialState, action);
        
        expect(state.finalIsLoading).toBe(false);
        expect(state.finalIsSubmitted).toBe(true);
        expect(state.finalSubmitSuccess).toBe(true);
        expect(state.finalScore).toBe(25);
      });

      it("should handle submitFinalQuiz.fulfilled without marks", () => {
        const action = {
          type: submitFinalQuiz.fulfilled.type,
          payload: {}  // No responseBody or marks
        };
        
        const state = finalQuizReducer(initialState, action);
        
        expect(state.finalIsLoading).toBe(false);
        expect(state.finalIsSubmitted).toBe(true);
        expect(state.finalSubmitSuccess).toBe(true);
        expect(state.finalScore).toBe(0); // Should remain unchanged
      });

      it("should handle submitFinalQuiz.rejected", () => {
        const errorMessage = "Failed to submit quiz";
        const action = {
          type: submitFinalQuiz.rejected.type,
          payload: errorMessage
        };
        
        const state = finalQuizReducer(initialState, action);
        
        expect(state.finalIsLoading).toBe(false);
        expect(state.finalError).toBe(errorMessage);
        expect(state.finalSubmitSuccess).toBe(false);
      });
    });
  });
});