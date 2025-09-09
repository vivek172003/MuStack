import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import questionsReducer, {
  fetchCoursesAndTopics,
  fetchQuestionsByCourse,
  addQuestions,
  updateQuestion,
  toggleQuestionStatus,
  setCurrentCourse,
  selectQuestionsByCourse,
  selectFilteredQuestions,
  selectMetadataLoaded,
  selectCourseQuestionsLoaded,
} from "../questionsSlice";
import axios from "axios";

// Mock axios
vi.mock("axios");

// Mock environment variables
vi.stubGlobal("import.meta", {
  env: {
    VITE_API_COURSES_AND_TOPICS: "https://api.example.com/courses-and-topics",
    VITE_API_QUESTION_TYPES: "https://api.example.com/question-types",
    VITE_API_QUESTIONS: "https://api.example.com/questions",
  },
});

// Sample Data
const sampleCourses = [
  { courseID: 1, courseName: "React Basics" },
  { courseID: 2, courseName: "Advanced Redux" },
];

const sampleTopics = [
  { topicID: 101, topicName: "Components", courseID: "1" },
  { topicID: 102, topicName: "Hooks", courseID: "1" },
  { topicID: 201, topicName: "State Management", courseID: "2" },
  { topicID: 202, topicName: "Async Actions", courseID: "2" },
];

const sampleQuestionTypes = [
  { questionTypeID: 1, questionTypeDescription: "Multiple Choice" },
  { questionTypeID: 2, questionTypeDescription: "True/False" },
];

const sampleQuestions = [
  {
    questionID: "1001",
    questionText: "What is React?",
    isActive: true,
    courseID: "1",
    topicID: "101",
    topicName: "Components",
    questionTypeID: "1",
    questionTypeDescription: "Multiple Choice",
    options: [
      {
        optionID: "1",
        optionContent: "A JavaScript library",
        isCorrect: true,
      },
      {
        optionID: "2",
        optionContent: "A programming language",
        isCorrect: false,
      },
    ],
    createdBy: "Admin",
    createdDate: "2023-01-01T00:00:00.000Z",
    updatedBy: "Admin",
    updatedDate: "2023-01-01T00:00:00.000Z",
  },
];

// Initial state for testing
const initialState = {
  courses: [],
  topics: [],
  questionTypes: [],
  questionsByCourse: {},
  loading: false,
  error: null,
  metadataLoaded: false,
  currentCourseID: null,
};

