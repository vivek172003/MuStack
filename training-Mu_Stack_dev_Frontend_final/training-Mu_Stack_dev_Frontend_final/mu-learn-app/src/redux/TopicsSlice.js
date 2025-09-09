import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

// Fetch topics by course ID
export const fetchTopicsByCourse = createAsyncThunk(
  "topics/fetchTopicsByCourse",
  async ({ courseId, sessionID }, { rejectWithValue, getState }) => {
    // Check if topics for the course are already in the state
    const state = getState();
    const cachedTopics = state.topics.topicsByCourse[courseId];
    if (cachedTopics?.length > 0) {
      return { courseId, topics: cachedTopics }; // Return cached topics
    }

    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_FILTER_BY_TOPIC}`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
          params: { courseID: courseId },
        }
      );
      
      // Safely handle missing or null responseBody or topics
      const responseBody = response.data.responseBody || {};
      const topics = responseBody.topics || [];
      
      return {
        courseId,
        topics: topics.map((topic) => ({
          topicId: topic.topicID,
          topicName: topic.topicName,
          isActive: topic.isActive,
        })),
      };
    } catch (error) {
      console.error("Error fetching topics:", error);
      return rejectWithValue(error.message);
    }
  }
);

const topicsSlice = createSlice({
  name: "topics",
  initialState: {
    topicsByCourse: {},
    loading: false,
    error: null,
  },
  reducers: {
    clearTopics: (state) => {
      state.topicsByCourse = {};
      state.loading = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTopicsByCourse.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTopicsByCourse.fulfilled, (state, action) => {
        const { courseId, topics } = action.payload;
        state.topicsByCourse[courseId] = topics;
        state.loading = false;
      })
      .addCase(fetchTopicsByCourse.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearTopics } = topicsSlice.actions;
export default topicsSlice.reducer;