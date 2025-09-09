import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

export const fetchTopRatedCourses = createAsyncThunk(
  "topRatedCourses/fetchTopRatedCourses",
  async (sessionID, { getState, rejectWithValue }) => {
    const { courses } = getState().topRatedCourses;

    // Return cached courses if available
    if (courses && courses.length > 0) {
      return courses;
    }

    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_COURSES}?topRated=true`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );

      // Log the response to verify the data structure
      console.log("Top Rated Courses API Response:", response.data);

      return response.data.responseBody;
    } catch (error) {
      console.error("Failed to fetch top-rated courses:", error);
      return rejectWithValue("Failed to load top-rated courses");
    }
  }
);

const topRatedSlice = createSlice({
  name: "topRatedCourses",
  initialState: {
    courses: [],
    loading: false,
    error: null,
  },
  reducers: {
    clearTopRatedCourses: (state) => {
      state.courses = [];
      state.loading = false;
      state.error = null;
    },
    // Add a reducer to force refresh the courses data
    refreshCourses: (state) => {
      state.courses = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTopRatedCourses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTopRatedCourses.fulfilled, (state, action) => {
        state.loading = false;
        state.courses = action.payload || [];
      })
      .addCase(fetchTopRatedCourses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "An error occurred";
      });
  },
});

export const { clearTopRatedCourses, refreshCourses } = topRatedSlice.actions;
export default topRatedSlice.reducer;
