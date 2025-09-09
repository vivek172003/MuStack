import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

// Async thunk for fetching courses and topics (only if not already loaded)
export const fetchCoursesAndTopics = createAsyncThunk(
  "questions/fetchCoursesAndTopics",
  async (_, { rejectWithValue, getState }) => {
    try {
      const state = getState();
      const { courses, topics, questionTypes, metadataLoaded } =
        state.questions;
      const sessionID = state.auth.user?.sessionID;

      // If metadata is already loaded, don't fetch again
      if (metadataLoaded) {
        return { courses, topics, questionTypes };
      }

      if (!sessionID) {
        return rejectWithValue("No session ID available");
      }

      const authHeaders = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionID}`,
      };

      const [coursesRes, questionTypesRes] = await Promise.all([
        axios.get(`${import.meta.env.VITE_API_COURSES_AND_TOPICS}`, {
          headers: authHeaders,
        }),
        axios.get(`${import.meta.env.VITE_API_QUESTION_TYPES}`, {
          headers: authHeaders,
        }),
      ]);

      // Process courses data
      let coursesData = [];
      let topicsData = [];

      if (coursesRes.data?.responseBody) {
        coursesData = coursesRes.data.responseBody.map((course) => ({
          courseID: String(course.courseID),
          courseName: course.courseName,
        }));

        // Extract all topics from courses
        coursesRes.data.responseBody.forEach((course) => {
          if (course.topics && Array.isArray(course.topics)) {
            course.topics.forEach((topic) => {
              topicsData.push({
                topicID: String(topic.topicID),
                topicName: topic.topicName,
                courseID: String(course.courseID),
              });
            });
          }
        });
      } else if (Array.isArray(coursesRes.data)) {
        coursesData = coursesRes.data.map((course) => ({
          courseID: String(course.courseID),
          courseName: course.courseName,
        }));
      }

      // Process question types
      let questionTypesData = [];
      if (Array.isArray(questionTypesRes.data)) {
        questionTypesData = questionTypesRes.data.map((type) => ({
          questionTypeID: String(type.questionTypeID),
          questionTypeDescription: type.questionTypeDescription,
        }));
      }

      return {
        courses: coursesData,
        topics: topicsData,
        questionTypes: questionTypesData,
      };
    } catch (error) {
      return rejectWithValue(error.message || "Failed to fetch initial data");
    }
  }
);

// Async thunk for fetching questions by course ID (only if not already loaded)
export const fetchQuestionsByCourse = createAsyncThunk(
  "questions/fetchQuestionsByCourse",
  async (courseID, { rejectWithValue, getState }) => {
    try {
      const state = getState();
      const questionsByCourse = state.questions.questionsByCourse;
      const sessionID = state.auth.user?.sessionID;

      // Check if we already have questions for this course
      if (
        questionsByCourse[courseID] &&
        questionsByCourse[courseID].length > 0
      ) {
        return {
          courseID,
          questions: questionsByCourse[courseID],
          fromCache: true,
        };
      }

      if (!sessionID) {
        return rejectWithValue("No session ID available");
      }

      if (!courseID) {
        return rejectWithValue("No course ID provided");
      }

      const response = await axios.get(
        `${import.meta.env.VITE_API_QUESTIONS}?courseID=${courseID}`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );

      // Process and flatten the questions data structure
      const flattenedQuestions = [];

      response.data.forEach((questionType) => {
        const questionTypeID = questionType.questionTypeID;
        const questionTypeDescription = questionType.questionTypeDescription;

        questionType.topics?.forEach((topic) => {
          const topicID = topic.topicID;
          const topicName = topic.topicName;

          topic.questions?.forEach((question) => {
            flattenedQuestions.push({
              ...question,
              questionTypeID,
              questionTypeDescription,
              topicID,
              topicName,
              courseID,
            });
          });
        });
      });

      return { courseID, questions: flattenedQuestions, fromCache: false };
    } catch (error) {
      return rejectWithValue(error.message || "Failed to fetch questions");
    }
  }
);

// Async thunk for adding new questions
export const addQuestions = createAsyncThunk(
  "questions/addQuestions",
  async (questions, { rejectWithValue, getState }) => {
    try {
      const state = getState();
      const sessionID = state.auth.user?.sessionID;
      const userID = state.auth.user?.userID;
      const employeeName = state.auth.user?.employeeName || "Unknown User";

      if (!sessionID) {
        return rejectWithValue("No session ID available");
      }

      if (questions.length === 0) {
        return rejectWithValue("No questions to submit");
      }

      let payload;
      if (questions.length === 1) {
        const question = questions[0];
        payload = {
          question: {
            courseID: question.courseID,
            topicID: parseInt(question.topic),
            questionText: question.questionText,
            questionTypeID: question.questionType,
            createdBy: userID,
          },
          options: question.options,
          questionTypeMappings: [
            {
              questionTypeID: question.questionType,
            },
          ],
        };
      } else {
        payload = {
          questions: questions.map((question) => {
            return {
              question: {
                courseID: question.courseID,
                topicID: parseInt(question.topic),
                questionText: question.questionText,
                questionTypeID: question.questionType,
                createdBy: userID,
              },
              options: question.options,
              questionTypeMappings: [
                {
                  questionTypeID: question.questionType,
                },
              ],
            };
          }),
        };
      }

      console.log("Sending payload to API:", JSON.stringify(payload, null, 2));
      const response = await axios.post(
        `${import.meta.env.VITE_API_QUESTIONS}`,
        payload,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );

      console.log("API response:", JSON.stringify(response.data, null, 2));

      const { message, questionIDs } = response.data;
      if (!message) {
        console.warn("Response missing 'message' field");
      }

      // Validate questionIDs, but proceed with temporary IDs if invalid
      let validQuestionIDs = [];
      if (Array.isArray(questionIDs) && questionIDs.length === questions.length) {
        validQuestionIDs = questionIDs.map(id => String(id));
      } else {
        console.warn(`Invalid questionIDs: expected array of length ${questions.length}, got`, questionIDs);
        validQuestionIDs = questions.map((_, index) => `temp_${Date.now()}_${index}`);
      }

      const courseID = questions[0].courseID;
      const currentTime = new Date().toISOString();
      const newQuestions = questions.map((question, index) => {
        const topic = state.questions.topics.find((t) =>
          String(t.topicID) === String(parseInt(question.topic))
        );
        const questionType = state.questions.questionTypes.find((qt) =>
          String(qt.questionTypeID) === String(question.questionType)
        );

        return {
          questionID: validQuestionIDs[index],
          questionText: question.questionText,
          isActive: true,
          courseID: String(courseID),
          topicID: String(parseInt(question.topic)),
          topicName: topic?.topicName || "Unknown Topic",
          questionTypeID: String(question.questionType),
          questionTypeDescription: questionType?.questionTypeDescription || "Unknown Type",
          options: question.options,
          createdBy: employeeName,
          createdDate: currentTime,
          updatedBy: employeeName,
          updatedDate: currentTime,
        };
      });
      return {
        newQuestions,
        courseID,
      };
    } catch (error) {
      const errorMessage = error.response?.data?.error || error.message || "Failed to add questions";
      toast.error(errorMessage);
      return rejectWithValue(errorMessage);
    }
  }
);

// Async thunk for updating a question
export const updateQuestion = createAsyncThunk(
  "questions/updateQuestion",
  async (updatedQuestionData, { rejectWithValue, getState }) => {
    try {
      const state = getState();
      const sessionID = state.auth.user?.sessionID;
      const userID = state.auth.user?.userID;
      const employeeName = state.auth.user?.employeeName || "Unknown User";

      if (!sessionID) {
        return rejectWithValue("No session ID available");
      }

      let originalQuestion = null;
      let originalCourseID = null;
      for (const courseID in state.questions.questionsByCourse) {
        const foundQuestion = state.questions.questionsByCourse[courseID].find(
          (q) =>
            String(q.questionID) ===
            String(updatedQuestionData.question.questionID)
        );
        if (foundQuestion) {
          originalQuestion = foundQuestion;
          originalCourseID = courseID;
          break;
        }
      }

      if (!originalQuestion) {
        console.error(
          "Original question not found for questionID:",
          updatedQuestionData.question.questionID
        );
        return rejectWithValue("Original question not found");
      }

      const courseChanging = String(originalCourseID) !== String(updatedQuestionData.question.courseID);
      const topicChanging = String(originalQuestion.topicID) !== String(updatedQuestionData.question.topicID);
      const typeChanging = String(originalQuestion.questionTypeID) !== String(updatedQuestionData.question.questionTypeID);

      const inputTopicID = updatedQuestionData.question.topicID;
      if (!inputTopicID || isNaN(parseInt(inputTopicID))) {
        console.error("Invalid topicID provided:", inputTopicID);
        return rejectWithValue("Invalid topic ID provided");
      }

      let newCourseID = updatedQuestionData.question.courseID;
      const courseExists = state.questions.courses.some(
        (c) => String(c.courseID) === String(newCourseID)
      );
      if (!courseExists) {
        console.error("Invalid courseID provided:", newCourseID);
        return rejectWithValue("Invalid course ID provided");
      }

      const requestPayload = {
        questionID: Number(updatedQuestionData.question.questionID),
        courseID: Number(newCourseID),
        topicID: parseInt(inputTopicID),
        question: {
          questionText: updatedQuestionData.question.questionText,
          isActive: updatedQuestionData.question.isActive,
          updatedBy: Number(userID),
          comments: updatedQuestionData.question.comments || ""
        },
        options: updatedQuestionData.options.map((opt) => ({
          ...opt,
          isCorrect: Boolean(opt.isCorrect),
        })),
        questionTypeMappings: [
          {
            questionTypeID: Number(updatedQuestionData.question.questionTypeID),
          },
        ],
      };

      await axios.put(
        `${import.meta.env.VITE_API_QUESTIONS}`,
        requestPayload,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );

      const newTopicID = requestPayload.topicID;
      const newQuestionTypeID = requestPayload.questionTypeMappings[0].questionTypeID;

      if (isNaN(parseInt(newTopicID))) {
        console.error("Invalid newTopicID after processing:", newTopicID);
        return rejectWithValue("Invalid topic ID");
      }

      const topic = state.questions.topics.find(t => String(t.topicID) === String(newTopicID));
      const questionType = state.questions.questionTypes.find(qt => String(qt.questionTypeID) === String(newQuestionTypeID));

      const currentTime = new Date().toISOString();
      const completeUpdatedQuestion = {
        ...updatedQuestionData.question,
        courseID: newCourseID,
        topicID: newTopicID,
        questionTypeID: newQuestionTypeID,
        topicName: topic?.topicName || updatedQuestionData.question.topicName || `Topic (ID: ${newTopicID})`,
        questionTypeDescription: questionType?.questionTypeDescription || updatedQuestionData.question.questionTypeDescription || `Type (ID: ${newQuestionTypeID})`,
        options: updatedQuestionData.options.map(opt => ({
          optionID: opt.optionID,
          optionContent: opt.optionContent,
          optionExplanation: opt.optionExplanation || '',
          isCorrect: Boolean(opt.isCorrect),
          comments: opt.comments || null,
        })),
        createdBy: originalQuestion.createdBy,
        createdDate: originalQuestion.createdDate,
        updatedBy: employeeName,
        updatedDate: currentTime,
      };
      return {
        questionID: Number(updatedQuestionData.question.questionID),
        oldCourseID: Number(originalCourseID),
        newCourseID: Number(newCourseID),
        oldTopicID: Number(originalQuestion.topicID),
        newTopicID: Number(newTopicID),
        oldQuestionTypeID: Number(originalQuestion.questionTypeID),
        newQuestionTypeID: Number(newQuestionTypeID),
        courseChanged: courseChanging,
        topicChanged: topicChanging,
        typeChanged: typeChanging,
        updatedData: completeUpdatedQuestion,
      };
    } catch (error) {
      const errorMessage = error.response?.data?.error || error.message || "Failed to update question";
      return rejectWithValue(errorMessage);
    }
  }
);

// Async thunk for toggling question status
export const toggleQuestionStatus = createAsyncThunk(
  "questions/toggleQuestionStatus",
  async (
    { questionID, currentStatus, courseID, comment },
    { rejectWithValue, getState }
  ) => {
    try {
      const state = getState();
      const sessionID = state.auth.user?.sessionID;
      const userID = state.auth.user?.userID;
      const employeeName = state.auth.user?.employeeName || "Unknown User";

      if (!sessionID) {
        return rejectWithValue("No session ID available");
      }

      const newStatus = !currentStatus;

      const requestPayload = {
        questionID: questionID,
        isActive: newStatus,
        updatedBy: userID,
        comments: comment || ""
      };

      await axios.patch(
        `${import.meta.env.VITE_API_QUESTIONS}`,
        requestPayload,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );
      return { 
        questionID, 
        newStatus, 
        courseID, 
        comment, 
        updatedBy: employeeName, 
        updatedDate: new Date().toISOString() 
      };
    } catch (error) {
      const errorMessage = error.response?.data?.error || error.message || "Failed to toggle question status";
      return rejectWithValue(errorMessage);
    }
  }
);

const initialState = {
  courses: [],
  topics: [],
  questionTypes: [],
  questionsByCourse: {}, // Will store questions indexed by courseID
  loading: false,
  error: null,
  metadataLoaded: false, // Flag to track if courses and question types have been loaded
  currentCourseID: null, // Track the currently selected course
};

const questionsSlice = createSlice({
  name: "questions",
  initialState,
  reducers: {
    setCurrentCourse: (state, action) => {
      state.currentCourseID = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Handle fetchCoursesAndTopics
      .addCase(fetchCoursesAndTopics.pending, (state) => {
        if (!state.metadataLoaded) {
          state.loading = true;
          state.error = null;
        }
      })
      .addCase(fetchCoursesAndTopics.fulfilled, (state, action) => {
        // Only update if this wasn't a cached response
        if (!state.metadataLoaded) {
          state.loading = false;
          state.courses = action.payload.courses;
          state.topics = action.payload.topics;
          state.questionTypes = action.payload.questionTypes;
          state.metadataLoaded = true;
        }
      })
      .addCase(fetchCoursesAndTopics.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Unknown error occurred";
      })

      // Handle fetchQuestionsByCourse
      .addCase(fetchQuestionsByCourse.pending, (state, action) => {
        // Only show loading if it's not already in our cache
        if (!state.questionsByCourse[action.meta.arg]) {
          state.loading = true;
          state.error = null;
        }
      })
      .addCase(fetchQuestionsByCourse.fulfilled, (state, action) => {
        // Only update state if this wasn't from cache
        if (!action.payload.fromCache) {
          state.loading = false;
          // Store questions indexed by courseID
          state.questionsByCourse[action.payload.courseID] =
            action.payload.questions;
        }
        state.currentCourseID = action.payload.courseID;
      })
      .addCase(fetchQuestionsByCourse.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Unknown error occurred";
      })

      // Handle addQuestions
      .addCase(addQuestions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addQuestions.fulfilled, (state, action) => {
        state.loading = false;

        const { courseID, newQuestions } = action.payload;

        if (newQuestions && newQuestions.length > 0) {
          if (!state.questionsByCourse[courseID]) {
            state.questionsByCourse[courseID] = [];
          }

          state.questionsByCourse[courseID] = [
            ...state.questionsByCourse[courseID],
            ...newQuestions,
          ];
        }
      })
      .addCase(addQuestions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to add questions";
      })

      // Handle updateQuestion
      .addCase(updateQuestion.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateQuestion.fulfilled, (state, action) => {
        state.loading = false;

        const {
          questionID,
          oldCourseID,
          newCourseID,
          oldTopicID,
          newTopicID,
          oldQuestionTypeID,
          newQuestionTypeID,
          courseChanged,
          topicChanged,
          typeChanged,
          updatedData,
        } = action.payload;

        const stringQuestionID = String(questionID);
        const stringOldCourseID = String(oldCourseID);
        const stringNewCourseID = String(newCourseID);
        const stringNewTopicID = String(newTopicID);
        const stringNewQuestionTypeID = String(newQuestionTypeID);

        console.log("updateQuestion reducer:", {
          questionID,
          oldCourseID,
          newCourseID,
          courseChanged,
          oldTopicID,
          newTopicID,
          topicChanged,
          oldQuestionTypeID,
          newQuestionTypeID,
          typeChanged,
          updatedData,
        });

        // Validate newTopicID
        if (isNaN(newTopicID) || !newTopicID) {
          console.error("Invalid newTopicID in reducer:", newTopicID);
          return;
        }

        // Case 1: Course changed
        if (courseChanged) {
          // Remove from old course
          if (state.questionsByCourse[stringOldCourseID]) {
            state.questionsByCourse[stringOldCourseID] =
              state.questionsByCourse[stringOldCourseID].filter(
                (q) => String(q.questionID) !== stringQuestionID
              );
            // Clean up empty course
            if (state.questionsByCourse[stringOldCourseID].length === 0) {
              delete state.questionsByCourse[stringOldCourseID];
            }
          }

          // Add to new course only if its questions are already loaded
          if (state.questionsByCourse[stringNewCourseID]) {
            state.questionsByCourse[stringNewCourseID].push({
              ...updatedData,
              courseID: stringNewCourseID,
              topicID: stringNewTopicID,
              questionTypeID: stringNewQuestionTypeID,
            });
          } else {
            console.log(
              `Questions for new course ${stringNewCourseID} not loaded; question will be fetched later`
            );
          }
        }
        // Case 2: Same course, update topic and/or question type
        else{
            state.questionsByCourse[stringOldCourseID] =
              state.questionsByCourse[stringOldCourseID].map((q) =>
                String(q.questionID) === stringQuestionID
                  ? {
                      ...q,
                      ...updatedData,
                      courseID: stringOldCourseID,
                      topicID: stringNewTopicID,
                      topicName: updatedData.topicName,
                      questionTypeID: stringNewQuestionTypeID,
                      questionTypeDescription:
                        updatedData.questionTypeDescription,
                    }
                  : q
              );
        }

        console.log("updateQuestion updated state:", state.questionsByCourse);
      })
      .addCase(updateQuestion.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to update question";
      })

      // Handle toggleQuestionStatus
      .addCase(toggleQuestionStatus.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(toggleQuestionStatus.fulfilled, (state, action) => {
        state.loading = false;

        const { questionID, newStatus, courseID, comment } = action.payload;

        // Update the question status and comment in the specific course
        if (state.questionsByCourse[courseID]) {
          state.questionsByCourse[courseID] = state.questionsByCourse[
            courseID
          ].map((q) =>
            String(q.questionID) === String(questionID)
              ? {
                  ...q,
                  isActive: newStatus,
                  comments: comment || q.comments || "",
                }
              : q
          );
        }
      })
      .addCase(toggleQuestionStatus.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to toggle question status";
      });
  },
});

// Export actions
export const { setCurrentCourse } = questionsSlice.actions;

// Selector for getting questions by course ID
export const selectQuestionsByCourse = (state, courseID) =>
  state.questions.questionsByCourse[courseID] || [];

// Selector for filtered questions based on various criteria
export const selectFilteredQuestions = (
  state,
  { courseID, topicID, questionTypeID, activeView, searchText }
) => {
  const allQuestions = state.questions.questionsByCourse[courseID] || [];

  // First filter by active status
  let filtered = allQuestions.filter((q) =>
    activeView === "active" ? q.isActive : !q.isActive
  );

  // Apply topic filter if provided
  if (topicID) {
    filtered = filtered.filter((q) => String(q.topicID) === String(topicID));
  }

  // Apply question type filter if provided
  if (questionTypeID) {
    filtered = filtered.filter(
      (q) => String(q.questionTypeID) === String(questionTypeID)
    );
  }

  // Apply search text filter if provided
  if (searchText?.trim()) {
    const searchLower = searchText.toLowerCase();
    filtered = filtered.filter(
      (q) =>
        q.questionText?.toLowerCase().includes(searchLower)
    );
  }

  return filtered;
};

// Selector to check if metadata is loaded
export const selectMetadataLoaded = (state) => state.questions.metadataLoaded;

// Selector to check if a specific course's questions are loaded
export const selectCourseQuestionsLoaded = (state, courseID) =>
  Boolean(state.questions.questionsByCourse[courseID]);

export default questionsSlice.reducer;
