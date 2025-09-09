// referenceMaterialSlice.js
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

// Async thunk for fetching reference materials
export const fetchReferenceMaterialsByCourse = createAsyncThunk(
  "referenceMaterial/fetchByCourse",
  async ({ courseID, sessionID }, { rejectWithValue }) => {
    if (!courseID || !sessionID)
      return rejectWithValue("Missing courseID or sessionID");

    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_REFERENCE_MATERIAL}`,
        {
          params: { courseID },
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );

      if (response.status === 200) {
        // Check if responseBody exists and has the correct structure
        const materials = response.data.responseBody;
        if (!materials) {
          console.warn("API returned empty response or missing responseBody");
          return { courseID, materials: [] };
        }

        return { courseID, materials };
      } else {
        return rejectWithValue("Failed to fetch reference materials");
      }
    } catch (error) {
      console.error("Error fetching materials:", error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Error fetching reference materials";
      return rejectWithValue(errorMessage);
    }
  }
);

const initialState = {
  materials: {}, // Object with courseID as keys and materials array as values
  loading: false,
  error: null,
  fetchedCourses: {},
};

const referenceMaterialSlice = createSlice({
  name: "referenceMaterial",
  initialState,
  reducers: {
    clearMaterials: (state) => {
      state.materials = {};
      state.loading = false;
      state.error = null;
      state.fetchedCourses = {};
    },
    clearCourseMaterials: (state, action) => {
      const courseID = action.payload;
      if (state.materials[courseID]) {
        delete state.materials[courseID];
      }
      if (state.fetchedCourses[courseID]) {
        delete state.fetchedCourses[courseID];
      }
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchReferenceMaterialsByCourse.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchReferenceMaterialsByCourse.fulfilled, (state, action) => {
        const { courseID, materials } = action.payload;
        state.materials[courseID] = materials;
        state.fetchedCourses[courseID] = true;
        state.loading = false;
      })
      .addCase(fetchReferenceMaterialsByCourse.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch reference materials";
        // Mark as fetched even on error to prevent infinite retries
        if (action.meta?.arg?.courseID) {
          state.fetchedCourses[action.meta.arg.courseID] = true;
        }
      });
  },
});

export const { clearMaterials, clearCourseMaterials, clearError } =
  referenceMaterialSlice.actions;

export default referenceMaterialSlice.reducer;
