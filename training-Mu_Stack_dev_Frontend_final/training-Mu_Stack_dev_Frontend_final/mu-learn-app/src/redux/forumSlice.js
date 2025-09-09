import { createSlice } from "@reduxjs/toolkit";

import {
  fetchForums,
  fetchUserQueries,
  fetchUserReplies,
  fetchCourses,
  addQuery,
  deleteQuery,
  addReply,
  likeReply,
} from "./forumThunks";

// Added lastFetchedByCourse to track course-specific caching
const initialState = {
  queries: [],
  courses: [],
  selectedCourse: null,
  loading: {
    forums: false,
    courses: false,
    actions: false,
    likes: {}, // Track individual likes by replyId
  },
  error: null,
  activeTab: "all",
  pagination: {
    all: { currentPage: 1, totalPages: 1, itemsPerPage: 5, totalItems: 0 },
    myQueries: {
      currentPage: 1,
      totalPages: 1,
      itemsPerPage: 5,
      totalItems: 0,
    },
    myReplies: {
      currentPage: 1,
      totalPages: 1,
      itemsPerPage: 5,
      totalItems: 0,
    },
  },
  cachedData: {
    all: {},
    myQueries: {},
    myReplies: {},
  },
  lastFetched: {
    all: null,
    myQueries: null,
    myReplies: null,
  },
  // Track course-specific cache freshness
  lastFetchedByCourse: {},
  refreshTrigger: 0,
};

// Helper function to update likes in a collection of queries

const updateLikeStatusOnly = (queries, replyId, isLiked) => {
  if (!Array.isArray(queries)) return;

  for (const query of queries) {
    if (!query || !Array.isArray(query.replies)) continue;

    for (const reply of query.replies) {
      if (reply.id === replyId || reply.replyID === replyId) {
        reply.isLikedByUser = isLiked;
      }
    }
  }
};
// In the updateLikesInQueries helper function
const updateLikesInQueries = (queries, replyId, isLiked, newLikeCount) => {
  if (!Array.isArray(queries)) return;

  for (const query of queries) {
    if (!query || !Array.isArray(query.replies)) continue;

    for (const reply of query.replies) {
      // Enhanced ID matching to cover all possible ID formats
      if (
        reply.id === replyId ||
        reply.replyID === replyId ||
        reply.forumReplyID === replyId
      ) {
        // Update all possible like status fields
        reply.isLikedByUser = isLiked;
        reply.isLikedByCurrentUser = isLiked;

        // Update all possible counter fields
        reply.counter = newLikeCount;
        reply.likeCount = newLikeCount;
        reply.likes = newLikeCount;
        reply.likesCounter = newLikeCount;
      }
    }
  }
};

// Helper function to update likes in all cached data
const updateLikesInCache = (cachedData, replyId, isLiked, newLikeCount) => {
  for (const tabKey of Object.keys(cachedData)) {
    const tabData = cachedData[tabKey];

    for (const pageKey of Object.keys(tabData)) {
      const cachedItems = tabData[pageKey];
      if (Array.isArray(cachedItems)) {
        updateLikesInQueries(cachedItems, replyId, isLiked, newLikeCount);
      }
    }
  }
};

// Helper function to update a specific reply
const updateReplyContent = (reply, updatedContent) => {
  reply.content = updatedContent;
  reply.replyText = updatedContent;
  reply.updatedDate = new Date().toISOString();
};

// Helper function to find and update replies in queries
const updateRepliesInQueries = (queries, queryId, replyId, updatedContent) => {
  if (!Array.isArray(queries)) return;

  for (const query of queries) {
    if (
      query &&
      (queryId === null || query.id === queryId) &&
      Array.isArray(query.replies)
    ) {
      for (const reply of query.replies) {
        if (reply.id === replyId || reply.replyID === replyId) {
          updateReplyContent(reply, updatedContent);
        }
      }
    }
  }
};

// Helper function to update replies in cache
const updateRepliesInCache = (cachedData, queryId, replyId, updatedContent) => {
  for (const tabKey of Object.keys(cachedData)) {
    const tabData = cachedData[tabKey];

    for (const pageKey of Object.keys(tabData)) {
      const cachedItems = tabData[pageKey];

      if (Array.isArray(cachedItems)) {
        updateRepliesInQueries(cachedItems, queryId, replyId, updatedContent);
      }
    }
  }
};

