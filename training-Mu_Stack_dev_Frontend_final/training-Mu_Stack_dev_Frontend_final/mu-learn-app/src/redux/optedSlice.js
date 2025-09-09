import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

// Helper function to transform API course data to a consistent format
const transformCourseData = (course) => ({
  id: course.courseID || course.pk_course_id,
  name: course.courseName || course.course_title,
  description: course.courseDescription || course.course_description,
  completedCount: parseInt(course.subtopicsCovered) || 0,
  totalSubtopics: parseInt(course.subtopicsTotal) || 0,
  progress: parseInt(course.courseProgress) || 0,
  // Set default path based on course ID
  path: `/course/coursepage?Course_id=${
    course.courseID || course.pk_course_id
  }`,
});

// This thunk is ONLY called during login
export const fetchOptedCourses = createAsyncThunk(
  "optedCourses/fetchOptedCourses",
  async (sessionID, { rejectWithValue }) => {
    try {
      const response = await axios.get(import.meta.env.VITE_API_OPTED_COURSE, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionID}`,
        },
      });

      const coursesArray = response.data.responseBody || [];
      return coursesArray.map(transformCourseData);
    } catch (error) {
      console.error("Error fetching opted courses:", error);
      return rejectWithValue("Failed to load enrolled courses");
    }
  }
);

const optedSlice = createSlice({
  name: "optedCourses",
  initialState: {
    optedCourses: [],
    loading: false,
    error: null,
    lastFetched: null,
  },
  reducers: {
    // Add a course directly to Redux state when a user enrolls
    addOptedCourse: (state, action) => {
      // Check if course already exists
      const courseExists = state.optedCourses.some(
        (course) => course.id === action.payload.id
      );

      if (!courseExists) {
        // Transform data to ensure consistency if needed
        const formattedCourse =
          typeof action.payload.id === "undefined"
            ? transformCourseData(action.payload)
            : action.payload;

        state.optedCourses.push(formattedCourse);
      }
    },
    updateOptedCourse: (state, action) => {
      const index = state.optedCourses.findIndex(
        (course) => course.id === action.payload.id
      );
      if (index !== -1) {
        state.optedCourses[index] = {
          ...state.optedCourses[index],
          ...action.payload,
        };
      }
    },
    clearOptedCourses: (state) => {
      state.optedCourses = [];
      state.lastFetched = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOptedCourses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOptedCourses.fulfilled, (state, action) => {
        state.loading = false;
        state.optedCourses = action.payload;
        state.lastFetched = Date.now();
      })
      .addCase(fetchOptedCourses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to load courses";
      })
      .addCase("optedCourses/updateSubtopicCompletion", (state, action) => {
        const { courseId } = action.payload;
        if (!courseId) return;

        // Find the course by ID
        const courseIndex = state.optedCourses.findIndex(
          (course) => course.id == courseId
        );
        
        if (courseIndex !== -1) {
          const course = state.optedCourses[courseIndex];
          
          // Increment completed count
          course.completedCount = (course.completedCount || 0) + 1;
          
          // Recalculate progress percentage
          if (course.totalSubtopics > 0) {
            course.progress = Math.round(
              (course.completedCount / course.totalSubtopics) * 100
            );
          }
          
          console.log(`Updated opted course progress for course ${courseId}:`, 
            {
              completedCount: course.completedCount,
              totalSubtopics: course.totalSubtopics,
              progress: course.progress
            }
          );
        } else {
          console.warn(`Course with ID ${courseId} not found in opted courses`);
        }
      });
  },
});

export const { addOptedCourse, updateOptedCourse, clearOptedCourses } =
  optedSlice.actions;
export default optedSlice.reducer;
