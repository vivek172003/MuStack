import React, { useState, useEffect, useRef } from "react";
import { useSelector, useDispatch } from "react-redux";
import LeftColumn from "../../Components/LeftColumn/LeftColumn";
import RightColumn from "../../Components/RightColumn/RightColumn";
import ForumTabs from "../../ForumTabs/ForumTabs";
import ReplyPopup from "../../Components/RightColumn/ReplyPopUp/ReplyPopUp";
import DeleteConfirmationPopup from "../../Components/DeletePopUp/DeletePopUp";
import Pagination from "../../Components/Paging/Pagination/Pagination";
import ItemsPerPageSelector from "../../Components/Paging/PageSelection/PageSelector";
import { FaFilter } from "../../assets/AssetsImport";

// Import Redux actions and thunks
import {
  setActiveTab,
  setSelectedCourse,
  setCurrentPage,
  setItemsPerPage,
  updateReplyLikeStatus,
  initPaginationFromStorage,
  applyCachedData,
} from "../../redux/forumSlice";
import {
  fetchForums,
  fetchUserQueries,
  fetchUserReplies,
  fetchCourses,
  addQuery,
  deleteQuery,
  editQuery,
  addReply,
  editReply,
  deleteReply,
  likeReply,
} from "../../redux/forumThunks";