// Helper function to update a specific reply
const updateReplyInData = (reply, replyId, updater) => {
  if (reply.id === replyId || reply.replyID === replyId) {
    updater(reply);
  }
};

// Helper function to find and update replies in a query
const updateRepliesInQuery = (query, queryId, replyId, updater) => {
  // Skip if query doesn't match or has no replies
  if (
    !query ||
    (queryId && query.id !== queryId) ||
    !Array.isArray(query.replies)
  )
    return;

  // Update matching replies
  for (const reply of query.replies) {
    updateReplyInData(reply, replyId, updater);
  }
};

// Helper function to update replies in an array of queries
const updateQueriesReplies = (queries, queryId, replyId, updater) => {
  if (!Array.isArray(queries)) return;

  for (const query of queries) {
    updateRepliesInQuery(query, queryId, replyId, updater);
  }
};

// Helper function to update replies in all cached data
const updateCachedReplies = (cachedData, queryId, replyId, updater) => {
  for (const tabKey of Object.keys(cachedData)) {
    const tabData = cachedData[tabKey];

    for (const pageKey of Object.keys(tabData)) {
      const cachedItems = tabData[pageKey];

      if (Array.isArray(cachedItems)) {
        updateQueriesReplies(cachedItems, queryId, replyId, updater);
      }
    }
  }
};

// Helper to update a query in the cached data
const updateQueryInCachedData = (cachedData, queryId, updater) => {
  for (const tabKey of Object.keys(cachedData)) {
    const tabData = cachedData[tabKey];

    for (const pageKey of Object.keys(tabData)) {
      const cachedItems = tabData[pageKey];

      if (!Array.isArray(cachedItems)) continue;

      // Find and update the query
      for (let i = 0; i < cachedItems.length; i++) {
        if (cachedItems[i] && cachedItems[i].id === queryId) {
          cachedItems[i] = updater(cachedItems[i]);
        }
      }
    }
  }
};

// Helper to add a reply to a specific query
const addReplyToQuery = (query, queryId, reply) => {
  if (query.id === queryId) {
    return {
      ...query,
      replies: [...(query.replies || []), reply],
    };
  }
  return query;
};

// Helper to filter replies in a single query
const filterRepliesFromQuery = (query, queryId, replyId) => {
  if (query && query.id === queryId && Array.isArray(query.replies)) {
    query.replies = query.replies.filter(
      (reply) => reply.id !== replyId && reply.replyID !== replyId
    );
  }
};

// Helper to filter replies in an array of queries
const filterRepliesFromQueries = (queries, queryId, replyId) => {
  if (!Array.isArray(queries)) return;

  for (const query of queries) {
    filterRepliesFromQuery(query, queryId, replyId);
  }
};

// Helper to remove replies from all cached data
const removeRepliesFromCache = (cachedData, queryId, replyId) => {
  for (const tabKey of Object.keys(cachedData)) {
    const tabData = cachedData[tabKey];

    for (const pageKey of Object.keys(tabData)) {
      const cachedItems = tabData[pageKey];

      if (Array.isArray(cachedItems)) {
        filterRepliesFromQueries(cachedItems, queryId, replyId);
      }
    }
  }
};

