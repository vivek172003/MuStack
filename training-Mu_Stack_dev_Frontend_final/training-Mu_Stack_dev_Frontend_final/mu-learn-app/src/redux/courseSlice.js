import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

// Helper functions


const getSessionId = (state) => {
  const user = state.auth.user;
  return normalizeId(user?.sessionID || sessionStorage.getItem("sessionID"));
};


// Add this helper function at the top of the file with other helper functions
const normalizeId = (id) => id?.toString() || "";


// Add this new helper function
const updateSubtopicCompletion = (container, subtopicId) => {
  if (!container) return;
  
  // Try direct access to subtopics
  if (container.subtopics) {
    const index = container.subtopics.findIndex(
      subtopic => normalizeId(subtopic.subtopicID) === normalizeId(subtopicId)
    );
    if (index !== -1) {
      container.subtopics[index].isCompleted = true;
    }
  }
  
  // Try access through responseBody
  if (container.responseBody?.subtopics) {
    const index = container.responseBody.subtopics.findIndex(
      subtopic => normalizeId(subtopic.subtopicID) === normalizeId(subtopicId)
    );
    if (index !== -1) {
      container.responseBody.subtopics[index].isCompleted = true;
    }
  }
};

export const fetchCourses = createAsyncThunk(
  "courses/fetchCourses",
  async (sessionId, { getState, rejectWithValue }) => {
    const { courses } = getState().courses;

    // ✅ If courses already exist, skip API call
    if (courses && courses.length > 0) {
      return courses;
    }

    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_COURSES}?activeCourses=true`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionId}`,
          },
        }
      );

      return response.data.responseBody;
    } catch (error) {
      console.error("Error fetching courses:", error);
      return rejectWithValue(error.response?.data || "Failed to fetch courses");
    }
  }
);
export const fetchAdminCourses = createAsyncThunk(
  "courses/fetchAdminCourses",
  async (sessionId, { getState, rejectWithValue }) => {
    const { adminCourses } = getState().courses;

    // ✅ If courses already exist, skip API call
    console.log("Hello");
    if (adminCourses && adminCourses.length > 0) {
      return adminCourses;
    }

    try {
      const response = await axios.get(`${import.meta.env.VITE_API_COURSES}`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionId}`,
        },
      });

      return response.data.responseBody;
    } catch (error) {
      console.error("Error fetching courses:", error);
      return rejectWithValue(error.response?.data || "Failed to fetch courses");
    }
  }
);
export const fetchTopics = createAsyncThunk(
  "courses/fetchTopics",
  async (accessToken, { getState, rejectWithValue }) => {
    const { topics } = getState().courses;

    // ✅ If courses already exist, skip API call
    if (topics && topics.length > 0) {
      return topics;
    }
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_TOPICS}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      const topics = response.data.map((item) => ({
        topicID: item.topicID,
        topicName: item.topicName,
      }));

      return topics;
    } catch (error) {
      console.error("Error fetching topics:", error);
      return rejectWithValue(error.response?.data || error.message || "Failed to fetch topics");
    }
  }
);

export const fetchCourseDetails = createAsyncThunk(
  "courses/fetchCourseDetails",
  async ({ accessToken, courseID }, { getState, rejectWithValue }) => {
    const { courseDetails } = getState().courses;

    const existingCourse = courseDetails.find(
      (course) => course.courseID == courseID
    );

    if (existingCourse) {
      return existingCourse;
    }

    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_COURSE_DETAILS}`,
        {
          params: { courseID },
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      console.log("Fetched Course Data:", response.data.responseBody);

      return response.data.responseBody;
    } catch (error) {
      console.error("Error in fetching Course Details:", error);
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

// Async thunk for fetching topic details including subtopics
export const fetchTopicDetails = createAsyncThunk(
  "courses/fetchTopicDetails",
  async ({ topicId }, { rejectWithValue, getState }) => {
    const sessionID = getSessionId(getState());
    const state = getState();

    if (!sessionID) return rejectWithValue("Session ID is required");

    if (!topicId) return rejectWithValue("Topic ID is required");

    // Check if we already have this topic's details stored
    const { cachedTopicDetails } = state.courses;

    // If we have cached data for this topic, return it
    if (cachedTopicDetails?.[topicId]) {
      // Change to use only topicId as key
      console.log("Using cached topic details for:", topicId);
      return cachedTopicDetails[topicId];
    }

    try {
      // Convert IDs to integers to prevent NaN errors
      const topicIdInt = parseInt(topicId, 10);

      // Check if IDs are valid integers

      if (isNaN(topicIdInt))
        return rejectWithValue("Topic ID must be a valid number");

      // Use the API URL from env
      const apiUrl = import.meta.env.VITE_API_SUBTOPIC_DETAILS;

      // Build the complete URL with correct query parameter names
      const url = `${apiUrl}?topicID=${topicIdInt}`;

      const response = await axios.get(url, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionID}`,
        },
      });
      console.log(
        "API response for topic details:",
        response.data.responseBody
      );

      // Return with metadata to help with caching
      return {
        data: response.data.responseBody,
        cacheKey: topicId, // Change to use only topicId as key
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to fetch topic details"
      );
    }
  }
);

// Async thunk for updating subtopic completion status (PATCH API)
export const updateSubtopicCompletionStatus = createAsyncThunk(
  "courses/updateSubtopicCompletionStatus",
  async ({ subtopicId, topicId }, { rejectWithValue, getState, dispatch }) => {
    const sessionID = getSessionId(getState());

    if (!sessionID) {
      return rejectWithValue('Session ID is required');
    }
    

    if (!subtopicId) return rejectWithValue("Subtopic ID is required");

    try {
      const subtopicIdInt = parseInt(subtopicId, 10);

      if (isNaN(subtopicIdInt))
        return rejectWithValue("Subtopic ID must be a valid number");

      const apiUrl = import.meta.env.VITE_API_SUBTOPIC_COMPLETED;

      const response = await axios.patch(
        apiUrl,
        {
          subtopicID: subtopicIdInt,
        },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );

      // Determine the course ID from the current state
      const state = getState();
      const courseId = state.courses.selectedCourse?.courseID;

      // After successful API call, update opted courses progress if we have a courseId
      if (courseId) {
        // This action will be picked up by optedCoursesSlice
        dispatch({ 
          type: "optedCourses/updateSubtopicCompletion", 
          payload: { courseId }
        });
      }

      return {
        ...response.data,
        subtopicId: subtopicIdInt,
        topicId, // Pass through the topicId
        isCompleted: true, // Force to true since we're marking as completed
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to update subtopic completion status"
      );
    }
  }
);

// Initial state
const initialState = {
  courses: [],
  adminCourses: [],
  topics: [],
  courseDetails: [],
  cachedTopicDetails: {},
  selectedCourse: null,
  activeComponent: "IntroTemplate",
  selectedTopic: null,
  selectedSubtopic: null,
  topicDetails: null,
  topicDetailsLoading: false,
  topicDetailsError: null,
  isEnrolled: false,
  subtopicUpdateLoading: false,
  subtopicUpdateError: null,
  subtopicUpdateSuccess: false,
  loading: false,
  error: null,
};

const courseSlice = createSlice({
  name: "courses",
  initialState,
  reducers: {
    setCourses: (state, action) => {
      state.courses = action.payload;
    },
    setAdminCourses: (state, action) => {
      state.adminCourses = action.payload;
    },
    setTopics: (state, action) => {
      state.topics = action.payload;
    },
    setCourseDetails: (state, action) => {
      state.courseDetails = action.payload;
    },
    resetAllTopics: (state) => {
      state.topics = [];
      state.loading = false;
      state.error = null;
    },
    resetCourses: (state) => {
      state.courses = [];
      state.loading = false;
      state.error = null;
    },
    resetCourseDetails: (state) => {
      state.courseDetails = [];
      state.loading = false;
      state.error = null;
    },
    removeFromCourseDetails: (state, action) => {
      const courseIdToRemove = action.payload; // Assuming action.payload contains courseID
      state.courseDetails = state.courseDetails.filter(
        (course) => course.courseID !== courseIdToRemove
      );
      state.loading = false;
      state.error = null;
    },
    removeFromCachedTopicDetails: (state, action) => {
      const topicIdToRemove = action.payload; // action.payload should be topicId
    
      if (state.cachedTopicDetails?.[topicIdToRemove]) {
        delete state.cachedTopicDetails[topicIdToRemove];
        console.log(`Removed cached topic details for topicID: ${topicIdToRemove}`);
      } else {
        console.warn(`No cached topic found for topicID: ${topicIdToRemove}`);
      }
    
      state.loading = false;
      state.error = null;
    },
    // Clear topic details cache for a specific course or all courses
    clearTopicDetailsCache: (state, action) => {
      if (action.payload) {
        const newCache = {};

        // Keep entries that don't match the courseId prefix
        Object.keys(state.cachedTopicDetails).forEach((key) => {
          if (!key.startsWith(`${courseId}-`)) {
            newCache[key] = state.cachedTopicDetails[key];
          }
        });

        state.cachedTopicDetails = newCache;
      } else {
        // Clear entire cache if no courseId specified
        state.cachedTopicDetails = {};
      }
    },

    resetCourseView: (state) => {
      state.selectedSubtopic = null;
      state.selectedTopic = null;
      state.activeComponent = "IntroTemplate";
      state.topicDetails = null;
      // Don't clear cachedTopicDetails here
    },

    setSelectedCourse: (state, action) => {
      // Reset relevant state before setting new course
      state.selectedTopic = null;
      state.selectedSubtopic = null;
      state.topicDetails = null;
      state.activeComponent = "IntroTemplate";

      // Set new course state
      state.selectedCourse = action.payload;
      state.isEnrolled = action.payload?.isEnrolled || false;
    },

    setSelectedTopic: (state, action) => {
      // Reset subtopic when a new topic is selected
      state.selectedSubtopic = null;

      // Store the complete topic object or at least the ID
      if (typeof action.payload === "object") {
        state.selectedTopic = action.payload;
      } else {
        state.selectedTopic = {
          topicID: action.payload,
        };
      }

      // Check if we have cached topic details and set them
      const topicId = normalizeId(state.selectedTopic.topicID);

      if (state.cachedTopicDetails[topicId]) {
        state.topicDetails = state.cachedTopicDetails[topicId];
      } else {
        state.topicDetails = null;
      }
    },

    setSelectedSubtopic: (state, action) => {
      if (action.payload) {
        state.selectedSubtopic = action.payload;
        state.isEnrolled = action.payload?.isEnrolled || state.isEnrolled;
        state.activeComponent = "SubtopicTemplate";
      } else {
        state.selectedSubtopic = null;
      }
    },

    setActiveComponent: (state, action) => {
      state.activeComponent = action.payload;
    },

    setEnrollmentStatus: (state, action) => {
      const abc = JSON.parse(JSON.stringify(state.courses));
      const xyz = JSON.parse(JSON.stringify(state.courseDetails));
      const fetchedCourse = abc.findIndex(
        (c) => c.courseID == action.payload.courseID
      );
      const fetchedCourse2 = xyz.findIndex(
        (c) => c.courseID == action.payload.courseID
      );

      abc[fetchedCourse].isEnrolled = action.payload.status1;
      xyz[fetchedCourse2].isEnrolled = action.payload.status1;
      state.courses = abc;
      state.courseDetails = xyz;
      console.log("state.courses  ", JSON.parse(JSON.stringify(state.courses)));
      console.log(
        "state.courseDetails  ",
        JSON.parse(JSON.stringify(state.courseDetails))
      );
      state.isEnrolled = action.payload.status1;
    },

    clearSubtopicUpdateStatus: (state) => {
      state.subtopicUpdateSuccess = false;
      state.subtopicUpdateError = null;
    },
    clearCourses: (state) => {
      state.courses = [];
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder

      //Reducer For Course MetaData
      .addCase(fetchCourses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCourses.fulfilled, (state, action) => {
        state.courses = action.payload;
        state.loading = false;
      })
      .addCase(fetchCourses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      //Reducer For Course MetaData
      .addCase(fetchAdminCourses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAdminCourses.fulfilled, (state, action) => {
        state.adminCourses = action.payload;
        state.loading = false;
      })
      .addCase(fetchAdminCourses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      //Reducer For Topic MetaData
      .addCase(fetchTopics.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTopics.fulfilled, (state, action) => {
        state.loading = false;
        state.topics = action.payload;
      })
      .addCase(fetchTopics.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      //Reducers for courseDetails
      .addCase(fetchCourseDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCourseDetails.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        const existingIndex = state.courseDetails.findIndex(
          (course) => course.courseID === action.payload.courseID
        );

        if (existingIndex !== -1) {
          // If course already exists, update it
          state.courseDetails[existingIndex] = action.payload;
        } else {
          state.courseDetails.push(action.payload);
        }
        console.log("CourseDetails DAta: ", state.courseDetails)
      })
      .addCase(fetchCourseDetails.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch course details.";
      })
      // Topic details fetch reducers
      .addCase(fetchTopicDetails.pending, (state) => {
        state.topicDetailsLoading = true;
        state.topicDetailsError = null;
      })
      .addCase(fetchTopicDetails.fulfilled, (state, action) => {
        state.topicDetailsLoading = false;

        // Store the data in our cache using only the topicId as key
        if (action.payload?.cacheKey) {
          const { data, cacheKey } = action.payload;
          state.cachedTopicDetails[cacheKey] = data;
          state.topicDetails = data;
        } else {
          // Fallback for backward compatibility
          state.topicDetails = action.payload;
        }
      })
      .addCase(fetchTopicDetails.rejected, (state, action) => {
        state.topicDetailsLoading = false;
        state.topicDetailsError = action.payload;
      })

      // Subtopic completion status update reducers
      .addCase(updateSubtopicCompletionStatus.pending, (state) => {
        state.subtopicUpdateLoading = true;
        state.subtopicUpdateError = null;
        state.subtopicUpdateSuccess = false;
      })
      .addCase(updateSubtopicCompletionStatus.fulfilled, (state, action) => {
        state.subtopicUpdateLoading = false;
        state.subtopicUpdateSuccess = true;
        const { subtopicId, topicId } = action.payload;
        
        // Update in current topic details
        updateSubtopicCompletion(state.topicDetails, subtopicId);
        
        // Update in cached topic details if topicId is provided
        if (topicId && state.cachedTopicDetails[topicId]) {
          updateSubtopicCompletion(state.cachedTopicDetails[topicId], subtopicId);
        }
        
        // Update selected subtopic if it matches
        if (state.selectedSubtopic && 
            normalizeId(state.selectedSubtopic.subtopicID) === normalizeId(subtopicId)) {
          state.selectedSubtopic.isCompleted = true;
        }
      })
      .addCase(updateSubtopicCompletionStatus.rejected, (state, action) => {
        state.subtopicUpdateLoading = false;
        state.subtopicUpdateError = action.payload || "Error updating subtopic";
        state.subtopicUpdateSuccess = false;
      });
  },
});

export const {
  setCourses,
  setTopics,
  setAdminCourses,
  setCourseDetails,
  setSelectedCourse,
  setSelectedTopic,
  setSelectedSubtopic,
  setActiveComponent,
  setEnrollmentStatus,
  resetCourseView,
  clearSubtopicUpdateStatus,
  clearCourses,
  resetAllTopics,
  resetCourseDetails,
  resetCourses,
  clearTopicDetailsCache,
  removeFromCourseDetails,
  removeFromCachedTopicDetails
} = courseSlice.actions;

export default courseSlice.reducer;
