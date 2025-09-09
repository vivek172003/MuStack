import { createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { toast } from "react-toastify";
import {
  validateForumText1,
  validateForumTextDescription,
} from "../inputvalidation";
import {
  optimisticDeleteQuery,
  optimisticEditQuery,
  optimisticEditReply,
  optimisticDeleteReply,
} from "./forumSlice";
import { fetchCourses as fetchCoursesFromSlice } from './courseSlice';


// Helper function to get auth headers
const getAuthHeaders = (sessionID) => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${sessionID}`,
});

// Helper function to process API response
const processApiResponse = (responseData) => {
  if (!responseData) {
    return { forums: [], meta: {} };
  }

  let forums = [];
  let meta = responseData.meta || {};
  let userMap = {}; // To store userID -> userName mappings

  // Handle the new structure with courseDetails at the top level
  if (responseData.courseDetails && Array.isArray(responseData.courseDetails)) {
    // Flatten the nested structure: courseDetails -> userDetails -> forumDetails
    responseData.courseDetails.forEach((course) => {
      const courseID = course.courseID;
      const courseName = course.courseName;

      if (course.userDetails && Array.isArray(course.userDetails)) {
        course.userDetails.forEach((user) => {
          // Store username for quick lookup
          userMap[user.userID] = user.userName;

          if (user.forumDetails && Array.isArray(user.forumDetails)) {
            // Add courseID, courseName, and userName to each forum
            const userForums = user.forumDetails.map((forum) => ({
              ...forum,
              userName: user.userName,
              courseID: courseID,
              courseName: courseName,
              // Flatten replies from user-grouped format to flat array
              replies: flattenReplies(forum.replies),
            }));
            forums = [...forums, ...userForums];
          }
        });
      }
    });
  }
  // Keep the previous structure handling for backward compatibility
  else if (
    responseData.userDetails &&
    Array.isArray(responseData.userDetails)
  ) {
    // First, create a map of userID to userName for quick lookup
    responseData.userDetails.forEach((user) => {
      userMap[user.userID] = user.userName;
    });

    // Flatten the nested structure
    responseData.userDetails.forEach((user) => {
      if (user.courseDetails && Array.isArray(user.courseDetails)) {
        user.courseDetails.forEach((course) => {
          if (course.forumDetails && Array.isArray(course.forumDetails)) {
            // Add courseID, courseName, and userName to each forum
            const courseForums = course.forumDetails.map((forum) => ({
              ...forum,
              userName: userMap[forum.createdBy], // Add username from userMap
              courseID: course.courseID,
              courseName: course.courseName,
              // Flatten replies from user-grouped format to flat array
              replies: flattenReplies(forum.replies),
            }));
            forums = [...forums, ...courseForums];
          }
        });
      }
    });
  } else if (Array.isArray(responseData)) {
    forums = responseData;
  } else if (responseData.forums && Array.isArray(responseData.forums)) {
    forums = responseData.forums;
  }

  const standardizedForums = standardizeForumData(forums, userMap);
  return { forums: standardizedForums, meta };
};

// Helper function to flatten the user-grouped replies structure
const flattenReplies = (repliesGroupedByUser) => {
  if (!Array.isArray(repliesGroupedByUser)) return [];

  const flatReplies = [];
  repliesGroupedByUser.forEach((userGroup) => {
    if (userGroup.repliesDetails && Array.isArray(userGroup.repliesDetails)) {
      userGroup.repliesDetails.forEach((reply) => {
        flatReplies.push({
          ...reply,
          userID: userGroup.userID,
          userName: userGroup.userName,
          // Map property names to match what the frontend expects
          id: reply.forumReplyID,
          replyID: reply.forumReplyID,
          content: reply.forumReplyText,
          replyText: reply.forumReplyText,
          counter: reply.likesCounter,
          date: reply.updatedDate || reply.createdDate,
          user: {
            pk_user_id: userGroup.userID,
            employee_name: userGroup.userName,
          },
        });
      });
    }
  });

  return flatReplies;
};

// Standardize forum data to ensure consistent property access
const standardizeForumData = (forums, userMap = {}) => {
  if (!Array.isArray(forums)) {
    return [];
  }

  return forums.map((forum) => {
    // Get userName either from the forum object or from the userMap
    const userName =
      forum.userName || userMap[forum.createdBy] || "Unknown User";

    return {
      id: forum.forumID,
      title: forum.forumTitle,
      description: forum.forumText,
      userID: forum.createdBy,
      userName: userName, // Explicitly include userName
      courseID: forum.courseID,
      courseName: forum.courseName,
      updatedDate: forum.updatedDate,
      createdDate: forum.createdDate,
      date: forum.updatedDate || forum.createdDate,
      createdBy: forum.createdBy,
      updatedBy: forum.updatedBy,
      replies: Array.isArray(forum.replies) ? forum.replies : [],
      user: {
        pk_user_id: forum.createdBy,
        employee_name: userName, // Use the userName in the user object too
        name: userName,
      },
    };
  });
};

// Check if data is fresh enough or if we should refetch
const shouldFetchData = (state, tab, page, courseId = null) => {
  // Include items per page in the cache key to ensure correct data
  const itemsPerPage = state.forum.pagination[tab].itemsPerPage;

  // Make sure course ID is normalized to a number when creating cache keys
  const normalizedCourseId =
    courseId && courseId !== "all" ? parseInt(courseId, 10) : courseId;

  // Create a composite cache key for "all" tab with course filter
  let cacheKey = `${page}_${itemsPerPage}`;
  if (tab === "all" && normalizedCourseId && normalizedCourseId !== "all") {
    cacheKey = `${normalizedCourseId}_${page}_${itemsPerPage}`;
  }

  const cachedData = state.forum.cachedData[tab][cacheKey];
  const lastFetched = state.forum.lastFetched[tab];

  const noCache =
    !cachedData || !Array.isArray(cachedData) || cachedData.length === 0;
  const neverFetched = !lastFetched;

  console.log(
    `Cache check in thunk: tab=${tab}, key=${cacheKey}, hasCache=${!noCache}, hasFetch=${!neverFetched}`
  );

  if (noCache) {
    console.log(`  - No cached data found for ${tab} with key ${cacheKey}`);
    return true;
  }

  // Always refetch when course filter changes
  if (tab === "all" && courseId !== state.forum.selectedCourse) {
    console.log(
      `  - Course filter changed from ${state.forum.selectedCourse} to ${courseId}, forcing refetch`
    );
    return true;
  }

  // Always refetch on explicit cache invalidation
  if (lastFetched === null) {
    console.log(`  - Cache was explicitly invalidated for ${tab}`);
    return true;
  }

  // Refetch if last fetch was more than 5 minutes ago
  const CACHE_EXPIRY_TIME = 5 * 60 * 1000; // 5 minutes in milliseconds
  const currentTime = new Date().getTime();
  const timeSinceFetch = currentTime - lastFetched;
  const isStale = timeSinceFetch > CACHE_EXPIRY_TIME;

  console.log(
    `  - Cache age: ${Math.round(timeSinceFetch / 1000)}s, expired: ${isStale}`
  );

  return isStale;
};

export const fetchForums = createAsyncThunk(
  "forum/fetchForums",
  async (
    { currentPage, itemsPerPage, selectedCourse },
    { getState, rejectWithValue }
  ) => {
    try {
      const state = getState();

      // Create a composite cache key for course filtering including items per page
      const cacheKey =
        selectedCourse && selectedCourse !== "all"
          ? `${selectedCourse}_${currentPage}_${itemsPerPage}`
          : `${currentPage}_${itemsPerPage}`;

      console.log(
        `Fetch forums check: course=${selectedCourse}, page=${currentPage}, items=${itemsPerPage}, key=${cacheKey}`
      );

      // Check if we already have cached data with this key
      if (!shouldFetchData(state, "all", currentPage, selectedCourse)) {
        console.log(`Using cached data for forums with key ${cacheKey}`);

        // Get the pagination metadata for this specific filter
        let paginationInfo;

        if (selectedCourse && selectedCourse !== "all") {
          // For filtered view, use the metadata specific to this course if available
          const metaKey = `${selectedCourse}_1_meta`;
          paginationInfo = state.forum.cachedData.all[metaKey] || {
            totalPages: state.forum.pagination.all.totalPages,
            totalItems: state.forum.pagination.all.totalItems,
          };
        } else {
          // For all courses view, use the standard metadata
          paginationInfo = {
            totalPages: state.forum.pagination.all.totalPages,
            totalItems: state.forum.pagination.all.totalItems,
          };
        }

        return {
          forums: state.forum.cachedData.all[cacheKey],
          meta: paginationInfo,
          cacheKey: cacheKey,
        };
      }

      console.log(`Making API call for forums with key ${cacheKey}`);
      const sessionID = state.auth.user?.sessionID;

      if (!sessionID) {
        return rejectWithValue("Authentication error. Please log in again.");
      }

      // Always use the main endpoint
      const endpoint = import.meta.env.VITE_API_FORUM_BASE_URL;
      const params = { page: currentPage, limit: itemsPerPage };

      // Add courseId as query parameter if it's selected
      if (selectedCourse && selectedCourse !== "all") {
        params.courseId = selectedCourse;
        console.log(`Adding course filter parameter: courseId=${selectedCourse}`);
      } else {
        console.log(`No course filter applied`);
      }

      const response = await axios.get(endpoint, {
        headers: getAuthHeaders(sessionID),
        params: params,
      });

      const processedResponse = processApiResponse(response.data);
      console.log(
        `API response received for forums with key ${cacheKey}: ${processedResponse.forums.length} items`
      );

      // Store pagination metadata in cache as well with a special key
      if (processedResponse.meta) {
        const metaKey = `${cacheKey}_meta`;
        console.log(
          `Storing pagination metadata with key ${metaKey}: pages=${processedResponse.meta.totalPages}, items=${processedResponse.meta.totalItems}`
        );
      }

      // Return response with metadata indicating the cache key to store under
      return {
        ...processedResponse,
        cacheKey: cacheKey,
      };
    } catch (error) {
      console.error("Error fetching forums:", error);
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to load forums."
      );
    }
  }
);
 

export const fetchUserQueries = createAsyncThunk(
  "forum/fetchUserQueries",
  async ({ currentPage, itemsPerPage }, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      const sessionID = state.auth.user?.sessionID;
      const loggedInUserString = sessionStorage.getItem("loggedInUser");
      const loggedInUser = loggedInUserString ? JSON.parse(loggedInUserString) : null;
      const userFunctionIDs = loggedInUser?.functions?.map((func) => func.functionID) || [];
      const hasAccess = userFunctionIDs.includes(41); // Check for function ID 41

      if (!hasAccess) {
        return rejectWithValue("You are not authorized to view this page.");
      }

      console.log(`Fetch user queries check: page=${currentPage}`);

      // Check if we already have cached data for this page and it's fresh enough
      if (!shouldFetchData(state, "myQueries", currentPage)) {
        console.log(`Using cached data for user queries page ${currentPage}`);
        return {
          forums: state.forum.cachedData.myQueries[currentPage],
          meta: {
            totalPages: state.forum.pagination.myQueries.totalPages,
            totalItems: state.forum.pagination.myQueries.totalItems,
          },
        };
      }

      console.log(`Making API call for user queries page ${currentPage}`);

      if (!sessionID) {
        return rejectWithValue("Authentication error. Please log in again.");
      }

      const endpoint = `${import.meta.env.VITE_API_FORUM_BASE_URL}/queries`;
      const params = { page: currentPage, limit: itemsPerPage };

      const response = await axios.get(endpoint, {
        headers: getAuthHeaders(sessionID),
        params: params,
      });

      return processApiResponse(response.data);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to load your queries."
      );
    }
  }
);

// Fetch user's replies - with caching
export const fetchUserReplies = createAsyncThunk(
  "forum/fetchUserReplies",
  async ({ currentPage, itemsPerPage }, { getState, rejectWithValue }) => {
    try {
      const state = getState();

      console.log(`Fetch user replies check: page=${currentPage}`);

      // Check if we already have cached data for this page and it's fresh enough
      if (!shouldFetchData(state, "myReplies", currentPage)) {
        console.log(`Using cached data for user replies page ${currentPage}`);
        return {
          forums: state.forum.cachedData.myReplies[currentPage],
          meta: {
            totalPages: state.forum.pagination.myReplies.totalPages,
            totalItems: state.forum.pagination.myReplies.totalItems,
          },
        };
      }

      console.log(`Making API call for user replies page ${currentPage}`);
      const sessionID = state.auth.user?.sessionID;

      if (!sessionID) {
        return rejectWithValue("Authentication error. Please log in again.");
      }

      const endpoint = `${import.meta.env.VITE_API_FORUM_BASE_URL}/replies`;
      const params = { page: currentPage, limit: itemsPerPage };

      const response = await axios.get(endpoint, {
        headers: getAuthHeaders(sessionID),
        params: params,
      });

      return processApiResponse(response.data);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to load your replies."
      );
    }
  }
);

// Fetch courses for the dropdown
export const fetchCourses = createAsyncThunk(
  "forum/fetchCourses",
  async (_, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      const sessionID = state.auth.user?.sessionID;

      if (!sessionID) {
        return rejectWithValue("Authentication error. Please log in again.");
      }

      console.log("Fetching course list");
      const response = await axios.get(
        `${import.meta.env.VITE_API_FORUM_BASE_URL}/courses`,
        { headers: getAuthHeaders(sessionID) }
      );

      if (response.data.success && Array.isArray(response.data.courses)) {
        console.log(`Received ${response.data.courses.length} courses`);
        return response.data.courses;
      }

      return [];
    } catch (error) {
      toast.error("Failed to load course list");
      return rejectWithValue(error.response?.data?.message || error.message);
    }
  }
);

// Helper to validate forum inputs
const validateForumInputs = (title, description) => {
  const titleValidation = validateForumText1(title, 5, 25);
  if (!titleValidation.valid) {
    return { 
      valid: false, 
      message: `Title: ${titleValidation.message}`,
      field: 'title'
    };
  }
  
  const descriptionValidation = validateForumTextDescription(description, 25, 1000);
  if (!descriptionValidation.valid) {
    return { 
      valid: false, 
      message: `Description: ${descriptionValidation.message}`,
      field: 'description'
    };
  }
  
  return {
    valid: true,
    normalizedTitle: titleValidation.normalizedText || title.trim(),
    normalizedDescription: descriptionValidation.normalizedText || description.trim()
  };
};

// Helper to find course name from various state locations
const findCourseName = async (state, courseId, dispatch) => {
  const numericCourseId = parseInt(courseId);
  if (isNaN(numericCourseId)) {
    return null;
  }
  
  // Try forum courses first
  const forumCourse = state.forum.courses.find(
    c => c.courseId == numericCourseId || c.courseID == numericCourseId || c.id == numericCourseId
  );
  if (forumCourse) {
    return forumCourse.courseName || forumCourse.name;
  }
  
  // Try courseSlice.courses
  const courseFromSlice = state.courses.courses.find(
    c => c.courseId == numericCourseId || c.courseID == numericCourseId
  );
  if (courseFromSlice) {
    return courseFromSlice.courseName;
  }
  
  // Try courseSlice.courseDetails
  const courseDetailFromSlice = state.courses.courseDetails.find(
    c => c.courseId == numericCourseId || c.courseID == numericCourseId
  );
  if (courseDetailFromSlice) {
    return courseDetailFromSlice.courseName;
  }
  
  // Try courseSlice.adminCourses
  const adminCourseFromSlice = state.courses.adminCourses.find(
    c => c.courseId == numericCourseId || c.courseID == numericCourseId
  );
  if (adminCourseFromSlice) {
    return adminCourseFromSlice.courseName;
  }
  
  // If no courses loaded, try fetching them
  if (state.courses.courses.length === 0) {
    try {
      const sessionID = state.auth.user?.sessionID;
      await dispatch(fetchCoursesFromSlice(sessionID)).unwrap();
      
      const updatedState = getState();
      const freshCourse = updatedState.courses.courses.find(
        c => c.courseId == numericCourseId || c.courseID == numericCourseId
      );
      
      if (freshCourse) {
        return freshCourse.courseName;
      }
    } catch (err) {
      console.warn("Failed to fetch courses for name lookup:", err);
    }
  }
  
  // Last resort: placeholder name
  return `Course ${numericCourseId}`;
};



// Add a new query/post with optimistic update
// Modify the addQuery function to use courseSlice data
// Now refactor the addQuery thunk
export const addQuery = createAsyncThunk(
  "forum/addQuery",
  async ({ title, description, courseId }, { getState, rejectWithValue, dispatch }) => {
    try {
      const state = getState();
      const sessionID = state.auth.user?.sessionID;
      const userId = state.auth.user?.userID;
      
      if (!sessionID) {
        return rejectWithValue("Authentication error. Please log in again.");
      }
      
      // Validate inputs
      const validation = validateForumInputs(title, description);
      if (!validation.valid) {
        toast.error(validation.message);
        return rejectWithValue(validation.message);
      }
      
      // Get normalized content
      const { normalizedTitle, normalizedDescription } = validation;
      
      // Convert courseId to number and validate
      const numericCourseId = parseInt(courseId);
      if (isNaN(numericCourseId)) {
        const error = "Invalid course ID: must be a number";
        toast.error(error);
        return rejectWithValue(error);
      }
      
      // Find course name
      const courseName = await findCourseName(state, numericCourseId, dispatch);
      
      // Make API call with the found course name
      const payload = {
        forumTitle: normalizedTitle,
        forumText: normalizedDescription,
        courseId: numericCourseId,
        courseName: courseName
      };
      
      console.log("Sending forum create payload:", payload);
      const response = await axios.post(
        import.meta.env.VITE_API_FORUM_BASE_URL,
        payload,
        { headers: getAuthHeaders(sessionID) }
      );
      
      // Process successful response
      if (response.status === 200 || response.status === 201) {
        const forumId = response.data.forumId || response.data.pk_forum_id;
        const now = new Date().toISOString();
        const userName = state.auth.user?.employeeName || state.auth.user?.userName;
        
        const newQuery = {
          id: forumId,
          title: normalizedTitle,
          description: normalizedDescription,
          userID: userId,
          userName: userName,
          courseID: numericCourseId,
          courseName: courseName,
          createdDate: now,
          updatedDate: now,
          replies: [],
          user: {
            pk_user_id: userId,
            employee_name: userName,
          },
        };
        
        toast.success("Post created successfully!");
        return newQuery;
      }
      
  
      throw new Error("Failed to create forum post");
    } 
    catch (error) {
      console.error("Error creating forum post:", error);
      
      const errorMessage = 
        error.response?.data?.message || 
        error.message || 
        "Unknown error";
        
      toast.error("Failed to add query: " + errorMessage);
      return rejectWithValue(errorMessage);
    }
  }
);

// Delete a query/post with optimistic update
export const deleteQuery = createAsyncThunk(
  "forum/deleteQuery",
  async (queryId, { getState, rejectWithValue, dispatch }) => {
    try {
      const state = getState();
      const sessionID = state.auth.user?.sessionID;

      if (!sessionID) {
        return rejectWithValue("Authentication error. Please log in again.");
      }

      // Perform optimistic update
      console.log(`Deleting query optimistically: ID ${queryId}`);
      dispatch(optimisticDeleteQuery({ queryId }));

      // CHANGED: Send the ID in the request body instead of URL parameter
      const payload = {
        forumId: parseInt(queryId)
      };

      const response = await axios.delete(
        `${import.meta.env.VITE_API_FORUM_BASE_URL}`,
        { 
          headers: getAuthHeaders(sessionID),
          data: payload // Pass the ID in the request body
        }
      );

      if (response.status === 200 || response.status === 204) {
        toast.success("Post deleted successfully!");
        return { id: queryId };
      } else {
        throw new Error("Failed to delete forum");
      }
    } catch (error) {
      const errorMessage =
        error.response?.data?.message || error.message || "Unknown error";
      toast.error("Failed to delete query: " + errorMessage);
      return rejectWithValue(errorMessage);
    }
  }
);

// Edit a query/post with optimistic update
export const editQuery = createAsyncThunk(
  "forum/editQuery",
  async (
    { queryId, updatedTitle, updatedDescription, courseId },
    { getState, rejectWithValue, dispatch }
  ) => {
    try {
      const state = getState();
      const sessionID = state.auth.user?.sessionID; 

      if (!sessionID) {
        return rejectWithValue("Authentication error. Please log in again.");
      }

      // Find the existing query to get its current course if not provided
      const existingQuery = state.forum.queries.find(q => q.id === queryId);
      if (!existingQuery && !courseId) {
        return rejectWithValue("Query not found");
      }

      // Use provided courseId or keep the existing one
      const queryCourseId = courseId || existingQuery.courseID;
      
      // Find course information based on courseId
      const selectedCourse = state.forum.courses.find(
        c => c.courseId == queryCourseId || c.courseID == queryCourseId || c.id == queryCourseId
      );

      // Validate inputs
      const titleValidation = validateForumText1(updatedTitle, 5, 25);
      const descriptionValidation = validateForumTextDescription(
        updatedDescription,
        25,
        1000
      );

      // IMPORTANT CHANGE: Validate and show toasts here
      if (!titleValidation.valid) {
        // Show toast notification with specific validation error
        toast.error(`Title: ${titleValidation.message}`);
        return rejectWithValue(`Title: ${titleValidation.message}`);
      }
      if (!descriptionValidation.valid) {
        // Show toast notification with specific validation error
        toast.error(`Description: ${descriptionValidation.message}`);
        return rejectWithValue(`Description: ${descriptionValidation.message}`);
      }

      const normalizedTitle = titleValidation.normalizedText || updatedTitle.trim();
      const normalizedDescription =
        descriptionValidation.normalizedText || updatedDescription.trim();

      // Create a complete payload that matches what the API expects
      const payload = {
        forumId: queryId,
        forumTitle: normalizedTitle,
        forumText: normalizedDescription,
        courseId: queryCourseId,
        courseName: selectedCourse ? selectedCourse.courseName : undefined,
      };

      // Optimistic update
      dispatch(
        optimisticEditQuery({
          queryId,
          updatedTitle: normalizedTitle,
          updatedDescription: normalizedDescription,
        })
      );

      const response = await axios.put(
        `${import.meta.env.VITE_API_FORUM_BASE_URL}`,
        payload,
        { headers: getAuthHeaders(sessionID) }
      );

      // Check if the API returned an error
      if (response.data && !response.data.success) {
        toast.error(response.data.message || "Failed to update query");
        return rejectWithValue(response.data.message || "Failed to update query");
      }

      // Show success toast only here
      toast.success("Question updated successfully!");
      
      return { 
        success: true, 
        queryId,
        updatedTitle: normalizedTitle,
        updatedDescription: normalizedDescription
      };
    } catch (error) {
      console.error("Error editing query:", error);
      
      // Show error toast with detailed message
      const errorMessage = error.response?.data?.message || 
                          error.message || 
                          "Failed to update query";
      toast.error(errorMessage);
      
      return rejectWithValue(errorMessage);
    }
  }
);
// Add a reply to a query with optimistic update
export const addReply = createAsyncThunk(
  "forum/addReply",
  async ({ queryId, replyContent }, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      const sessionID = state.auth.user?.sessionID;
      const userId = state.auth.user?.userID;
      const userName =
        state.auth.user?.employeeName || state.auth.user?.userName;

      if (!sessionID) {
        return rejectWithValue("Authentication error. Please log in again.");
      }

      // Validate content
      const contentValidation = validateForumTextDescription(
        replyContent,
        25,
        1000
      );
      if (!contentValidation.valid) {
        // console.log("Replyi")
        toast.error(`Reply: ${contentValidation.message}`);
        return rejectWithValue(`Reply: ${contentValidation.message}`);
      }

      const normalizedContent =
        contentValidation.normalizedText || replyContent.trim();

      // Make API call first
      const payload = {
        forumId: parseInt(queryId),
        //userId: parseInt(userId),
        replyText: normalizedContent,
        //createdBy: parseInt(userId),
      };

      // API call first
      const response = await axios.post(
        import.meta.env.VITE_API_REPLIES,
        payload,
        { headers: getAuthHeaders(sessionID) }
      );

      if (response.status === 200 || response.status === 201) {
        // Get forumReplyId from response
        const forumReplyId = response.data.forumReplyId;

        // Create reply object with API response data
// In the addReply thunk
const newReply = {
  id: forumReplyId,
  replyID: forumReplyId,
  forumReplyID: forumReplyId, // Add this to ensure matching
  content: normalizedContent,
  replyText: normalizedContent,
  userID: userId,
  userName: userName,
  counter: 0,
  likeCount: 0,     // Add this
  likesCounter: 0,  // Add this
  likes: 0,         // Add this
  isLikedByUser: false,
  createdDate: new Date().toISOString(),
  updatedDate: new Date().toISOString(),
  user: {
    pk_user_id: userId,
    employee_name: userName,
  },
};
        toast.success("Reply added successfully!");
        return { queryId, newReply, forumReplyId };
      } else {
        throw new Error("Failed to add reply");
      }
    } catch (error) {
      const errorMessage =
        error.response?.data?.message || error.message || "Unknown error";
      toast.error("Failed to add reply: " + errorMessage);
      return rejectWithValue(errorMessage);
    }
  }
);
// Edit a reply with optimistic update
export const editReply = createAsyncThunk(
  "forum/editReply",
  async (
    { queryId, replyId, updatedContent },
    { getState, rejectWithValue, dispatch }
  ) => {
    try {
      const state = getState();
      const sessionID = state.auth.user?.sessionID;

      if (!sessionID) {
        return rejectWithValue("Authentication error. Please log in again.");
      }

      // Validate content
      const contentValidation = validateForumTextDescription(
        updatedContent,
        25,
        1000
      );
      if (!contentValidation.valid) {
        toast.error(`Reply: ${contentValidation.message}`);
        return rejectWithValue(`Reply: ${contentValidation.message}`);
      }

      const normalizedContent =
        contentValidation.normalizedText || updatedContent.trim();

      // Perform optimistic update
      console.log(
        `Editing reply optimistically: Query ID ${queryId}, Reply ID ${replyId}`
      );
      dispatch(
        optimisticEditReply({
          queryId,
          replyId,
          updatedContent: normalizedContent,
        })
      );

      const payload = {
        forumReplyId: parseInt(replyId),
        replyText: normalizedContent,
        //updatedBy: parseInt(userId),
      };

      const response = await axios.put(
        import.meta.env.VITE_API_REPLIES,
        payload,
        { headers: getAuthHeaders(sessionID) }
      );

      if (response.status === 200) {
        toast.success("Reply updated successfully!");
        return { replyId, content: normalizedContent };
      } else {
        throw new Error("Failed to update reply");
      }
    } catch (error) {
      const errorMessage =
        error.response?.data?.message || error.message || "Unknown error";
      toast.error("Failed to update reply: " + errorMessage);
      return rejectWithValue(errorMessage);
    }
  }
);

// Delete a reply with optimistic update
export const deleteReply = createAsyncThunk(
  "forum/deleteReply",
  async ({ queryId, replyId }, { getState, rejectWithValue, dispatch }) => {
    try {
      const state = getState();
      const sessionID = state.auth.user?.sessionID;

      if (!sessionID) {
        return rejectWithValue("Authentication error. Please log in again.");
      }

      // Perform optimistic update
      console.log(
        `Deleting reply optimistically: Query ID ${queryId}, Reply ID ${replyId}`
      );
      dispatch(optimisticDeleteReply({ queryId, replyId }));

      // CHANGED: Send the ID in the request body instead of URL parameter
      const payload = {
        forumReplyId: parseInt(replyId)
      };

      const response = await axios.delete(
        `${import.meta.env.VITE_API_REPLIES}`,
        { 
          headers: getAuthHeaders(sessionID),
          data: payload // Pass the ID in the request body
        }
      );

      if (response.status === 200 || response.status === 204) {
        toast.success("Reply deleted successfully!");
        return { replyId, queryId };
      } else {
        throw new Error("Failed to delete reply");
      }
    } catch (error) {
      const errorMessage =
        error.response?.data?.message || error.message || "Unknown error";
      toast.error("Failed to delete reply: " + errorMessage);
      return rejectWithValue(errorMessage);
    }
  }
);


// Updated like/unlike reply function - API first, then store update
export const likeReply = createAsyncThunk(
  "forum/likeReply",
  async ({ replyId, isLiked, newLikeCount: optimisticCount }, { getState }) => {
    try {
      const state = getState();
      const sessionID = state.auth.user?.sessionID;
      const userId = state.auth.user?.userID;
      
      if (!sessionID || !userId) {
        throw new Error("Authentication required");
      }
      
      // Prepare request body
      const requestBody = {
        forumReplyID: Number(replyId),
      };
      
      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionID}`,
      };
      
      // Make the API call without modifying the count yet
      let response;
      if (isLiked) {
        response = await axios.post(
          import.meta.env.VITE_API_REPLY_LIKES,
          requestBody,
          { headers }
        );
      } else {
        response = await axios.delete(
          import.meta.env.VITE_API_REPLY_LIKES,
          { 
            headers: headers,
            data: requestBody 
          }
        );
      }
      
      // Enhanced response handling
      let finalCount;
      
      if (response.data?.likeCount !== undefined) {
        // Use API-provided count if available
        finalCount = Number(response.data.likeCount);
      } else {
        // Use the optimistic count if API doesn't return one
        finalCount = optimisticCount;
        console.log(`API didn't return like count, using optimistic count: ${finalCount}`);
      }
        
      return {
        replyId,
        isLiked,
        newLikeCount: finalCount,
      };
    } catch (error) {
      console.error("Like operation failed:", error);
      toast.error("Failed to update like status");
      throw error;
    }
  }
);