const forumSlice = createSlice({
  name: "forum",
  initialState,
  reducers: {
    setActiveTab: (state, action) => {
      state.activeTab = action.payload;
      state.error = null; // Clear any previous errors
    },

    // Improved setSelectedCourse to use cached data when available
    setSelectedCourse: (state, action) => {
      console.log(
        `Changing course filter from ${state.selectedCourse} to ${action.payload}`
      );

      const previousCourse = state.selectedCourse;
      state.selectedCourse = action.payload;

      // When changing courses, always reset to page 1
      if (previousCourse !== action.payload) {
        state.pagination.all.currentPage = 1;

        const courseId = action.payload === "all" ? "all" : action.payload;
        const itemsPerPage = state.pagination.all.itemsPerPage;

        // Create cache key for the selected course's page 1
        const cacheKey =
          courseId === "all"
            ? `1_${itemsPerPage}`
            : `${courseId}_1_${itemsPerPage}`;

        console.log(`Looking for cached data with key: ${cacheKey}`);

        // Check if we already have cached data for this course
        if (
          state.cachedData.all[cacheKey] &&
          Array.isArray(state.cachedData.all[cacheKey])
        ) {
          console.log(
            `Found cached data for ${courseId} course, using it without API call`
          );

          // Use the cached data directly
          state.queries = state.cachedData.all[cacheKey];

          // Get cached pagination data for this course
          const metaKey = `${courseId}_meta`;
          if (state.cachedData.all[metaKey]) {
            console.log(
              `Using cached pagination data for ${courseId}: items=${state.cachedData.all[metaKey].totalItems}`
            );
            state.pagination.all.totalPages =
              state.cachedData.all[metaKey].totalPages || 1;
            state.pagination.all.totalItems =
              state.cachedData.all[metaKey].totalItems || 0;
          }
        } else {
          console.log(
            `No cached data found for ${courseId} course, will need to fetch from API`
          );
          // We don't have cached data for this course, force a refresh
          // But don't modify existing data until new data arrives
        }
      }
    },

    // Updated setCurrentPage with better cache handling
    setCurrentPage: (state, action) => {
      const { tab, page } = action.payload;
      if (state.pagination[tab]) {
        state.pagination[tab].currentPage = page;

        // Save pagination to localStorage
        try {
          const paginationStorage = JSON.parse(
            localStorage.getItem("forumPagination") || "{}"
          );
          paginationStorage[tab] = {
            ...paginationStorage[tab],
            currentPage: page,
          };
          localStorage.setItem(
            "forumPagination",
            JSON.stringify(paginationStorage)
          );
        } catch (err) {
          console.error("Failed to save pagination to localStorage", err);
        }
      }
    },

    // Updated setItemsPerPage to invalidate cache properly
    setItemsPerPage: (state, action) => {
      const { tab, itemsPerPage } = action.payload;
      if (state.pagination[tab]) {
        // Store previous value to check if it changed
        const previousItemsPerPage = state.pagination[tab].itemsPerPage;

        // Update the pagination settings
        state.pagination[tab].itemsPerPage = itemsPerPage;
        state.pagination[tab].currentPage = 1; // Reset to first page on change

        // Force cache invalidation when items per page changes
        if (previousItemsPerPage !== itemsPerPage) {
          console.log(
            `Items per page changed from ${previousItemsPerPage} to ${itemsPerPage}, invalidating cache`
          );
          state.lastFetched[tab] = null; // Invalidate cache to force new API call

          // Also clear the cached data for this tab to force refresh
          state.cachedData[tab] = {};

          // Clear course-specific cache info too
          state.lastFetchedByCourse = {};
        }

        // Save pagination to localStorage
        try {
          const paginationStorage = JSON.parse(
            localStorage.getItem("forumPagination") || "{}"
          );
          paginationStorage[tab] = {
            ...paginationStorage[tab],
            itemsPerPage,
            currentPage: 1,
          };
          localStorage.setItem(
            "forumPagination",
            JSON.stringify(paginationStorage)
          );
        } catch (err) {
          console.error("Failed to save pagination to localStorage", err);
        }
      }
    },

    // Initialize pagination settings from localStorage
    initPaginationFromStorage: (state) => {
      try {
        const savedPagination = JSON.parse(
          localStorage.getItem("forumPagination") || "{}"
        );

        Object.keys(savedPagination).forEach((tab) => {
          if (state.pagination[tab]) {
            const saved = savedPagination[tab];
            if (saved.currentPage)
              state.pagination[tab].currentPage = saved.currentPage;
            if (saved.itemsPerPage)
              state.pagination[tab].itemsPerPage = saved.itemsPerPage;
          }
        });
      } catch (err) {
        console.error("Failed to load pagination from localStorage", err);
      }
    },

    // Force a refresh by invalidating the cache
    triggerRefresh: (state) => {
      console.log("Forcing data refresh");
      state.refreshTrigger = Date.now();
      state.lastFetched = {
        all: null,
        myQueries: null,
        myReplies: null,
      };
      state.lastFetchedByCourse = {};
    },

    // Use cached data without making API call
    applyCachedData: (state, action) => {
      const { tab, data, totalPages, totalItems } = action.payload;
      if (Array.isArray(data)) {
        state.queries = data;
        console.log(`Using cached data for ${tab} with ${data.length} items`);

        // Update pagination if provided
        if (totalPages !== undefined) {
          state.pagination[tab].totalPages = totalPages;
        }
        if (totalItems !== undefined) {
          state.pagination[tab].totalItems = totalItems;
        }
      }
    },

    // Add this new action to store course-specific metadata
    setCourseMetadata: (state, action) => {
      const { courseId, totalItems, totalPages } = action.payload;
      const metaKey = `${courseId}_meta`;

      // Store course metadata in cache
      state.cachedData.all[metaKey] = {
        totalItems,
        totalPages,
        lastUpdated: Date.now(),
      };

      console.log(
        `Stored metadata for course ${courseId}: items=${totalItems}, pages=${totalPages}`
      );
    },

    // Main reducer with reduced nesting
    updateReplyLikeStatus: (state, action) => {
      const { replyId, isLiked, newLikeCount } = action.payload;

      // Set loading state for this reply
      if (!state.loading.likes) {
        state.loading.likes = {};
      }
      state.loading.likes[replyId] = true;

      // Update in current display data
      updateLikesInQueries(state.queries, replyId, isLiked, newLikeCount);

      // Update in cached data
      updateLikesInCache(state.cachedData, replyId, isLiked, newLikeCount);
    },

    // Optimistic updates for forum actions
    optimisticAddQuery: (state, action) => {
      const { newQuery } = action.payload;

      // Add to current display data at the beginning for immediate feedback
      state.queries = [newQuery, ...state.queries];

      // If we're in "all" tab with the matching course filter, add to cache
      if (state.activeTab === "all") {
        const courseKey =
          newQuery.courseID === parseInt(state.selectedCourse) ||
          !state.selectedCourse ||
          state.selectedCourse === "all";

        if (courseKey) {
          // Add to all cache entries for current tab that match the course filter
          Object.keys(state.cachedData.all).forEach((key) => {
            // Only add to array caches, not metadata entries
            if (key.endsWith("_meta")) return;

            const courseMatch =
              state.selectedCourse === "all" ||
              key.startsWith(state.selectedCourse + "_");

            if (courseMatch && Array.isArray(state.cachedData.all[key])) {
              state.cachedData.all[key] = [
                newQuery,
                ...state.cachedData.all[key],
              ];
            }
          });
        }
      }

      // If in myQueries tab, add to that cache too
      if (state.activeTab === "myQueries") {
        Object.keys(state.cachedData.myQueries).forEach((key) => {
          if (
            !key.endsWith("_meta") &&
            Array.isArray(state.cachedData.myQueries[key])
          ) {
            state.cachedData.myQueries[key] = [
              newQuery,
              ...state.cachedData.myQueries[key],
            ];
          }
        });
      }

      // Update pagination - increment total items
      state.pagination[state.activeTab].totalItems += 1;
    },

    optimisticDeleteQuery: (state, action) => {
      const { queryId } = action.payload;

      // Remove from current display data
      state.queries = state.queries.filter((query) => query.id !== queryId);

      // Remove from all cached data with safety checks
      Object.keys(state.cachedData).forEach((tabKey) => {
        Object.keys(state.cachedData[tabKey]).forEach((pageKey) => {
          const cachedItems = state.cachedData[tabKey][pageKey];

          if (Array.isArray(cachedItems)) {
            // Only call filter if it's an array
            state.cachedData[tabKey][pageKey] = cachedItems.filter(
              (query) => query && query.id !== queryId
            );
          }
        });
      });

      // Decrement total items in pagination
      const tabKey = state.activeTab;
      if (state.pagination[tabKey] && state.pagination[tabKey].totalItems > 0) {
        state.pagination[tabKey].totalItems -= 1;
      }
    },

    optimisticEditQuery: (state, action) => {
      const { queryId, updatedTitle, updatedDescription } = action.payload;

      // Update in current display data
      // state.queries.forEach((query) => {
      //   if (query.id === queryId) {
      //     query.title = updatedTitle;
      //     query.description = updatedDescription;
      //     query.updatedDate = new Date().toISOString();
      //   }
      // });
      state.queries.forEach((query) => {
        if (query && query.id === queryId) {
          query.title = updatedTitle;
          query.description = updatedDescription;
          query.updatedDate = new Date().toISOString();
        }
      });

      // Update in all cached data with safety checks
      Object.keys(state.cachedData).forEach((tabKey) => {
        Object.keys(state.cachedData[tabKey]).forEach((pageKey) => {
          const cachedItems = state.cachedData[tabKey][pageKey];

          if (Array.isArray(cachedItems)) {
            cachedItems.forEach((query) => {
              if (query && query.id === queryId) {
                query.title = updatedTitle;
                query.description = updatedDescription;
                query.updatedDate = new Date().toISOString();
              }
            });
          }
        });
      });
    },

    optimisticAddReply: (state, action) => {
      const { queryId, newReply } = action.payload;

      // Add to current display data
      state.queries.forEach((query) => {
        if (query && query.id === queryId) {
          query.replies = Array.isArray(query.replies)
            ? [...query.replies, newReply]
            : [newReply];
        }
      });

      // Add to all cached data with safety checks
      Object.keys(state.cachedData).forEach((tabKey) => {
        Object.keys(state.cachedData[tabKey]).forEach((pageKey) => {
          const cachedItems = state.cachedData[tabKey][pageKey];

          if (Array.isArray(cachedItems)) {
            cachedItems.forEach((query) => {
              if (query && query.id === queryId) {
                query.replies = Array.isArray(query.replies)
                  ? [...query.replies, newReply]
                  : [newReply];
              }
            });
          }
        });
      });
    },

    // Your refactored reducer with reduced nesting
    optimisticEditReply: (state, action) => {
      const { queryId, replyId, updatedContent } = action.payload;

      // Update in current display data
      updateRepliesInQueries(state.queries, queryId, replyId, updatedContent);

      // Update in all cached data
      updateRepliesInCache(state.cachedData, queryId, replyId, updatedContent);
    },

    // Now your reducer is much simpler:
    optimisticDeleteReply: (state, action) => {
      const { queryId, replyId } = action.payload;

      // Remove from current display data (convert forEach to for...of to avoid callback nesting)
      for (const query of state.queries) {
        filterRepliesFromQuery(query, queryId, replyId);
      }

      // Remove from all cached data using the helper function
      removeRepliesFromCache(state.cachedData, queryId, replyId);
    },
    clearForumData: (state) => {
      console.log("Clearing forum data on user change");
      // Reset to initial state except for courses list which can be preserved
      const preservedCourses = [...state.courses];
      Object.assign(state, initialState);
      state.courses = preservedCourses;
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(addReply.pending, (state) => {
        state.loading.actions = true;
      })
      // In the extraReducers section:
      // Refactored addReply.fulfilled case
      // In the addReply.fulfilled handler:
      .addCase(addReply.fulfilled, (state, action) => {
        const { queryId, newReply, forumReplyId } = action.payload;
        const updatedReply = { ...newReply, id: forumReplyId };

        // Update queries in current view
        state.queries = state.queries.map((query) =>
          query.id === queryId
            ? {
                ...query,
                replies: [...(query.replies || []), updatedReply],
              }
            : query
        );

        // Update in all cached tabs
        updateQueryInCachedData(state.cachedData, queryId, (query) =>
          addReplyToQuery(query, queryId, updatedReply)
        );

        // Special handling for "myReplies" tab
        // Find the query this reply belongs to
        const queryWithReply = state.queries.find((q) => q.id === queryId);

        if (queryWithReply) {
          // Check if this query already exists in myReplies cache
          let queryExistsInMyReplies = false;

          // For each page in myReplies cache
          Object.keys(state.cachedData.myReplies).forEach((key) => {
            if (key.endsWith("_meta")) return;

            const queriesInPage = state.cachedData.myReplies[key] || [];
            if (queriesInPage.some((q) => q.id === queryId)) {
              queryExistsInMyReplies = true;
            }
          });

          // If query doesn't exist in myReplies, add it to the first page
          if (!queryExistsInMyReplies) {
            const firstPageKey = `1_${state.pagination.myReplies.itemsPerPage}`;

            if (!state.cachedData.myReplies[firstPageKey]) {
              state.cachedData.myReplies[firstPageKey] = [];
            }

            // Add a copy of the query with just this reply
            state.cachedData.myReplies[firstPageKey].unshift({
              ...queryWithReply,
              replies: [updatedReply],
            });

            // Update pagination for myReplies
            state.pagination.myReplies.totalItems += 1;
          }
        }
      })
      .addCase(addReply.rejected, (state, action) => {
        state.loading.actions = false;
        // state.error = action.payload || "Failed to add reply";
        // Don't modify any other state on rejection
      })

      // Forum loading states
      .addCase(fetchForums.pending, (state) => {
        state.loading.forums = true;
        state.error = null;
      })
      .addCase(fetchForums.fulfilled, (state, action) => {
        state.loading.forums = false;
        state.queries = action.payload.forums;

        // Cache the data using the composite key
        const cacheKey =
          action.payload.cacheKey ||
          `${action.meta.arg.currentPage}_${action.meta.arg.itemsPerPage}`;
        console.log(
          `Caching forums data with key: ${cacheKey}, items: ${action.payload.forums.length}`
        );
        state.cachedData.all[cacheKey] = action.payload.forums;

        // Store last fetched time both globally and for this specific course
        state.lastFetched.all = new Date().getTime();

        // Extract course ID from cache key for course-specific caching
        const courseIdRegex = /^([^_]+)/;
        const courseIdMatch = courseIdRegex.exec(cacheKey);
        if (courseIdMatch) {
          const courseId = courseIdMatch[1];
          state.lastFetchedByCourse[courseId] = new Date().getTime();
          console.log(`Updated last fetch time for course ${courseId}`);
        }

        // Update pagination info
        if (action.payload.meta) {
          state.pagination.all.totalPages = action.payload.meta.totalPages || 1;
          state.pagination.all.totalItems = action.payload.meta.totalItems || 0;

          // Store course-specific pagination info
          const courseId = action.meta.arg.selectedCourse || "all";
          const metaKey = `${courseId}_meta`;
          state.cachedData.all[metaKey] = {
            totalPages: action.payload.meta.totalPages || 1,
            totalItems: action.payload.meta.totalItems || 0,
            lastUpdated: new Date().getTime(),
          };

          console.log(
            `Stored pagination for course ${courseId}: items=${action.payload.meta.totalItems}, pages=${action.payload.meta.totalPages}`
          );
        }
      })
      .addCase(fetchForums.rejected, (state, action) => {
        state.loading.forums = false;
        state.error = action.payload || "Failed to load forums";
      })

      // My Queries loading states
      .addCase(fetchUserQueries.pending, (state) => {
        state.loading.forums = true;
        state.error = null;
      })
      .addCase(fetchUserQueries.fulfilled, (state, action) => {
        state.loading.forums = false;
        state.queries = action.payload.forums;

        // Cache the data
        const cacheKey = `${action.meta.arg.currentPage}_${action.meta.arg.itemsPerPage}`;
        state.cachedData.myQueries[cacheKey] = action.payload.forums;
        state.lastFetched.myQueries = new Date().getTime();

        // Update pagination
        if (action.payload.meta) {
          state.pagination.myQueries.totalPages =
            action.payload.meta.totalPages || 1;
          state.pagination.myQueries.totalItems =
            action.payload.meta.totalItems || 0;
        }
      })
      .addCase(fetchUserQueries.rejected, (state, action) => {
        state.loading.forums = false;
        state.error = action.payload || "Failed to load your queries";
      })

      // My Replies loading states
      .addCase(fetchUserReplies.pending, (state) => {
        state.loading.forums = true;
        state.error = null;
      })
      .addCase(fetchUserReplies.fulfilled, (state, action) => {
        state.loading.forums = false;
        state.queries = action.payload.forums;

        // Cache the data
        const cacheKey = `${action.meta.arg.currentPage}_${action.meta.arg.itemsPerPage}`;
        state.cachedData.myReplies[cacheKey] = action.payload.forums;
        state.lastFetched.myReplies = new Date().getTime();

        // Update pagination
        if (action.payload.meta) {
          state.pagination.myReplies.totalPages =
            action.payload.meta.totalPages || 1;
          state.pagination.myReplies.totalItems =
            action.payload.meta.totalItems || 0;
        }
      })
      .addCase(fetchUserReplies.rejected, (state, action) => {
        state.loading.forums = false;
        state.error = action.payload || "Failed to load your replies";
      })

      // Fetch Courses
      .addCase(fetchCourses.pending, (state) => {
        state.loading.courses = true;
      })
      .addCase(fetchCourses.fulfilled, (state, action) => {
        state.loading.courses = false;
        state.courses = action.payload;
      })
      .addCase(fetchCourses.rejected, (state, action) => {
        state.loading.courses = false;
        console.error("Failed to fetch courses:", action.payload);
      })

      // Add query
      .addCase(addQuery.pending, (state) => {
        state.loading.actions = true;
      })
      // Find the addQuery.fulfilled case in the extraReducers section and replace it with this:

      .addCase(addQuery.fulfilled, (state, action) => {
        state.loading.actions = false;
        // Add the new query with API-provided ID to the current display data
        state.queries = [action.payload, ...state.queries];

        // Check if the course already exists in the courses list
        const newCourseID = action.payload.courseID;
        const courseExists = state.courses.some(
          (course) =>
            course.courseId == newCourseID ||
            course.courseID == newCourseID ||
            course.id == newCourseID
        );

        // If the course doesn't exist, add it to the courses list
        if (!courseExists && newCourseID && action.payload.courseName) {
          state.courses.push({
            courseId: newCourseID,
            courseName: action.payload.courseName,
          });
          console.log(
            `Added new course to dropdown: ${action.payload.courseName} (ID: ${newCourseID})`
          );
        }

        // Update cache
        const courseKey =
          action.payload.courseID === parseInt(state.selectedCourse) ||
          !state.selectedCourse ||
          state.selectedCourse === "all";

        // Always update all tab cache if course matches
        if (courseKey) {
          Object.keys(state.cachedData.all).forEach((key) => {
            if (
              !key.endsWith("_meta") &&
              Array.isArray(state.cachedData.all[key])
            ) {
              state.cachedData.all[key] = [
                action.payload,
                ...state.cachedData.all[key],
              ];
            }
          });
        }

        // ALWAYS update myQueries cache regardless of active tab
        Object.keys(state.cachedData.myQueries).forEach((key) => {
          if (
            !key.endsWith("_meta") &&
            Array.isArray(state.cachedData.myQueries[key])
          ) {
            state.cachedData.myQueries[key] = [
              action.payload,
              ...state.cachedData.myQueries[key],
            ];
          }
        });

        // Update pagination for both tabs
        state.pagination.all.totalItems += 1;
        state.pagination.myQueries.totalItems += 1;
      })
      .addCase(addQuery.rejected, (state) => {
        state.loading.actions = false;
      })

      // Delete query
      .addCase(deleteQuery.pending, (state) => {
        state.loading.actions = true;
      })
      .addCase(deleteQuery.fulfilled, (state) => {
        state.loading.actions = false;
        // No need to update state here, the optimistic update already did it
      })
      .addCase(deleteQuery.rejected, (state) => {
        state.loading.actions = false;
      })

      // Like reply
      .addCase(likeReply.pending, (state, action) => {
        // Set loading state for the specific reply
        if (!state.loading.likes) {
          state.loading.likes = {};
        }
        state.loading.likes[action.meta.arg.replyId] = true;
      })
      // Refactored likeReply.fulfilled case
      .addCase(likeReply.fulfilled, (state, action) => {
        const { replyId, isLiked, newLikeCount } = action.payload;

        // Only update the count if API returned a value
        // This prevents double counting with the optimistic update
        if (newLikeCount !== null) {
          updateLikesInQueries(state.queries, replyId, isLiked, newLikeCount);
          updateLikesInCache(state.cachedData, replyId, isLiked, newLikeCount);
        } else {
          // Just update the like status without modifying the count again
          updateLikeStatusOnly(state.queries, replyId, isLiked);
          updateLikeStatusOnly(state.cachedData, replyId, isLiked);
        }

        state.loading.likes[replyId] = false;
      })
      // Refactored likeReply.rejected case
      .addCase(likeReply.rejected, (state, action) => {
        // Clear loading state
        const replyId = action.meta.arg.replyId;
        if (state.loading.likes) {
          state.loading.likes[replyId] = false;
        }

        // Calculate original values
        const originalIsLiked = !action.meta.arg.isLiked;
        const originalCount = action.meta.arg.isLiked
          ? action.meta.arg.newLikeCount - 1
          : action.meta.arg.newLikeCount + 1;

        // Revert to original values in current data
        updateQueriesReplies(state.queries, null, replyId, (reply) => {
          reply.isLikedByUser = originalIsLiked;
          reply.counter = originalCount;
        });

        // Revert in cached data
        updateCachedReplies(state.cachedData, null, replyId, (reply) => {
          reply.isLikedByUser = originalIsLiked;
          reply.counter = originalCount;
        });
      });
  },
});

export const {
  setActiveTab,
  setSelectedCourse,
  setCurrentPage,
  setItemsPerPage,
  triggerRefresh,
  updateReplyLikeStatus,
  initPaginationFromStorage,
  optimisticAddQuery,
  optimisticDeleteQuery,
  optimisticEditQuery,
  optimisticAddReply,
  optimisticEditReply,
  optimisticDeleteReply,
  applyCachedData,
  setCourseMetadata,
  clearForumData,
} = forumSlice.actions;

export default forumSlice.reducer;
