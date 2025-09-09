import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { fetchCourses } from "./courseSlice";
import { validateForumText } from "../inputvalidation";

const fetchCoursesIfNeeded = async (sessionID, coursesLoaded, dispatch) => {
  if (!coursesLoaded) {
    try {
      await dispatch(fetchCourses(sessionID)).unwrap();
      console.log("Courses fetched successfully");
    } catch (error) {
      console.error("Failed to fetch courses:", error);
    }
  }
};

const extractResponseData = (responseData) => {
  let materials = [];
  let courses = [];

  if (responseData.responseBody) {
    if (Array.isArray(responseData.responseBody)) {
      materials = responseData.responseBody;
    } else if (responseData.responseBody.materials || responseData.responseBody.courses) {
      materials = responseData.responseBody.materials || [];
      courses = responseData.responseBody.courses || [];
    }
  }

  console.log("Extracted materials:", materials.length);
  console.log("Extracted courses:", courses.length);
  return { materials, courses };
};

const handleApiError = (error) => {
  let errorMessage;
  if (error.response) {
    console.error("Response data:", error.response.data);
    console.error("Response status:", error.response.status);
    console.error("Response headers:", error.response.headers);
    errorMessage = error.response.data?.message || error.response.data?.error || `Server error: ${error.response.status}`;
  } else if (error.request) {
    console.error("No response received:", error.request);
    errorMessage = "No response received from server";
  } else {
    console.error("Error setting up request:", error.message);
    errorMessage = error.message;
  }
  return errorMessage;
};

// Validate newMaterial object before API call
const validateMaterial = (newMaterial) => {
  // Required fields
  if (!newMaterial.materialTitle || newMaterial.materialTitle.trim() === "") {
    return "Material title is required";
  }
  if (!newMaterial.materialDescription || newMaterial.materialDescription.trim() === "") {
    return "Material description is required";
  }
  if (!newMaterial.referenceMaterialPath || newMaterial.referenceMaterialPath.trim() === "") {
    return "Material link is required";
  }
  if (!newMaterial.courseID) {
    return "Course selection is required";
  }

  // Apply validateForumText to materialTitle, materialDescription, and comments (if non-empty)
  const titleValidation = validateForumText(newMaterial.materialTitle);
  if (!titleValidation.valid) {
    return titleValidation.message;
  }
  const descValidation = validateForumText(newMaterial.materialDescription);
  if (!descValidation.valid) {
    return descValidation.message;
  }
  if (newMaterial.comments && newMaterial.comments.trim() !== "") {
    const commentsValidation = validateForumText(newMaterial.comments);
    if (!commentsValidation.valid) {
      return commentsValidation.message;
    }
  }

  // referenceMaterialPath only needs non-empty check (no validateForumText)
  return "";
};

export const fetchReferenceMaterials = createAsyncThunk(
  "referenceMaterials/fetchReferenceMaterials",
  async (_, { getState, dispatch, rejectWithValue }) => {
    try {
      const { auth, referenceMaterials, courses } = getState();
      if (referenceMaterials.loaded) return null;

      const sessionID = auth.user?.sessionID;
      if (!sessionID) return rejectWithValue("No session ID available");

      console.log("Fetching reference materials with session ID:", sessionID);
      await fetchCoursesIfNeeded(sessionID, courses.loaded, dispatch);

      const response = await axios.get(
        `${import.meta.env.VITE_API_REFERENCE_MATERIAL}`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );

      if (response.status !== 200) return rejectWithValue("Failed to fetch reference materials");

      const { materials, courses: apiCourses } = extractResponseData(response.data);
      const coursesFromState = getState().courses.courses || [];

      return {
        materials,
        courses: apiCourses.length > 0 ? apiCourses : coursesFromState
      };
    } catch (error) {
      console.error("API Error:", error);
      const errorMessage = handleApiError(error);
      return rejectWithValue(errorMessage);
    }
  }
);

const getCourseNameById = (state, courseId) => {
  if (!courseId) return null;
  const numericCourseId = Number(courseId);
  const refCourse = state.referenceMaterials.courses.find(c => c.courseID === numericCourseId);
  if (refCourse?.courseName) return refCourse.courseName;
  const course = state.courses.courses.find(c => c.courseID === numericCourseId);
  return course?.courseName || null;
};

const getUserInfoFromAuth = (authUser) => {
  if (!authUser) return { id: null, name: null };
  return {
    id: authUser.userID,
    name: authUser.employeeName
  };
};

const normalizeMaterialData = (data, courseName, userInfo) => {
  const newMaterialData = { ...data };
  newMaterialData.isActive = newMaterialData.isActive ?? true;
  if (!newMaterialData.materialPath && newMaterialData.referenceMaterialPath) {
    newMaterialData.materialPath = newMaterialData.referenceMaterialPath;
  } else if (!newMaterialData.referenceMaterialPath && newMaterialData.materialPath) {
    newMaterialData.referenceMaterialPath = newMaterialData.materialPath;
  }
  if (!newMaterialData.createdBy) newMaterialData.createdBy = userInfo.id;
  if (!newMaterialData.createdByName) newMaterialData.createdByName = userInfo.name;
  if (courseName) newMaterialData.courseName = courseName;
  const dateValue = newMaterialData.createdDate || new Date().toISOString();
  newMaterialData.materialDate = dateValue;
  return newMaterialData;
};