const Forum = () => {
  // Local state (only what's necessary for UI interactions)
  const [replyPopup, setReplyPopup] = useState(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [currentUserDetails, setCurrentUserDetails] = useState(null);
  const [lastSelectedCourse, setLastSelectedCourse] = useState(null);
  // Add this state variable at the top of your component with other state variables
const [paginationInitialized, setPaginationInitialized] = useState(false);


  // Use refs to prevent duplicate API calls
  const likeOperationsRef = useRef({});
  const fetchingRef = useRef(false);
  const courseChangeTimerRef = useRef(null);

  // Redux hooks
  const dispatch = useDispatch();

  // Redux state
  const {
    queries: filteredQueries,
    courses,
    selectedCourse,
    loading,
    error,
    activeTab,
    pagination,
    cachedData,
    lastFetched,
  } = useSelector((state) => state.forum);

  const currentUser = useSelector((state) => state.auth.user);
  const sessionID = currentUser?.sessionID;

  const loggedInUserString = sessionStorage.getItem("loggedInUser");
  const loggedInUser = loggedInUserString
    ? JSON.parse(loggedInUserString)
    : null;

  const userFunctionIDs =
    loggedInUser?.functions?.map((func) => func.functionID) || [];

  const ViewForumQuestionAccess = userFunctionIDs.includes(21);

  // Get pagination data for current tab
  const { currentPage, totalPages, totalItems, itemsPerPage } =
    pagination[activeTab];

  // Initialize user details
  useEffect(() => {
    if (currentUser) {
      setCurrentUserDetails({
        id: getUserId(),
        name: getCurrentUserName(),
      });
    }
  }, [currentUser]);

  // Initialize pagination from localStorage
  useEffect(() => {
    dispatch(initPaginationFromStorage());
    setPaginationInitialized(true);
  }, [dispatch]);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!isDropdownOpen) return;

    function handleClickOutside(event) {
      const dropdownContainer = document.querySelector(
        "[data-dropdown-container]"
      );
      if (dropdownContainer && !dropdownContainer.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDropdownOpen]);

  // Add this helper function before the useEffect to reduce complexity
  const createCacheKey = (
    activeTab,
    selectedCourse,
    currentPage,
    itemsPerPage
  ) => {
    if (activeTab === "all" && selectedCourse && selectedCourse !== "all") {
      return `${selectedCourse}_${currentPage}_${itemsPerPage}`;
    }
    return `${currentPage}_${itemsPerPage}`;
  };

  // Add this helper function to check if cached data exists
  // If you need different behavior for different tabs:
  const hasCachedDataFor = (cachedData, activeTab, cacheKey) => {
    if (activeTab === "all") {
      // Custom behavior for "all" tab
      return cachedData.all?.[cacheKey]?.length > 0;
    } else {
      // Custom behavior for other tabs
      return cachedData[activeTab]?.[cacheKey]?.length > 0;
    }
  };

  // Add this helper to handle data fetching
  const fetchDataForTab = (activeTab, dispatch, params) => {
    switch (activeTab) {
      case "myQueries":
        return dispatch(fetchUserQueries(params));
      case "myReplies":
        return dispatch(fetchUserReplies(params));
      default: // "all" tab
        return dispatch(fetchForums(params));
    }
  };
  useEffect(() => {
    if (!sessionID || fetchingRef.current ||!paginationInitialized ) return;

    const cacheKey = createCacheKey(
      activeTab,
      selectedCourse,
      currentPage,
      itemsPerPage
    );
    const hasCachedData = hasCachedDataFor(cachedData, activeTab, cacheKey);
    const isCacheFresh =
      lastFetched?.[activeTab] &&
      new Date().getTime() - lastFetched[activeTab] < 5 * 60 * 1000;

    console.log(
      `Cache check: tab=${activeTab}, key=${cacheKey}, hasCache=${hasCachedData}, isFresh=${isCacheFresh}`
    );

    if (!hasCachedData || !isCacheFresh) {
      console.log(
        `Fetching data: ${activeTab} tab, page ${currentPage}, course ${
          selectedCourse || "all"
        }`
      );
      fetchingRef.current = true;

      const params = { currentPage, itemsPerPage };
      if (activeTab === "all") {
        params.selectedCourse = selectedCourse;
      }

      fetchDataForTab(activeTab, dispatch, params).finally(() => {
        fetchingRef.current = false;
      });
    } else {
      console.log(`Using cached data for ${activeTab}, key=${cacheKey}`);

      // Use cached data
      if (activeTab === "all") {
        const metaKey =
          selectedCourse && selectedCourse !== "all"
            ? `${selectedCourse}_${currentPage}_${itemsPerPage}_meta`
            : `${currentPage}_${itemsPerPage}_meta`;

        const cachedMeta = cachedData[activeTab][metaKey] || {
          totalPages: pagination[activeTab].totalPages,
          totalItems: pagination[activeTab].totalItems,
        };

        dispatch(
          applyCachedData({
            tab: activeTab,
            data: cachedData[activeTab][cacheKey],
            totalPages: cachedMeta.totalPages,
            totalItems: cachedMeta.totalItems,
          })
        );
      } else {
        dispatch(
          applyCachedData({
            tab: activeTab,
            data: cachedData[activeTab][cacheKey],
          })
        );
      }
    }
  }, [
    activeTab,
    currentPage,
    itemsPerPage,
    selectedCourse,
    sessionID,
    paginationInitialized,
    dispatch,
  ]);

  //Older one ::
  useEffect(() => {
    if (selectedCourse !== lastSelectedCourse) {
      setLastSelectedCourse(selectedCourse);
      console.log(
        `Course changed from ${lastSelectedCourse} to ${selectedCourse}`
      );

      // Reset to page 1 whenever we change course filter
      if (currentPage !== 1) {
        dispatch(setCurrentPage({ tab: activeTab, page: 1 }));
      }

      // Clear any pending course change timer
      if (courseChangeTimerRef.current) {
        clearTimeout(courseChangeTimerRef.current);
      }
    }
  }, [selectedCourse, lastSelectedCourse, dispatch, activeTab, currentPage]);
  useEffect(() => {
    if (sessionID && (!courses || courses.length === 0)) {
      dispatch(fetchCourses());
    }
  }, [sessionID, dispatch, courses]);

  // Helper functions
  const getUserId = () => currentUser?.userID;
  const getCurrentUserName = () =>
    currentUser?.employeeName || currentUser?.userName;

  // Check if a course has cached data
  const hasCachedDataForCourse = (courseId) => {
    if (courseId === "all") {
      const allCachePage1Key = `1_${itemsPerPage}`;
      return !!cachedData.all?.[allCachePage1Key];
    }

    // Convert string course ID to number for consistent comparison
    const normalizedCourseId = parseInt(courseId, 10);
    const cacheKey = `${normalizedCourseId}_1_${itemsPerPage}`;
    return !!cachedData.all?.[cacheKey];
  };

  // Handle page change
  const handlePageChange = (newPage) => {
    dispatch(setCurrentPage({ tab: activeTab, page: newPage }));
  };

  // Handle items per page change
  const handleItemsPerPageChange = (newItemsPerPage) => {
    dispatch(
      setItemsPerPage({ tab: activeTab, itemsPerPage: newItemsPerPage })
    );
  };

  // Handle tab change
  const handleTabChange = (newTab) => {
    if (newTab !== "all" && newTab !== activeTab) {
      // Only reset course filter when changing to a non-all tab
      dispatch(setSelectedCourse(null));
    }
    dispatch(setActiveTab(newTab));
  };

  // Improved course selection with caching check
  // Improved course selection with caching check
  const handleCourseChange = (courseId) => {
    if (courseId !== selectedCourse) {
      console.log(`Course filter selected: ${courseId}`);

      // Clear any pending course change timer
      if (courseChangeTimerRef.current) {
        clearTimeout(courseChangeTimerRef.current);
      }

      // Using timer to debounce rapid course selections
      courseChangeTimerRef.current = setTimeout(() => {
        // Make sure course IDs are compared as numbers when checking cache
        const normalizedCourseId =
          courseId === "all" ? "all" : parseInt(courseId, 10);

        // Check if we already have data for this course
        const cacheKey =
          courseId === "all"
            ? `1_${itemsPerPage}`
            : `${normalizedCourseId}_1_${itemsPerPage}`;

        const hasCachedData = !!cachedData.all?.[cacheKey];
        console.log(
          `Course ${courseId} cache status: ${
            hasCachedData ? "Found in cache" : "Not in cache"
          }`
        );

        // Change the course filter using existing cache where possible
        dispatch(setSelectedCourse(normalizedCourseId));
      }, 100);
    } else {
      console.log(`Same course selected, ignoring: ${courseId}`);
    }
    setIsDropdownOpen(false);
  };

  // Move this helper function OUTSIDE any hook or effect, at the component level
  // but BEFORE the return statement
  const getResultContentType = () => {
    if (activeTab === "myQueries") return "questions";
    if (activeTab === "myReplies") return "replies";
    return "discussions";
  };

  const getTotalCountText = () => {
    return activeTab === "myReplies" ? " total replies" : " total discussions";
  };
  const handleLikeReply = (replyId, isLiked, newLikeCount) => {
    // Create a unique operation key
    const operationKey = `${replyId}-${isLiked}`;

    // Check if we're already processing this exact like operation
    if (loading.likes?.[replyId] || likeOperationsRef.current[operationKey]) {
      console.log(`Skipping duplicate like operation for reply ${replyId}`);
      return;
    }

    // Mark this operation as in progress (using ref for immediate update)
    likeOperationsRef.current[operationKey] = Date.now();

    // Clear this operation after a delay
    setTimeout(() => {
      delete likeOperationsRef.current[operationKey];
    }, 2000); // Prevent duplicate clicks for 2 seconds

    console.log(
      `Processing like operation for reply ${replyId}, isLiked: ${isLiked}`
    );

    // Step 1: Optimistically update UI through Redux
    dispatch(updateReplyLikeStatus({ replyId, isLiked, newLikeCount }));

    // Step 2: Make API call through Redux thunk
    dispatch(likeReply({ replyId, isLiked, newLikeCount }));
  };

  // Add query/post - with optimistic update
  // Fix handleAddQuery
  const handleAddQuery = async (title, description, courseId) => {
    // Make it clear we're working with a Promise by using Promise.resolve
    const resultAction = await Promise.resolve(
      dispatch(addQuery({ title, description, courseId }))
    );
    return addQuery.fulfilled.match(resultAction);
  };

  // Delete query/post - with optimistic update
  // Fix deleteConfirmation callbacks
  const handleDeleteQuery = async (id) => {
    setDeleteConfirmation({
      type: "query",
      message:
        "Are you sure you want to delete this question? This action cannot be undone.",
      onConfirm: async () => {
        const resultAction = await Promise.resolve(dispatch(deleteQuery(id)));
        const success = deleteQuery.fulfilled.match(resultAction);
        setDeleteConfirmation(null);
        return success;
      },
      onCancel: () => {
        setDeleteConfirmation(null);
      },
    });
  };

  // Delete reply - with optimistic update
  const handleDeleteReply = async (queryId, replyId) => {
    setDeleteConfirmation({
      type: "reply",
      message:
        "Are you sure you want to delete this reply? This action cannot be undone.",
      onConfirm: async () => {
        const resultAction = await Promise.resolve(
          dispatch(deleteReply({ queryId, replyId }))
        );

        if (deleteReply.fulfilled.match(resultAction)) {
          setDeleteConfirmation(null);
          // No need for triggerRefresh - the optimistic update already happened
          return true;
        }

        setDeleteConfirmation(null);
        return false;
      },
      onCancel: () => {
        setDeleteConfirmation(null);
      },
    });
  };

  // Add reply - with optimistic update
  // Replace the handleAddReply function with this improved version
  const handleAddReply = async (queryId, replyContent) => {
    try {
      // Basic validation
      if (!queryId || !replyContent) {
        console.error("Reply validation failed: Missing queryId or content");
        return false;
      }
      
      // Dispatch the action but handle rejection properly
      const resultAction = await dispatch(addReply({ 
        queryId, 
        replyContent
      })).unwrap().catch(error => {
        // Log the validation error but don't throw
        console.error("Reply validation failed:", error);
        return false;
      });
      
      // If we got here with a valid result, it succeeded
   // Return true only if resultAction is truthy
   return Boolean(resultAction);
    } catch (error) {
      console.error("Reply submission failed", error);
      return false;
    }
  };
  // Edit query/post - with optimistic update
  // In Forum.jsx
  // Fix handleEditQuery
  const handleEditQuery = async (queryId, updatedTitle, updatedDescription) => {
    try {
      console.log(`Editing query ${queryId} with title: ${updatedTitle}`);
      const resultAction = await Promise.resolve(
        dispatch(
          editQuery({
            queryId,
            updatedTitle,
            updatedDescription,
            courseId: selectedCourse === "all" ? null : selectedCourse,
          })
        )
      );

      // Simplified return
      return editQuery.fulfilled.match(resultAction);
    } catch (error) {
      console.error("Error in handleEditQuery:", error);
      return false;
    }
  };

  // Edit reply - with optimistic update
  // Fix handleEditReply
  const handleEditReply = async (queryId, replyId, updatedContent) => {
    const resultAction = await Promise.resolve(
      dispatch(editReply({ queryId, replyId, updatedContent }))
    );
    return editReply.fulfilled.match(resultAction);
  };

  // Helper function to determine if we have content to display
  const hasNoResults =
    !loading.forums && !error && filteredQueries?.length === 0;

  // Helper to get the correct course title to display
  const getSelectedCourseTitle = () => {
    if (!selectedCourse || selectedCourse === "all") {
      return "All Courses";
    }
    return (
      courses.find((c) => c.courseId == selectedCourse)?.courseName ||
      "Selected Course"
    );
  };

  return (
    <div className="pt-14 justify-center flex mt-10 gap-5 flex-col md:flex-row text-white p-5">
      {/* Left Column - Forums Creation */}
      <div className="w-[25%] overflow-hidden h-[50%]">
        <LeftColumn
          onAddQuery={handleAddQuery}
          activeTab={activeTab}
          onTabChange={handleTabChange}
        />
      </div>

      {/* Right Column - Forums List */}
      {ViewForumQuestionAccess ? (
        
        <div className="px-6 pt-6 w-[70%] bg-gray-800 rounded-lg h-[70%] border-2 border-gray-700 overflow-y-auto">

          {/* Tabs for All Questions, My Questions, My Replies */}

          {/* Top bar with title and page selector */}
          <div className="flex pb-6 justify-between items-center ">

          <ForumTabs
      activeTab={activeTab}
      onTabChange={(tab) => dispatch(setActiveTab(tab))}
      userPermissions={{
        ViewAllQuestions: userFunctionIDs.includes(21),
        ViewMyQuestions: userFunctionIDs.includes(41),
        ViewMyReplies: userFunctionIDs.includes(42),
      }}
    ></ForumTabs>
            {/* <h2 className="text-3xl font-bold">{getTabTitle()}</h2> */}


            {/* cousre deop down in the right column */}
            <div className="flex items-center gap-4">
              {/* Course filter dropdown - only shown for 'all' tab */}
              {activeTab === "all" && (
                <div className="flex items-center text-sm text-gray-300">
                  <label
                    className="mr-2 flex items-center"
                    htmlFor="course-filter"
                  >
                    <FaFilter className="mr-1 text-purple-500" />
                    <span>Filter by course:</span>
                  </label>
                  <div className="relative" data-dropdown-container>
                    <button
                      type="button"
                      id="course-filter"
                      onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                      className="cursor-pointer bg-gray-700 border border-gray-600 rounded py-1 px-2 focus:outline-none focus:ring-2 focus:ring-purple-500 text-white min-w-[150px] flex justify-between items-center"
                      disabled={loading.courses || loading.forums}
                      aria-haspopup="listbox"
                      aria-expanded={isDropdownOpen}
                    >
                      <span className="truncate pr-2">
                        {getSelectedCourseTitle()}
                        {selectedCourse &&
                          hasCachedDataForCourse(selectedCourse) && (
                            <span className="ml-1 text-green-400 text-xs">
                              ✓
                            </span>
                          )}
                      </span>
                      <svg
                        className={`ml-1 h-4 w-4 text-purple-500 transition-transform ${
                          isDropdownOpen ? "rotate-180" : ""
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </button>

                    {isDropdownOpen && (
                      <div className="absolute z-20 mt-1 w-full bg-gray-700 border border-gray-600 rounded shadow-lg max-h-48 overflow-y-auto">
                        <button
                          type="button"
                          className={`w-full text-left px-3 py-2 hover:bg-gray-600 flex justify-between items-center ${
                            !selectedCourse || selectedCourse === "all"
                              ? "bg-gray-600"
                              : ""
                          }`}
                          onClick={() => handleCourseChange("all")}
                        >
                          <span>All Courses</span>
                          {hasCachedDataForCourse("all") && (
                            <span className="text-green-400 text-xs">✓</span>
                          )}
                        </button>

                        {courses.map((course) => (
                          <button
                            key={`course-${course.courseId}`}
                            type="button"
                            className={`w-full text-left px-3 py-2 hover:bg-gray-600 flex justify-between items-center ${
                              selectedCourse == course.courseId
                                ? "bg-gray-600"
                                : ""
                            }`}
                            onClick={() => handleCourseChange(course.courseId)}
                          >
                            <span className="truncate">
                              {course.courseName}
                            </span>
                            {hasCachedDataForCourse(course.courseId) && (
                              <span className="text-green-400 text-xs flex-shrink-0 ml-1">
                                ✓
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {loading.courses && (
                    <div className="ml-2 w-4 h-4 rounded-full border-2 border-t-transparent border-purple-500 animate-spin"></div>
                  )}
                </div>
              )}
              <ItemsPerPageSelector
                itemsPerPage={itemsPerPage}
                onChange={handleItemsPerPageChange}
              />
            </div>
          </div>

          {/* Show loader */}
          {loading.forums && (
            <div className="flex justify-center items-center h-40">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-300"></div>
            </div>
          )}
          {/* Show no results message */}
          {hasNoResults && (
            <div className="bg-gray-700/30 p-6 rounded-md text-center">
              <p className="text-gray-400 text-lg">
                No {getResultContentType()} found.
              </p>
              {activeTab === "all" &&
                selectedCourse &&
                selectedCourse !== "all" && (
                  <p className="text-gray-500 mt-2">
                    No discussions found for this course.
                  </p>
                )}
              {activeTab === "all" &&
                (!selectedCourse || selectedCourse === "all") && (
                  <p className="text-gray-500 mt-2">
                    Be the first to start a discussion by clicking Create New
                    Post on the left.
                  </p>
                )}
            </div>
          )}

          {/* Show forums list */}
          {!loading.forums && !error && filteredQueries?.length > 0 && (
            <>
              <RightColumn
                queries={filteredQueries || []}
                onReply={(query) => setReplyPopup(query)}
                onDeleteQuery={handleDeleteQuery}
                onDeleteReply={handleDeleteReply}
                onEditQuery={handleEditQuery}
                onEditReply={handleEditReply}
                onLikeQuery={() => {}}
                onLikeReply={handleLikeReply}
                activeTab={activeTab}
                currentUser={currentUser}
                currentUserDetails={currentUserDetails}
              />

              {/* Pagination component */}
              {totalPages > 1 && (
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                />
              )}

              {/* Forum post counts */}

              <div className="text-sm text-gray-500 text-center mt-5 mb-5">
                Showing {Math.min(filteredQueries.length, itemsPerPage)} of{" "}
                {totalItems || 0}
                {getTotalCountText()}
                {activeTab === "all" &&
                  selectedCourse &&
                  selectedCourse !== "all" && (
                    <span> in {getSelectedCourseTitle()}</span>
                  )}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="px-6 pt-6 w-[70%] bg-gray-800 rounded-lg h-[70%] flex justify-center items-center">
          <p className="text-xl text-white font-semibold">
            You are not authorized to view this section.
          </p>
        </div>
      )}

      {/* Reply Popup */}
      {replyPopup && (
        <ReplyPopup
          query={replyPopup}
          onClose={() => setReplyPopup(null)}
          onSubmit={handleAddReply}
          currentUser={currentUser}
        />
      )}

      {/* Delete Confirmation Popup */}
      {deleteConfirmation && (
        <DeleteConfirmationPopup
          type={deleteConfirmation.type}
          message={deleteConfirmation.message}
          onCancel={deleteConfirmation.onCancel}
          onConfirm={deleteConfirmation.onConfirm}
        />
      )}
    </div>
  );
};

export default Forum;
