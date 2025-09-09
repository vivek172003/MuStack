import React, { useState, useRef, useEffect, useCallback } from "react";
import PropTypes from "prop-types";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import LikeButton from "../like/Like";
import {
  FaUser,
  FaClock,
  FaEdit,
  FaTrash,
  FaReply,
  FaChevronUp,
  FaChevronDown,
  FaAngleDown,
} from "../../../assets/AssetsImport";

// Helper components
const LoadingSpinner = () => (
  <div className="flex justify-center py-3">
    <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-blue-500"></div>
  </div>
);

// Function to normalize ID for comparison
const normalizeId = (id) => {
  if (id === undefined || id === null) return null;
  return String(id).trim();
};

// Function to safely get user name
const getUserName = (user) => {
  if (!user) return "Unknown User";
  return user.name || user.employee_name || user.userName || "Anonymous";
};

// Function to format date in local readable format with ISO timestamp
const formatDateTime = (dateString) => {
  try {
    const date = new Date(dateString);
    if (isNaN(date)) return "Invalid Date";

    const options = {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true, // 12-hour format
    };

    return date.toLocaleDateString(undefined, options);
  } catch (error) {
    console.error("Error formatting date:", error);
    return dateString || "Unknown Date";
  }
};

// TruncatedReply component
const TruncatedReply = ({ text, maxLength = 200 }) => {
  const [expanded, setExpanded] = useState(false);

  // Make sure text is a string
  const content = typeof text === "string" ? text : String(text || "");
  const isTooLong = content.length > maxLength;

  const displayText =
    expanded || !isTooLong ? content : `${content.substring(0, maxLength)}...`;

  return (
    <div className="reply-content">
      <pre className="whitespace-pre-wrap break-words text-white bg-transparent font-sans text-base">
        {displayText}
      </pre>
      {isTooLong && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="cursor-pointer ml-2 text-blue-400 hover:text-blue-300 text-sm focus:outline-none"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
};
TruncatedReply.propTypes = {
  text: PropTypes.string,
  maxLength: PropTypes.number,
};

const QueryReplies = ({
  query,
  onReply,
  onDeleteReply,
  onEditReply,
  onLikeReply,
}) => {
  // Get Redux state
  const authState = useSelector((state) => state.auth);
  const authUser = authState?.user;

  // State
  const [isExpanded, setIsExpanded] = useState(false);

  const [repliesState, setRepliesState] = useState({
    items: [],
    page: 1,
    hasMore: false,
    total: 0,
  });

  // Track liked replies in local state to persist across expansions
  const [likedReplies, setLikedReplies] = useState({});
  console.log("Liked replies:", likedReplies);
  const [editingReply, setEditingReply] = useState(null);
  const [editReplyText, setEditReplyText] = useState("");
  const [originalReplyText, setOriginalReplyText] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);

  // Refs
  const replyContainerRef = useRef(null);

  // Helper functions for user permissions
  const getCurrentUserId = useCallback(() => {
    if (!authState || !authUser) return null;
    return normalizeId(authUser.userID);
  }, [authState, authUser]);

  const isUserAdmin = useCallback(() => {
    if (!authUser) return false;
    return authUser.role_name === "Admin" || authUser.role === "Admin";
  }, [authUser]);

  const currentUserId = getCurrentUserId();
  const isAdmin = isUserAdmin();

  const user = useSelector((state) => state.auth.user);

  const userFunctionIDs = user?.functions?.map((func) => func.functionID) || [];

  const ReplyAccess = userFunctionIDs.includes(23);

  // Permission checking functions
  const isOwner = useCallback(
    (item) => {
      if (!currentUserId) return false;
      if (!item) return false;

      // Check if the userID property is directly on the item
      if (item.userID || item.userId || item.user_id) {
        const itemUserId = normalizeId(
          item.userID || item.userId || item.user_id
        );
        return currentUserId === itemUserId;
      }

      // Then check if item.user exists and compare with that
      if (item.user) {
        const userIdFromItem = normalizeId(
          item.user.id || item.user.userID || item.user.userId
        );
        return currentUserId === userIdFromItem;
      }

      return false;
    },
    [currentUserId]
  );

  // Delete permission: Admin OR owner
  const canDelete = useCallback(
    (item) => {
      return isAdmin || isOwner(item);
    },
    [isAdmin, isOwner]
  );

  // Edit permission: ONLY owner (even admins can't edit others' content)
  const canEdit = useCallback(
    (item) => {
      return isOwner(item);
    },
    [isOwner]
  );

  // Initialize replies' liked state when the query or its replies change
  useEffect(() => {
    if (query.replies && query.replies.length > 0) {
      // Create an object mapping reply IDs to their liked state
      const initialLikedState = {};
      query.replies.forEach((reply) => {
        initialLikedState[reply.id] =
          reply.isLikedByCurrentUser || reply.isLikedByUser || false;
      });

      // Update liked replies state, but preserve any existing likes
      setLikedReplies((prevLikes) => ({
        ...prevLikes,
        ...initialLikedState,
      }));
    }
  }, [query.id, query.replies]);

  // Initialize the visible replies when queries change or a query is expanded
  // Replace the existing useEffect that updates replies with this enhanced version
  useEffect(() => {
    if (isExpanded) {
      // Get currently displayed reply IDs
      const displayedReplyIds = new Set(
        repliesState.items.map((r) => r.id || r.replyID || r.forumReplyID)
      );

      // Count total replies
      const totalReplies = query.replies?.length || 0;

      // If no replies are currently showing but there are replies in data
      if (repliesState.items.length === 0 && totalReplies > 0) {
        // Fresh load - take first 3 replies
        const initialReplies = query.replies.slice(0, 3);
        setRepliesState({
          items: initialReplies,
          page: 1,
          hasMore: totalReplies > 3,
          total: totalReplies,
          queryId: query.id,
        });
        return;
      }

      // Check for added or deleted replies
      const currentReplyIds = new Set(
        query.replies?.map((r) => r.id || r.replyID || r.forumReplyID) || []
      );

      // Detect deleted replies (in display but not in current data)
      const hasDeletedReplies = [...displayedReplyIds].some(
        (id) => !currentReplyIds.has(id)
      );

      // Detect new replies (in data but not yet in display)
      const newReplies =
        query.replies?.filter((reply) => {
          const replyId = reply.id || reply.replyID || reply.forumReplyID;
          return !displayedReplyIds.has(replyId);
        }) || [];

      // If replies were deleted or added and we're on page 1
      if (
        (hasDeletedReplies || newReplies.length > 0) &&
        repliesState.page === 1
      ) {
        // Reload the first page
        const initialReplies = query.replies?.slice(0, 3) || [];
        setRepliesState((prev) => ({
          ...prev,
          items: initialReplies,
          hasMore: totalReplies > 3,
          total: totalReplies,
        }));
        return;
      }

      // If we're showing more than the first page
      if (repliesState.page > 1) {
        // Calculate how many items we should be showing based on current page
        const itemsPerPage = 3;
        const shouldShowCount = Math.min(
          repliesState.page * itemsPerPage,
          totalReplies
        );

        // Get that many items from the current data
        const updatedItems = query.replies?.slice(0, shouldShowCount) || [];

        setRepliesState((prev) => ({
          ...prev,
          items: updatedItems,
          hasMore: updatedItems.length < totalReplies,
          total: totalReplies,
        }));
        return;
      }

      // For all other cases, just update metadata
      setRepliesState((prev) => ({
        ...prev,
        total: totalReplies,
        hasMore: prev.items.length < totalReplies,
      }));
    }
  }, [query.replies, isExpanded, query.id]);

  // Add this new effect to handle updates to replies
  useEffect(() => {
    if (isExpanded && repliesState.items.length > 0) {
      // Update existing replies with fresh data from query.replies
      const updatedItems = repliesState.items.map((loadedReply) => {
        const replyId =
          loadedReply.id || loadedReply.replyID || loadedReply.forumReplyID;
        const freshReply = query.replies?.find(
          (r) =>
            r.id === replyId ||
            r.replyID === replyId ||
            r.forumReplyID === replyId
        );

        return freshReply || loadedReply; // Use fresh data if available, else keep existing
      });

      // Only update if we have changes
      if (JSON.stringify(updatedItems) !== JSON.stringify(repliesState.items)) {
        setRepliesState((prev) => ({
          ...prev,
          items: updatedItems,
        }));
      }
    }
  }, [query.replies, isExpanded]);

  // Set up scroll event listeners for infinite loading
  useEffect(() => {
    const handleScroll = () => {
      const container = replyContainerRef.current;
      if (!container) return;

      const { scrollTop, scrollHeight, clientHeight } = container;

      // If we're near the bottom and there are more replies to load
      if (
        scrollHeight - scrollTop - clientHeight < 50 &&
        repliesState.hasMore &&
        !loadingMore
      ) {
        loadMoreReplies();
      }
    };

    // Add scroll listeners
    const container = replyContainerRef.current;
    if (container && isExpanded) {
      container.addEventListener("scroll", handleScroll);
    }

    return () => {
      // Clean up listeners
      if (container) {
        container.removeEventListener("scroll", handleScroll);
      }
    };
  }, [isExpanded, repliesState.hasMore, loadingMore]);

  // Function to load more replies
  const loadMoreReplies = async () => {
    try {
      setLoadingMore(true);

      const currentPage = repliesState.page || 1;
      const nextPage = currentPage + 1;
      const itemsPerPage = 3;

      // Simulate loading delay
      await new Promise((resolve) => setTimeout(resolve, 700));

      // Get the currently loaded reply IDs for quick lookup
      const loadedReplyIds = new Set(
        repliesState.items.map((r) => r.id || r.replyID || r.forumReplyID)
      );

      // Only add replies that haven't been loaded yet
      const newReplies = query.replies
        .filter((reply) => {
          const replyId = reply.id || reply.replyID || reply.forumReplyID;
          return !loadedReplyIds.has(replyId);
        })
        .slice(0, itemsPerPage);

      const hasMore =
        loadedReplyIds.size + newReplies.length < query.replies.length;

      setRepliesState((prev) => ({
        ...prev,
        items: [...prev.items, ...newReplies],
        page: nextPage,
        hasMore,
        total: query.replies.length,
      }));
    } catch (error) {
      console.error("Error loading more replies:", error);
    } finally {
      setLoadingMore(false);
    }
  };

  // Toggle expansion and reset states when collapsing
  const toggleExpansion = () => {
    const newExpandedState = !isExpanded;
    setIsExpanded(newExpandedState);

    // Reset states when collapsing
    if (!newExpandedState) {
      // Cancel any active editing
      if (editingReply) {
        cancelEditingReply();
      }

      // Reset pagination to initial state
      setRepliesState({
        items: [],
        page: 1,
        hasMore: false,
        total: 0,
      });

      // Reset loading state
      setLoadingMore(false);

      // Note: We intentionally keep likedReplies intact
      // so we don't lose track of which replies were liked
    }
  };

  // Start editing a reply
  const startEditingReply = (reply) => {
    const replyContent = reply.content || reply.replyText || "";
    setEditingReply(reply.id);
    setEditReplyText(replyContent);
    setOriginalReplyText(replyContent); // Store original text for comparison
  };

  // Cancel editing a reply
  const cancelEditingReply = () => {
    setEditingReply(null);
    setEditReplyText("");
    setOriginalReplyText(""); // Clear original text
  };
  // Check if the reply text has changed
  const hasReplyTextChanged = () => {
    return editReplyText.trim() !== originalReplyText.trim();
  };
  // Handle saving edited reply
  const handleSaveReply = async (replyId) => {
    try {
      const success = await onEditReply(query.id, replyId, editReplyText);
      if (success) {
        cancelEditingReply();
      }
    } catch (error) {
      console.error("Error updating reply:", error);
    }
  };

  // Handle liking a reply - now updates local state for persistence
  // Simplify the handleLikeReply function
  const handleLikeReply = (replyId, isLiked, newLikeCount) => {
    try {
      // Update local state for immediate visual feedback
      setLikedReplies((prev) => ({
        ...prev,
        [replyId]: isLiked,
      }));

      // Call parent component's handler
      onLikeReply(replyId, isLiked, newLikeCount);
    } catch (error) {
      console.error("Error updating like status:", error);

      // Revert the local state on error
      setLikedReplies((prev) => ({
        ...prev,
        [replyId]: !isLiked,
      }));
    }
  };

  return (
    <div className="p-2 bg-gray-800">
      <div className="border-b border-gray-700 mb-2" />
      <div className="flex justify-between items-center ">
        <button
          onClick={toggleExpansion}
          className="cursor-pointer flex items-center text-blue-400 hover:text-blue-300 text-sm"
        >
          {isExpanded ? (
            <>
              <FaChevronUp className="mr-1" />
              Hide Replies
            </>
          ) : (
            <>
              <FaChevronDown className="mr-1" />
              Show Replies ({query.replies?.length || 0})
            </>
          )}
        </button>
        {ReplyAccess && (
          <button
            onClick={() => onReply(query)}
            className="cursor-pointer flex items-center px-3 py-1 bg-purple-600 text-white rounded-md hover:bg-blue-700 text-sm"
          >
            <FaReply className="mr-1" />
            Reply
          </button>
        )}
      </div>

      {isExpanded && (
        <div className="mt-3">
          {!query.replies || query.replies.length === 0 ? (
            <p className="text-gray-500 italic">
              No replies yet. Be the first to reply!
            </p>
          ) : (
            <>
              <div
                ref={replyContainerRef}
                className="space-y-3 max-h-80 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800"
                style={{ scrollBehavior: "smooth" }}
              >
                {repliesState.items?.map((reply) => {
                  console.log("Reply data:", {
                    id: reply.id,
                    replyID: reply.replyID,
                    forumReplyID: reply.forumReplyID,
                    counter: reply.counter,
                    likes: reply.likes,
                    likeCount: reply.likeCount,
                    likesCounter: reply.likesCounter,
                  });
                  // Update the key part of the QueryReplies component where we extract reply data:
                  return (
                    <div
                      key={reply.replyID || reply.id}
                      className="bg-gray-700/50 rounded-lg p-3 border-l-2 border-purple-700 overflow-hidden"
                    >
                      {editingReply === (reply.replyID || reply.id) ? (
                        <div className="space-y-3">
                          <textarea
                            value={editReplyText}
                            onChange={(e) => setEditReplyText(e.target.value)}
                            className="w-full rounded-md bg-gray-700 text-white border border-gray-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 px-3 py-2"
                            rows="3"
                          ></textarea>
                          <div className="flex space-x-2 justify-end">
                            <button
                              onClick={cancelEditingReply}
                              className="cursor-pointer px-3 py-1 bg-gray-700 text-white rounded-md hover:bg-gray-600"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => {
                                if (hasReplyTextChanged()) {
                                  handleSaveReply(reply.replyID || reply.id);
                                } else {
                                  toast.info(
                                    "No changes have been made to save"
                                  );
                                }
                              }}
                              className={`px-3 py-1 ${
                                hasReplyTextChanged()
                                  ? "bg-blue-600 hover:bg-blue-700 cursor-pointer"
                                  : "bg-blue-600/50 cursor-not-allowed"
                              } text-white rounded-md`}
                              title={
                                !hasReplyTextChanged()
                                  ? "No changes have been made"
                                  : "Save your changes"
                              }
                            >
                              Save Changes
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex items-center text-sm text-white space-x-2">
                              <span className="flex items-center space-x-1 bg-green-300/50 rounded-lg px-0.5 py-0.5">
                                <FaUser className="mr-1" />
                                {reply.userName ||
                                  getUserName(reply.user) ||
                                  "Anonymous"}
                              </span>
                              <span className="flex items-center">
                                <FaClock className="mr-1" />
                                {formatDateTime(
                                  reply.updatedDate ||
                                    reply.createdDate ||
                                    reply.date ||
                                    reply.replyDate
                                )}
                              </span>
                              {/* Fix Like button props */}
                              {/*Update the LikeButton implementation in the render part:*/}
                              <LikeButton
                                replyId={
                                  reply.id ||
                                  reply.replyID ||
                                  reply.forumReplyID
                                }
                                isLiked={reply.isLikedByUser || false}
                                likeCount={
                                  reply.counter ||
                                  reply.likeCount ||
                                  reply.likesCounter ||
                                  reply.likes ||
                                  0
                                }
                                onLikeStatusChange={handleLikeReply}
                              />
                            </div>

                            <div className="flex space-x-2">
                              {canEdit(reply) && (
                                <button
                                  onClick={() => startEditingReply(reply)}
                                  className="cursor-pointer text-blue-400 hover:text-blue-300 "
                                  aria-label="Edit reply"
                                >
                                  <FaEdit />
                                </button>
                              )}
                              {canDelete(reply) && (
                                <button
                                  onClick={() =>
                                    onDeleteReply(
                                      query.id,
                                      reply.replyID || reply.id
                                    )
                                  }
                                  className="cursor-pointer text-red-400 hover:text-red-300"
                                  aria-label="Delete reply"
                                >
                                  <FaTrash />
                                </button>
                              )}
                            </div>
                          </div>
                          <TruncatedReply
                            text={reply.content || reply.replyText || ""}
                          />
                        </>
                      )}
                    </div>
                  );
                })}

                {loadingMore && <LoadingSpinner />}
              </div>

              {repliesState.hasMore && !loadingMore && (
                <div className="flex justify-center mt-3">
                  <button
                    onClick={loadMoreReplies}
                    className="cursor-pointer flex items-center text-blue-400 hover:text-blue-300 text-sm"
                  >
                    <FaAngleDown className="mr-1" />
                    Load More Replies ({repliesState.items?.length || 0} of{" "}
                    {repliesState.total || 0})
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

QueryReplies.propTypes = {
  query: PropTypes.object.isRequired,
  onReply: PropTypes.func.isRequired,
  onDeleteReply: PropTypes.func.isRequired,
  onEditReply: PropTypes.func.isRequired,
  onLikeReply: PropTypes.func.isRequired,
};

export default QueryReplies;