export const addReferenceMaterial = createAsyncThunk(
  "referenceMaterials/addReferenceMaterial",
  async (newMaterial, { getState, rejectWithValue }) => {
    try {
      const { auth } = getState();
      const sessionID = auth.user?.sessionID;
      if (!sessionID) return rejectWithValue("No session ID available");

      const validationError = validateMaterial(newMaterial);
      if (validationError) return rejectWithValue(validationError);

      const payload = {
        courseID: newMaterial.courseID,
        materialTitle: newMaterial.materialTitle,
        materialDescription: newMaterial.materialDescription,
        referenceMaterialPath: newMaterial.referenceMaterialPath || newMaterial.materialPath,
        comments: newMaterial.comments
      };

      console.log("Sending payload to API:", payload);
      const response = await axios.post(
        import.meta.env.VITE_API_REFERENCE_MATERIAL,
        payload,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );

      if (response.status !== 200 && response.status !== 201) {
        return rejectWithValue("Failed to add reference material");
      }

      const responseData = response.data.responseBody?.material || response.data.responseBody || response.data;
      console.log("Extracted material data:", responseData);

      const courseName = responseData.courseID ? getCourseNameById(getState(), responseData.courseID) : null;
      const userInfo = getUserInfoFromAuth(auth.user);

      return normalizeMaterialData(responseData, courseName, userInfo);
    } catch (error) {
      console.error("API Error:", error);
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to add reference material"
      );
    }
  }
);

export const updateReferenceMaterial = createAsyncThunk(
  "referenceMaterials/updateReferenceMaterial",
  async (material, { getState, dispatch, rejectWithValue }) => {
    try {
      const { auth } = getState();
      const sessionID = auth.user?.sessionID;
      const userInfo = getUserInfoFromAuth(auth.user);
      if (!sessionID) return rejectWithValue("No session ID available");
      if (!material.referenceMaterialID) return rejectWithValue("Invalid reference material ID");

      let courseID;
      if (material.courseID !== undefined && material.courseID !== null) {
        courseID = Number(material.courseID);
        if (isNaN(courseID)) return rejectWithValue("Invalid course ID format");
      }

      await fetchCoursesIfNeeded(sessionID, courseID);
      if (!getState().courses.courses?.length) {
        await dispatch(fetchCourses(sessionID)).unwrap();
        console.log("Courses fetched before update");
      }

      const updatePayload = {
        referenceMaterialID: material.referenceMaterialID,
        materialTitle: material.materialTitle,
        materialDescription: material.materialDescription,
        referenceMaterialPath: material.materialPath || material.referenceMaterialPath,
        courseID,
        comments: material.comments || ""
      };

      console.log("Update payload being sent:", updatePayload);
      const response = await axios.put(
        `${import.meta.env.VITE_API_REFERENCE_MATERIAL}`,
        updatePayload,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          }
        }
      );

      if (response.status !== 200) return rejectWithValue("Failed to update reference material");

      const responseData = response.data.responseBody || response.data;
      const courseName = courseID ? getCourseNameById(getState(), courseID) : null;
      const currentDate = new Date().toISOString();

      return {
        referenceMaterialID: material.referenceMaterialID,
        materialTitle: responseData.materialTitle || material.materialTitle,
        materialDescription: responseData.materialDescription || material.materialDescription,
        materialPath: responseData.materialPath || material.materialPath,
        referenceMaterialPath: responseData.referenceMaterialPath || material.referenceMaterialPath,
        courseID,
        courseName,
        updatedBy: userInfo.id,
        updatedByName: userInfo.name,
        updatedDate: currentDate
      };
    } catch (error) {
      console.error("API Error:", error);
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to update reference material"
      );
    }
  }
);

export const deleteReferenceMaterial = createAsyncThunk(
  "referenceMaterials/deleteReferenceMaterial",
  async ({ materialID, comments }, { getState, rejectWithValue }) => {
    try {
      const { auth } = getState();
      const sessionID = auth.user?.sessionID;
      if (!sessionID) return rejectWithValue("No session ID available");
      if (!materialID) return rejectWithValue("Invalid reference material ID");
      if (!comments?.trim()) return rejectWithValue("Comments are required");

      const response = await axios.patch(
        `${import.meta.env.VITE_API_REFERENCE_MATERIAL}`,
        { referenceMaterialID: materialID, comments },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          }
        }
      );

      if (response.status !== 200 && response.status !== 204) {
        return rejectWithValue("Failed to update reference material status");
      }

      return { materialID, isActive: response.data?.isActive, comments };
    } catch (error) {
      console.error("API Error:", error);
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to update reference material status"
      );
    }
  }
);

export const syncCoursesWithMaterials = createAsyncThunk(
  "referenceMaterials/syncCoursesWithMaterials",
  async (_, { getState }) => {
    const { courses } = getState();
    return courses.courses?.length > 0 ? courses.courses : [];
  }
);