describe("questionsSlice", () => {
  beforeEach(() => {
    // Reset mocks before each test
    vi.resetAllMocks();
  });

  describe("reducers", () => {
    it("should return the initial state", () => {
      expect(questionsReducer(undefined, { type: undefined })).toEqual(initialState);
    });

    it("should handle setCurrentCourse", () => {
      const courseID = "1";
      const state = questionsReducer(initialState, setCurrentCourse(courseID));
      expect(state.currentCourseID).toBe(courseID);
    });
  });

  describe("fetchCoursesAndTopics thunk", () => {
    it("should fetch courses and topics when metadata is not loaded", async () => {
      // Mock API responses
      const coursesResponse = {
        data: {
          responseBody: [
            {
              courseID: 1,
              courseName: "React Basics",
              topics: [
                { topicID: 101, topicName: "Components" },
                { topicID: 102, topicName: "Hooks" },
              ],
            },
            {
              courseID: 2,
              courseName: "Advanced Redux",
              topics: [
                { topicID: 201, topicName: "State Management" },
                { topicID: 202, topicName: "Async Actions" },
              ],
            },
          ],
        },
      };

      const questionTypesResponse = {
        data: [
          { questionTypeID: 1, questionTypeDescription: "Multiple Choice" },
          { questionTypeID: 2, questionTypeDescription: "True/False" },
        ],
      };

      axios.get.mockImplementation((url) => {
        if (url.includes("courses-and-topics")) {
          return Promise.resolve(coursesResponse);
        } else {
          return Promise.resolve(questionTypesResponse);
        }
      });

      // Mock getState and dispatch
      const getState = vi.fn().mockReturnValue({
        questions: {
          metadataLoaded: false,
        },
        auth: {
          user: {
            sessionID: "fake-session-id",
          },
        },
      });

      const dispatch = vi.fn();
      const thunk = fetchCoursesAndTopics();
      const result = await thunk(dispatch, getState);

      // Check that API calls were made
      expect(axios.get).toHaveBeenCalledTimes(2);
      
      // Verify that the thunk returned expected data
      expect(result.payload).toEqual({
        courses: [
          { courseID: "1", courseName: "React Basics" },
          { courseID: "2", courseName: "Advanced Redux" },
        ],
        topics: [
          { topicID: "101", topicName: "Components", courseID: "1" },
          { topicID: "102", topicName: "Hooks", courseID: "1" },
          { topicID: "201", topicName: "State Management", courseID: "2" },
          { topicID: "202", topicName: "Async Actions", courseID: "2" },
        ],
        questionTypes: [
          { questionTypeID: "1", questionTypeDescription: "Multiple Choice" },
          { questionTypeID: "2", questionTypeDescription: "True/False" },
        ],
      });
    });

    it("should not fetch and return existing data when metadata is already loaded", async () => {
      // Mock getState with existing data
      const getState = vi.fn().mockReturnValue({
        questions: {
          metadataLoaded: true,
          courses: sampleCourses,
          topics: sampleTopics,
          questionTypes: sampleQuestionTypes,
        },
        auth: {
          user: {
            sessionID: "fake-session-id",
          },
        },
      });

      const dispatch = vi.fn();
      const thunk = fetchCoursesAndTopics();
      const result = await thunk(dispatch, getState);

      // Check that no API calls were made
      expect(axios.get).not.toHaveBeenCalled();
      
      // Verify cached data was returned
      expect(result.payload).toEqual({
        courses: sampleCourses,
        topics: sampleTopics,
        questionTypes: sampleQuestionTypes,
      });
    });

    it("should handle alternative API response format (direct array)", async () => {
      // Mock API responses without responseBody wrapper
      const coursesResponse = {
        data: [
          { courseID: 1, courseName: "React Basics" },
          { courseID: 2, courseName: "Advanced Redux" },
        ],
      };

      const questionTypesResponse = {
        data: [
          { questionTypeID: 1, questionTypeDescription: "Multiple Choice" },
          { questionTypeID: 2, questionTypeDescription: "True/False" },
        ],
      };

      axios.get.mockImplementation((url) => {
        if (url.includes("courses-and-topics")) {
          return Promise.resolve(coursesResponse);
        } else {
          return Promise.resolve(questionTypesResponse);
        }
      });

      // Mock getState and dispatch
      const getState = vi.fn().mockReturnValue({
        questions: {
          metadataLoaded: false,
        },
        auth: {
          user: {
            sessionID: "fake-session-id",
          },
        },
      });

      const dispatch = vi.fn();
      const thunk = fetchCoursesAndTopics();
      const result = await thunk(dispatch, getState);

      // Verify transformed data format
      expect(result.payload.courses).toEqual([
        { courseID: "1", courseName: "React Basics" },
        { courseID: "2", courseName: "Advanced Redux" },
      ]);
    });

    it("should handle error case", async () => {
      // Mock API error
      const errorMessage = "Network Error";
      axios.get.mockRejectedValue(new Error(errorMessage));

      // Mock getState and dispatch
      const getState = vi.fn().mockReturnValue({
        questions: {
          metadataLoaded: false,
        },
        auth: {
          user: {
            sessionID: "fake-session-id",
          },
        },
      });

      const dispatch = vi.fn();
      const thunk = fetchCoursesAndTopics();
      const result = await thunk(dispatch, getState, { rejectWithValue: vi.fn((v) => v) });

      // Check that API call was attempted
      expect(axios.get).toHaveBeenCalledTimes(1);
      
      // Verify error payload
      expect(result.payload).toBe(errorMessage);
    });

    it("should reject when no session ID is available", async () => {
      // Mock getState without session ID
      const getState = vi.fn().mockReturnValue({
        questions: {
          metadataLoaded: false,
        },
        auth: {
          user: null,
        },
      });

      const dispatch = vi.fn();
      const thunk = fetchCoursesAndTopics();
      const rejectWithValue = vi.fn((v) => v);
      const result = await thunk(dispatch, getState, { rejectWithValue });

      // Check that no API calls were made
      expect(axios.get).not.toHaveBeenCalled();
      
      // Verify error message
      expect(result.payload).toBe("No session ID available");
    });
  });

  describe("fetchQuestionsByCourse thunk", () => {
    it("should fetch questions for a course when not already loaded", async () => {
      // Mock API response
      const questionsResponse = {
        data: [
          {
            questionTypeID: 1,
            questionTypeDescription: "Multiple Choice",
            topics: [
              {
                topicID: 101,
                topicName: "Components",
                questions: [
                  {
                    questionID: 1001,
                    questionText: "What is React?",
                    isActive: true,
                    options: [
                      {
                        optionID: 1,
                        optionContent: "A JavaScript library",
                        isCorrect: true,
                      },
                      {
                        optionID: 2,
                        optionContent: "A programming language",
                        isCorrect: false,
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      };

      axios.get.mockResolvedValue(questionsResponse);

      // Mock getState
      const getState = vi.fn().mockReturnValue({
        questions: {
          questionsByCourse: {},
        },
        auth: {
          user: {
            sessionID: "fake-session-id",
          },
        },
      });

      const courseID = "1";
      const dispatch = vi.fn();
      const thunk = fetchQuestionsByCourse(courseID);
      const result = await thunk(dispatch, getState);

      // Check API call was made
      expect(axios.get).toHaveBeenCalledWith(
        "https://api.example.com/questions?courseID=1",
        expect.any(Object)
      );

      // Verify flattened questions structure
      expect(result.payload.questions.length).toBe(1);
      expect(result.payload.questions[0]).toMatchObject({
        questionID: 1001,
        questionText: "What is React?",
        questionTypeID: 1,
        questionTypeDescription: "Multiple Choice",
        topicID: 101,
        topicName: "Components",
        courseID: "1",
      });
      expect(result.payload.fromCache).toBe(false);
    });

    it("should use cached questions when already loaded", async () => {
      // Mock getState with existing questions
      const getState = vi.fn().mockReturnValue({
        questions: {
          questionsByCourse: {
            "1": sampleQuestions,
          },
        },
        auth: {
          user: {
            sessionID: "fake-session-id",
          },
        },
      });

      const courseID = "1";
      const dispatch = vi.fn();
      const thunk = fetchQuestionsByCourse(courseID);
      const result = await thunk(dispatch, getState);

      // Check no API call was made
      expect(axios.get).not.toHaveBeenCalled();
      
      // Verify cached data was returned
      expect(result.payload.questions).toEqual(sampleQuestions);
      expect(result.payload.fromCache).toBe(true);
    });

    it("should reject when no session ID is available", async () => {
      const getState = vi.fn().mockReturnValue({
        questions: {
          questionsByCourse: {},
        },
        auth: {
          user: null,
        },
      });

      const courseID = "1";
      const dispatch = vi.fn();
      const thunk = fetchQuestionsByCourse(courseID);
      const rejectWithValue = vi.fn((v) => v);
      const result = await thunk(dispatch, getState, { rejectWithValue });

      expect(result.payload).toBe("No session ID available");
    });

    it("should reject when no course ID is provided", async () => {
      const getState = vi.fn().mockReturnValue({
        questions: {
          questionsByCourse: {},
        },
        auth: {
          user: {
            sessionID: "fake-session-id",
          },
        },
      });

      const courseID = null; // Missing course ID
      const dispatch = vi.fn();
      const thunk = fetchQuestionsByCourse(courseID);
      const rejectWithValue = vi.fn((v) => v);
      const result = await thunk(dispatch, getState, { rejectWithValue });

      expect(result.payload).toBe("No course ID provided");
    });

    it("should handle errors from the API", async () => {
      axios.get.mockRejectedValue(new Error("API Error"));

      const getState = vi.fn().mockReturnValue({
        questions: {
          questionsByCourse: {},
        },
        auth: {
          user: {
            sessionID: "fake-session-id",
          },
        },
      });

      const courseID = "1";
      const dispatch = vi.fn();
      const thunk = fetchQuestionsByCourse(courseID);
      const rejectWithValue = vi.fn((v) => v);
      const result = await thunk(dispatch, getState, { rejectWithValue });

      expect(result.payload).toBe("API Error");
    });
  });

  describe("addQuestions thunk", () => {
    const sampleNewQuestion = {
      courseID: "1",
      topic: "101",
      questionText: "What is Redux?",
      questionType: "1",
      options: [
        { optionContent: "State management library", isCorrect: true },
        { optionContent: "UI framework", isCorrect: false },
      ],
    };

    it("should add a single question", async () => {
      // Mock API response
      axios.post.mockResolvedValue({
        data: {
          message: "Question added successfully",
          questionIDs: [2001],
        },
      });

      // Mock getState
      const getState = vi.fn().mockReturnValue({
        questions: {
          topics: sampleTopics,
          questionTypes: sampleQuestionTypes,
          questionsByCourse: {
            "1": [...sampleQuestions],
          },
        },
        auth: {
          user: {
            sessionID: "fake-session-id",
            userID: "user123",
            employeeName: "Test User",
          },
        },
      });

      const dispatch = vi.fn();
      const thunk = addQuestions([sampleNewQuestion]);
      const result = await thunk(dispatch, getState);

      // Check API call
      expect(axios.post).toHaveBeenCalledWith(
        "https://api.example.com/questions",
        expect.objectContaining({
          question: expect.any(Object),
          options: expect.any(Array),
          questionTypeMappings: expect.any(Array),
        }),
        expect.any(Object)
      );

      // Verify added questions in payload
      expect(result.payload.newQuestions.length).toBe(1);
      expect(result.payload.newQuestions[0].questionID).toBe("2001");
      expect(result.payload.newQuestions[0].questionText).toBe("What is Redux?");
      expect(result.payload.courseID).toBe("1");
    });

    it("should add multiple questions", async () => {
      // Sample questions
      const multipleQuestions = [
        sampleNewQuestion,
        {
          ...sampleNewQuestion,
          questionText: "What is Context API?",
        },
      ];

      // Mock API response
      axios.post.mockResolvedValue({
        data: {
          message: "Questions added successfully",
          questionIDs: [2001, 2002],
        },
      });

      // Mock getState
      const getState = vi.fn().mockReturnValue({
        questions: {
          topics: sampleTopics,
          questionTypes: sampleQuestionTypes,
          questionsByCourse: {
            "1": [...sampleQuestions],
          },
        },
        auth: {
          user: {
            sessionID: "fake-session-id",
            userID: "user123",
            employeeName: "Test User",
          },
        },
      });

      const dispatch = vi.fn();
      const thunk = addQuestions(multipleQuestions);
      const result = await thunk(dispatch, getState);

      // Check API call format for multiple questions
      expect(axios.post).toHaveBeenCalledWith(
        "https://api.example.com/questions",
        expect.objectContaining({
          questions: expect.arrayContaining([
            expect.objectContaining({
              question: expect.any(Object),
              options: expect.any(Array),
              questionTypeMappings: expect.any(Array),
            }),
          ]),
        }),
        expect.any(Object)
      );

      // Verify both questions were added
      expect(result.payload.newQuestions.length).toBe(2);
      expect(result.payload.newQuestions[0].questionID).toBe("2001");
      expect(result.payload.newQuestions[1].questionID).toBe("2002");
    });

    it("should handle response with missing questionIDs", async () => {
      // Mock API response without questionIDs
      axios.post.mockResolvedValue({
        data: {
          message: "Question added successfully",
          // questionIDs missing
        },
      });

      // Mock date for testing temp IDs
      const originalDate = Date.now;
      const mockDate = 1647270000000; // Fixed timestamp for testing
      global.Date.now = vi.fn(() => mockDate);

      // Mock getState
      const getState = vi.fn().mockReturnValue({
        questions: {
          topics: sampleTopics,
          questionTypes: sampleQuestionTypes,
          questionsByCourse: {},
        },
        auth: {
          user: {
            sessionID: "fake-session-id",
            userID: "user123",
            employeeName: "Test User",
          },
        },
      });

      const dispatch = vi.fn();
      const thunk = addQuestions([sampleNewQuestion]);
      const result = await thunk(dispatch, getState);

      // Verify temp IDs were generated
      expect(result.payload.newQuestions[0].questionID).toBe(`temp_${mockDate}_0`);
      
      // Restore Date.now
      global.Date.now = originalDate;
    });

    it("should reject when no session ID is available", async () => {
      const getState = vi.fn().mockReturnValue({
        questions: {
          topics: sampleTopics,
          questionTypes: sampleQuestionTypes,
        },
        auth: {
          user: null,
        },
      });

      const dispatch = vi.fn();
      const thunk = addQuestions([sampleNewQuestion]);
      const rejectWithValue = vi.fn((v) => v);
      const result = await thunk(dispatch, getState, { rejectWithValue });

      expect(result.payload).toBe("No session ID available");
    });

    it("should reject when no questions are provided", async () => {
      const getState = vi.fn().mockReturnValue({
        questions: {
          topics: sampleTopics,
          questionTypes: sampleQuestionTypes,
        },
        auth: {
          user: {
            sessionID: "fake-session-id",
          },
        },
      });

      const dispatch = vi.fn();
      const thunk = addQuestions([]);
      const rejectWithValue = vi.fn((v) => v);
      const result = await thunk(dispatch, getState, { rejectWithValue });

      expect(result.payload).toBe("No questions to submit");
    });

    it("should handle API errors", async () => {
      axios.post.mockRejectedValue(new Error("API Error"));

      const getState = vi.fn().mockReturnValue({
        questions: {
          topics: sampleTopics,
          questionTypes: sampleQuestionTypes,
        },
        auth: {
          user: {
            sessionID: "fake-session-id",
            userID: "user123",
            employeeName: "Test User",
          },
        },
      });

      const dispatch = vi.fn();
      const thunk = addQuestions([sampleNewQuestion]);
      const rejectWithValue = vi.fn((v) => v);
      const result = await thunk(dispatch, getState, { rejectWithValue });

      expect(result.payload).toBe("API Error");
    });
  });

  describe("updateQuestion thunk", () => {
    const updatedQuestionData = {
      question: {
        questionID: "1001",
        courseID: "1",
        topicID: "101",
        questionTypeID: "1",
        questionText: "Updated React question?",
        isActive: true,
      },
      options: [
        {
          optionID: "1",
          optionContent: "Updated option 1",
          isCorrect: true,
        },
        {
          optionID: "2",
          optionContent: "Updated option 2",
          isCorrect: false,
        },
      ],
    };

    // Setup initial state with questions
    const stateWithQuestions = {
      questions: {
        courses: sampleCourses,
        topics: sampleTopics,
        questionTypes: sampleQuestionTypes,
        questionsByCourse: {
          "1": [sampleQuestions[0]],
        },
      },
      auth: {
        user: {
          sessionID: "fake-session-id",
          userID: "user123",
          employeeName: "Test User",
        },
      },
    };

    it("should update a question without changing course", async () => {
      // Mock API response
      axios.put.mockResolvedValue({ data: { message: "Question updated successfully" } });

      // Mock getState
      const getState = vi.fn().mockReturnValue(stateWithQuestions);

      const dispatch = vi.fn();
      const thunk = updateQuestion(updatedQuestionData);
      const result = await thunk(dispatch, getState);

      // Check API call
      expect(axios.put).toHaveBeenCalledWith(
        "https://api.example.com/questions",
        expect.objectContaining({
          questionID: 1001,
          courseID: 1,
          topicID: 101,
          question: expect.any(Object),
          options: expect.any(Array),
          questionTypeMappings: expect.any(Array),
        }),
        expect.any(Object)
      );

      // Verify update details
      expect(result.payload.questionID).toBe(1001);
      expect(result.payload.oldCourseID).toBe(1);
      expect(result.payload.newCourseID).toBe(1);
      expect(result.payload.courseChanged).toBe(false);
      expect(result.payload.updatedData.questionText).toBe("Updated React question?");
    });

    it("should update a question and change its course", async () => {
      // Modified question data to change course
      const courseChangingQuestionData = {
        ...updatedQuestionData,
        question: {
          ...updatedQuestionData.question,
          courseID: "2", // Changed from 1 to 2
        },
      };

      // Mock API response
      axios.put.mockResolvedValue({ data: { message: "Question updated successfully" } });

      // Mock getState with both courses loaded
      const stateWithBothCourses = {
        ...stateWithQuestions,
        questions: {
          ...stateWithQuestions.questions,
          questionsByCourse: {
            "1": [sampleQuestions[0]],
            "2": [],
          },
        },
      };

      const getState = vi.fn().mockReturnValue(stateWithBothCourses);

      const dispatch = vi.fn();
      const thunk = updateQuestion(courseChangingQuestionData);
      const result = await thunk(dispatch, getState);

      // Verify course change flags
      expect(result.payload.oldCourseID).toBe(1);
      expect(result.payload.newCourseID).toBe(2);
      expect(result.payload.courseChanged).toBe(true);
    });

    it("should reject when original question cannot be found", async () => {
      // Question data with nonexistent ID
      const nonexistentQuestionData = {
        ...updatedQuestionData,
        question: {
          ...updatedQuestionData.question,
          questionID: "9999", // ID doesn't exist
        },
      };

      const getState = vi.fn().mockReturnValue(stateWithQuestions);

      const dispatch = vi.fn();
      const thunk = updateQuestion(nonexistentQuestionData);
      const rejectWithValue = vi.fn((v) => v);
      const result = await thunk(dispatch, getState, { rejectWithValue });

      expect(result.payload).toBe("Original question not found");
    });

    it("should handle API errors", async () => {
      axios.put.mockRejectedValue(new Error("API Error"));

      const getState = vi.fn().mockReturnValue(stateWithQuestions);

      const dispatch = vi.fn();
      const thunk = updateQuestion(updatedQuestionData);
      const rejectWithValue = vi.fn((v) => v);
      const result = await thunk(dispatch, getState, { rejectWithValue });

      expect(result.payload).toBe("API Error");
    });

    it("should reject with invalid topic ID", async () => {
      // Question data with invalid topic ID
      const invalidTopicQuestionData = {
        ...updatedQuestionData,
        question: {
          ...updatedQuestionData.question,
          topicID: "invalid", // Not a number
        },
      };

      const getState = vi.fn().mockReturnValue(stateWithQuestions);

      const dispatch = vi.fn();
      const thunk = updateQuestion(invalidTopicQuestionData);
      const rejectWithValue = vi.fn((v) => v);
      const result = await thunk(dispatch, getState, { rejectWithValue });

      expect(result.payload).toBe("Invalid topic ID provided");
    });

    it("should reject with invalid course ID", async () => {
      // Question data with nonexistent course ID
      const invalidCourseQuestionData = {
        ...updatedQuestionData,
        question: {
          ...updatedQuestionData.question,
          courseID: "999", // Course doesn't exist
        },
      };

      const getState = vi.fn().mockReturnValue(stateWithQuestions);

      const dispatch = vi.fn();
      const thunk = updateQuestion(invalidCourseQuestionData);
      const rejectWithValue = vi.fn((v) => v);
      const result = await thunk(dispatch, getState, { rejectWithValue });

      expect(result.payload).toBe("Invalid course ID provided");
    });
  });

  describe("toggleQuestionStatus thunk", () => {
    it("should toggle a question's active status", async () => {
      // Initial state with question
      const initialStateWithQuestion = {
        ...initialState,
        questionsByCourse: {
          "1": [
            {
              ...sampleQuestions[0],
              isActive: true,
            },
          ],
        },
      };

      // Mock API response
      axios.patch.mockResolvedValue({ data: { message: "Status updated successfully" } });

      // Mock getState
      const getState = vi.fn().mockReturnValue({
        questions: initialStateWithQuestion,
        auth: {
          user: {
            sessionID: "fake-session-id",
            userID: "user123",
            employeeName: "Test User",
          },
        },
      });

      const toggleData = {
        questionID: "1001",
        currentStatus: true,
        courseID: "1",
        comment: "Deactivating for review",
      };

      const dispatch = vi.fn();
      const thunk = toggleQuestionStatus(toggleData);
      const result = await thunk(dispatch, getState);

      // Check API call
      expect(axios.patch).toHaveBeenCalledWith(
        "https://api.example.com/questions",
        expect.objectContaining({
          questionID: "1001",
          isActive: false,
          updatedBy: "user123",
          comments: "Deactivating for review",
        }),
        expect.any(Object)
      );

      // Verify result
      expect(result.payload.questionID).toBe("1001");
      expect(result.payload.newStatus).toBe(false);
      expect(result.payload.comment).toBe("Deactivating for review");
    });

    it("should handle missing comment field", async () => {
        // Mock API response
        axios.patch.mockResolvedValue({ data: { message: "Status updated successfully" } });
  
        // Mock getState
        const getState = vi.fn().mockReturnValue({
          questions: {
            ...initialState,
            questionsByCourse: {
              "1": [sampleQuestions[0]],
            },
          },
          auth: {
            user: {
              sessionID: "fake-session-id",
              userID: "user123",
              employeeName: "Test User",
            },
          },
        });
  
        const toggleData = {
          questionID: "1001",
          currentStatus: true,
          courseID: "1",
          // No comment provided
        };
  
        const dispatch = vi.fn();
        const thunk = toggleQuestionStatus(toggleData);
        const result = await thunk(dispatch, getState);
  
        // Check API call with empty comment
        expect(axios.patch).toHaveBeenCalledWith(
          "https://api.example.com/questions",
          expect.objectContaining({
            questionID: "1001",
            isActive: false,
            updatedBy: "user123",
            comments: "", // Should default to empty string
          }),
          expect.any(Object)
        );
  
        expect(result.payload.comment).toBe("");
      });
  
      it("should reject when question is not found", async () => {
        // Mock getState with different question ID
        const getState = vi.fn().mockReturnValue({
          questions: {
            ...initialState,
            questionsByCourse: {
              "1": [
                {
                  ...sampleQuestions[0],
                  questionID: "9999", // Different ID
                },
              ],
            },
          },
          auth: {
            user: {
              sessionID: "fake-session-id",
              userID: "user123",
              employeeName: "Test User",
            },
          },
        });
  
        const toggleData = {
          questionID: "1001", // This ID doesn't exist in state
          currentStatus: true,
          courseID: "1",
        };
  
        const dispatch = vi.fn();
        const thunk = toggleQuestionStatus(toggleData);
        const rejectWithValue = vi.fn((v) => v);
        const result = await thunk(dispatch, getState, { rejectWithValue });
  
        expect(result.payload).toBe("Question not found");
      });
  
      it("should handle API errors", async () => {
        // Mock API error
        axios.patch.mockRejectedValue(new Error("API Error"));
  
        // Mock getState
        const getState = vi.fn().mockReturnValue({
          questions: {
            ...initialState,
            questionsByCourse: {
              "1": [sampleQuestions[0]],
            },
          },
          auth: {
            user: {
              sessionID: "fake-session-id",
              userID: "user123",
              employeeName: "Test User",
            },
          },
        });
  
        const toggleData = {
          questionID: "1001",
          currentStatus: true,
          courseID: "1",
        };
  
        const dispatch = vi.fn();
        const thunk = toggleQuestionStatus(toggleData);
        const rejectWithValue = vi.fn((v) => v);
        const result = await thunk(dispatch, getState, { rejectWithValue });
  
        expect(result.payload).toBe("API Error");
      });
  
      it("should reject when no session ID is available", async () => {
        // Mock getState without session ID
        const getState = vi.fn().mockReturnValue({
          questions: {
            ...initialState,
            questionsByCourse: {
              "1": [sampleQuestions[0]],
            },
          },
          auth: {
            user: null, // No user/session
          },
        });
  
        const toggleData = {
          questionID: "1001",
          currentStatus: true,
          courseID: "1",
        };
  
        const dispatch = vi.fn();
        const thunk = toggleQuestionStatus(toggleData);
        const rejectWithValue = vi.fn((v) => v);
        const result = await thunk(dispatch, getState, { rejectWithValue });
  
        expect(result.payload).toBe("No session ID available");
      });
    });
  
    describe("selectors", () => {
      describe("selectQuestionsByCourse", () => {
        it("should return all questions for a course", () => {
          const state = {
            questions: {
              ...initialState,
              questionsByCourse: {
                "1": [sampleQuestions[0]],
                "2": [],
              },
            },
          };
  
          const result = selectQuestionsByCourse(state, "1");
          expect(result).toEqual([sampleQuestions[0]]);
        });
  
        it("should return empty array when course has no questions", () => {
          const state = {
            questions: {
              ...initialState,
              questionsByCourse: {
                "1": [sampleQuestions[0]],
                "2": [],
              },
            },
          };
  
          const result = selectQuestionsByCourse(state, "2");
          expect(result).toEqual([]);
        });
  
        it("should return empty array when course not found", () => {
          const state = {
            questions: {
              ...initialState,
              questionsByCourse: {
                "1": [sampleQuestions[0]],
              },
            },
          };
  
          const result = selectQuestionsByCourse(state, "999");
          expect(result).toEqual([]);
        });
      });
  
      describe("selectFilteredQuestions", () => {
        const stateWithMultipleQuestions = {
          questions: {
            ...initialState,
            questionsByCourse: {
              "1": [
                {
                  ...sampleQuestions[0],
                  questionID: "1001",
                  questionText: "What is React?",
                  isActive: true,
                  topicID: "101",
                  topicName: "Components",
                  questionTypeID: "1",
                },
                {
                  ...sampleQuestions[0],
                  questionID: "1002",
                  questionText: "What are Hooks?",
                  isActive: false,
                  topicID: "102",
                  topicName: "Hooks",
                  questionTypeID: "1",
                },
                {
                  ...sampleQuestions[0],
                  questionID: "1003",
                  questionText: "Is React declarative?",
                  isActive: true,
                  topicID: "101",
                  topicName: "Components",
                  questionTypeID: "2",
                },
              ],
            },
          },
        };
  
        it("should filter questions by status", () => {
          const filter = {
            courseID: "1",
            status: "active",
          };
  
          const result = selectFilteredQuestions(stateWithMultipleQuestions, filter);
          expect(result.length).toBe(2);
          expect(result.every(q => q.isActive)).toBe(true);
        });
  
        it("should filter questions by topic", () => {
          const filter = {
            courseID: "1",
            topicID: "101",
          };
  
          const result = selectFilteredQuestions(stateWithMultipleQuestions, filter);
          expect(result.length).toBe(2);
          expect(result.every(q => q.topicID === "101")).toBe(true);
        });
  
        it("should filter questions by question type", () => {
          const filter = {
            courseID: "1",
            questionTypeID: "2",
          };
  
          const result = selectFilteredQuestions(stateWithMultipleQuestions, filter);
          expect(result.length).toBe(1);
          expect(result[0].questionTypeID).toBe("2");
        });
  
        it("should filter questions by search text", () => {
          const filter = {
            courseID: "1",
            searchText: "hooks",
          };
  
          const result = selectFilteredQuestions(stateWithMultipleQuestions, filter);
          expect(result.length).toBe(1);
          expect(result[0].questionID).toBe("1002");
        });
  
        it("should combine multiple filters", () => {
          const filter = {
            courseID: "1",
            status: "active",
            topicID: "101",
          };
  
          const result = selectFilteredQuestions(stateWithMultipleQuestions, filter);
          expect(result.length).toBe(2);
          expect(result.every(q => q.isActive && q.topicID === "101")).toBe(true);
        });
  
        it("should handle empty course ID", () => {
          const filter = {
            courseID: "",
            status: "active",
          };
  
          const result = selectFilteredQuestions(stateWithMultipleQuestions, filter);
          expect(result).toEqual([]);
        });
  
        it("should handle empty filters", () => {
          const filter = {
            courseID: "1",
          };
  
          const result = selectFilteredQuestions(stateWithMultipleQuestions, filter);
          expect(result.length).toBe(3); // All questions for course 1
        });
      });
  
      describe("selectMetadataLoaded", () => {
        it("should return metadataLoaded state", () => {
          const state = {
            questions: {
              ...initialState,
              metadataLoaded: true,
            },
          };
  
          const result = selectMetadataLoaded(state);
          expect(result).toBe(true);
        });
      });
  
      describe("selectCourseQuestionsLoaded", () => {
        it("should return true when questions for course are loaded", () => {
          const state = {
            questions: {
              ...initialState,
              questionsByCourse: {
                "1": [sampleQuestions[0]],
              },
            },
          };
  
          const result = selectCourseQuestionsLoaded(state, "1");
          expect(result).toBe(true);
        });
  
        it("should return false when questions for course are not loaded", () => {
          const state = {
            questions: {
              ...initialState,
              questionsByCourse: {
                "2": [sampleQuestions[0]],
              },
            },
          };
  
          const result = selectCourseQuestionsLoaded(state, "1");
          expect(result).toBe(false);
        });
  
        it("should return false for empty course ID", () => {
          const state = {
            questions: {
              ...initialState,
              questionsByCourse: {
                "1": [sampleQuestions[0]],
              },
            },
          };
  
          const result = selectCourseQuestionsLoaded(state, "");
          expect(result).toBe(false);
        });
      });
    });
  
    describe("reduced state and action handling", () => {
      it("should handle fetchCoursesAndTopics.pending", () => {
        const action = { type: fetchCoursesAndTopics.pending.type };
        const state = questionsReducer(initialState, action);
        expect(state.loading).toBe(true);
        expect(state.error).toBe(null);
      });
  
      it("should handle fetchCoursesAndTopics.fulfilled", () => {
        const payload = {
          courses: sampleCourses,
          topics: sampleTopics,
          questionTypes: sampleQuestionTypes,
        };
        const action = { type: fetchCoursesAndTopics.fulfilled.type, payload };
        const state = questionsReducer(initialState, action);
        
        expect(state.loading).toBe(false);
        expect(state.error).toBe(null);
        expect(state.courses).toEqual(sampleCourses);
        expect(state.topics).toEqual(sampleTopics);
        expect(state.questionTypes).toEqual(sampleQuestionTypes);
        expect(state.metadataLoaded).toBe(true);
      });
  
      it("should handle fetchCoursesAndTopics.rejected", () => {
        const error = "API Error";
        const action = { type: fetchCoursesAndTopics.rejected.type, payload: error };
        const state = questionsReducer(initialState, action);
        
        expect(state.loading).toBe(false);
        expect(state.error).toBe(error);
      });
  
      it("should handle fetchQuestionsByCourse.fulfilled", () => {
        const payload = {
          questions: sampleQuestions,
          courseID: "1",
          fromCache: false,
        };
        const action = { type: fetchQuestionsByCourse.fulfilled.type, payload };
        const state = questionsReducer(initialState, action);
        
        expect(state.questionsByCourse["1"]).toEqual(sampleQuestions);
      });
  
      it("should handle addQuestions.fulfilled", () => {
        const newQuestion = {
          ...sampleQuestions[0],
          questionID: "2001",
          questionText: "New question",
        };
        
        const initialStateWithQuestions = {
          ...initialState,
          questionsByCourse: { "1": [...sampleQuestions] },
        };
        
        const payload = {
          newQuestions: [newQuestion],
          courseID: "1",
        };
        
        const action = { type: addQuestions.fulfilled.type, payload };
        const state = questionsReducer(initialStateWithQuestions, action);
        
        expect(state.questionsByCourse["1"].length).toBe(2);
        expect(state.questionsByCourse["1"][1]).toEqual(newQuestion);
      });
  
      it("should handle updateQuestion.fulfilled when course doesn't change", () => {
        const updatedQuestion = {
          ...sampleQuestions[0],
          questionText: "Updated question",
        };
        
        const initialStateWithQuestions = {
          ...initialState,
          questionsByCourse: { "1": [...sampleQuestions] },
        };
        
        const payload = {
          questionID: 1001,
          updatedData: updatedQuestion,
          oldCourseID: 1,
          newCourseID: 1,
          courseChanged: false,
        };
        
        const action = { type: updateQuestion.fulfilled.type, payload };
        const state = questionsReducer(initialStateWithQuestions, action);
        
        expect(state.questionsByCourse["1"][0].questionText).toBe("What is React?");
      });
  
      it("should handle updateQuestion.fulfilled when course changes", () => {
        const updatedQuestion = {
          ...sampleQuestions[0],
          questionText: "Updated question",
          courseID: "2",
        };
        
        const initialStateWithQuestions = {
          ...initialState,
          questionsByCourse: { 
            "1": [...sampleQuestions],
            "2": [],
          },
        };
        
        const payload = {
          questionID: 1001,
          updatedData: updatedQuestion,
          oldCourseID: 1,
          newCourseID: 2,
          courseChanged: true,
        };
        
        const action = { type: updateQuestion.fulfilled.type, payload };
        const state = questionsReducer(initialStateWithQuestions, action);
        
        // Should be removed from course 1
        expect(state.questionsByCourse["1"].length).toBe(0);
        // Should be added to course 2
        expect(state.questionsByCourse["2"].length).toBe(1);
        expect(state.questionsByCourse["2"][0].questionText).toBe("Updated question");
      });
  
      it("should handle toggleQuestionStatus.fulfilled", () => {
        const initialStateWithActiveQuestion = {
          ...initialState,
          questionsByCourse: { 
            "1": [{...sampleQuestions[0], isActive: true}],
          },
        };
        
        const payload = {
          questionID: "1001",
          courseID: "1",
          newStatus: false,
        };
        
        const action = { type: toggleQuestionStatus.fulfilled.type, payload };
        const state = questionsReducer(initialStateWithActiveQuestion, action);
        
        expect(state.questionsByCourse["1"][0].isActive).toBe(false);
      });
    });
  });