const adminReferenceMaterialSlice = createSlice({
  name: "referenceMaterials",
  initialState: {
    materials: [],
    courses: [],
    courseNames: ["All Courses"],
    loading: false,
    error: null,
    success: false,
    loaded: false,
    operation: null
  },
  reducers: {
    resetSuccess: (state) => {
      state.success = false;
      state.operation = null;
    },
    resetError: (state) => {
      state.error = null;
    },
    clearReferenceMaterials: (state) => {
      state.materials = [];
      state.courses = [];
      state.courseNames = ["All Courses"];
      state.loading = false;
      state.error = null;
      state.success = false;
      state.loaded = false;
      state.operation = null;
    },
    logout: (state) => {
      state.materials = [];
      state.courses = [];
      state.courseNames = ["All Courses"];
      state.loading = false;
      state.error = null;
      state.success = false;
      state.loaded = false;
      state.operation = null;
    },
    updateCoursesFromCourseSlice: (state, action) => {
      if (action.payload && Array.isArray(action.payload)) {
        state.courses = action.payload;
        const coursesNames = action.payload
          .filter(c => c.courseName)
          .map(c => c.courseName);
        state.courseNames = ["All Courses", ...new Set(coursesNames)];
        state.materials = state.materials.map(material => {
          if (material.courseID && !material.courseName) {
            const course = action.payload.find(c => c.courseID === Number(material.courseID));
            return course ? { ...material, courseName: course.courseName } : material;
          }
          return material;
        });
      }
    }
  },
  extraReducers: (builder) => {
    builder.addCase(fetchReferenceMaterials.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(fetchReferenceMaterials.fulfilled, (state, action) => {
      if (action.payload === null) {
        state.loading = false;
        return;
      }
      state.materials = action.payload.materials || [];
      if (action.payload.courses?.length > 0) {
        state.courses = action.payload.courses;
      }
      const materialCourseNames = state.materials
        .filter(m => m.courseName)
        .map(m => m.courseName);
      const coursesNames = state.courses
        .filter(c => c.courseName)
        .map(c => c.courseName);
      state.courseNames = ["All Courses", ...new Set([...materialCourseNames, ...coursesNames])];
      state.loaded = true;
      state.loading = false;
    });
    builder.addCase(fetchReferenceMaterials.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload || "Failed to fetch reference materials";
    });
    builder.addCase(addReferenceMaterial.pending, (state) => {
      state.loading = true;
      state.error = null;
      state.success = false;
      state.operation = "add";
    });
    builder.addCase(addReferenceMaterial.fulfilled, (state, action) => {
      if (action.payload) {
        state.materials = [...state.materials, action.payload];
        if (action.payload.courseName && !state.courseNames.includes(action.payload.courseName)) {
          state.courseNames = [...state.courseNames, action.payload.courseName];
        }
      }
      state.loading = false;
      state.success = true;
    });
    builder.addCase(addReferenceMaterial.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload || "Failed to add reference material";
      state.success = false;
    });
    builder.addCase(updateReferenceMaterial.pending, (state) => {
      state.loading = true;
      state.error = null;
      state.success = false;
      state.operation = "update";
    });
    builder.addCase(updateReferenceMaterial.fulfilled, (state, action) => {
      if (action.payload) {
        const index = state.materials.findIndex(
          m => m.referenceMaterialID === action.payload.referenceMaterialID
        );
        if (index !== -1) {
          state.materials[index] = {
            ...state.materials[index],
            ...action.payload
          };
        }
      }
      state.loading = false;
      state.success = true;
    });
    builder.addCase(updateReferenceMaterial.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload || "Failed to update reference material";
      state.success = false;
    });
    builder.addCase(deleteReferenceMaterial.pending, (state) => {
      state.loading = true;
      state.error = null;
      state.success = false;
      state.operation = "delete";
    });
    builder.addCase(deleteReferenceMaterial.fulfilled, (state, action) => {
      const { materialID, isActive, comments } = action.payload;
      const index = state.materials.findIndex(m => m.referenceMaterialID === materialID);
      if (index !== -1) {
        state.materials[index] = {
          ...state.materials[index],
          isActive,
          comments,
          updatedDate: new Date().toISOString()
        };
      }
      state.loading = false;
      state.success = true;
    });
    builder.addCase(deleteReferenceMaterial.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload || "Failed to delete reference material";
      state.success = false;
    });
    builder.addCase(syncCoursesWithMaterials.fulfilled, (state, action) => {
      if (action.payload?.length > 0) {
        state.courses = action.payload;
        const coursesNames = action.payload
          .filter(c => c.courseName)
          .map(c => c.courseName);
        state.courseNames = ["All Courses", ...new Set(coursesNames)];
      }
    });
  }
});

export const { 
  resetSuccess, 
  resetError, 
  clearReferenceMaterials, 
  logout,
  updateCoursesFromCourseSlice
} = adminReferenceMaterialSlice.actions;

export default adminReferenceMaterialSlice.reducer;