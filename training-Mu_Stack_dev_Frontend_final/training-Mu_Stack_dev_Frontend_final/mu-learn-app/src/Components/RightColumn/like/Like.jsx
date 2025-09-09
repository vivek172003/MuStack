import React from "react";
import PropTypes from "prop-types";
import { FaThumbsUp } from "../../../assets/AssetsImport";
import { useSelector, useDispatch } from "react-redux";
import { likeReply } from "../../../redux/forumThunks";

const LikeButton = ({
  replyId,
  isLiked: initialIsLiked,
  likeCount: initialLikeCount,
  size = "sm", // "sm", "md", or "lg"
  onLikeStatusChange = null, // Callback that will dispatch redux action
}) => {
  // Get auth state from Redux to access user ID and session
  const dispatch = useDispatch();
  const authState = useSelector((state) => state.auth);
  const isUpdating = useSelector(
    (state) => state.forum.loading.likes?.[replyId] || false
  );

  // Helper function to get user ID
  const getUserId = () => {
    if (!authState?.user) return null;
    return authState.user.userID || authState.user.id;
  };

  // Handle like toggle with optimistic update through Redux
  const handleLikeToggle = (e) => {
    // Prevent form submission if button is inside a form
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    // Prevent multiple clicks while processing or when not logged in
    if (isUpdating || !getUserId()) return;

    // Calculate new values for optimistic update
    const newIsLiked = !initialIsLiked;
    const newLikeCount = initialIsLiked
      ? Math.max(0, initialLikeCount - 1)
      : initialLikeCount + 1;

    console.log(`Toggling like for reply ${replyId}: ${newIsLiked ? 'Adding' : 'Removing'} like, new count: ${newLikeCount}`);

    // Call the parent component callback if provided
    if (onLikeStatusChange) {
      onLikeStatusChange(replyId, newIsLiked, newLikeCount);
    } else {
      // Direct dispatch if no callback provided
      dispatch(likeReply({
        replyId: replyId,
        isLiked: newIsLiked,
        newLikeCount: newLikeCount
      }));
    }
  };

  // Get appropriate classNames based on size
  const getSizeClasses = () => {
    switch (size) {
      case "lg":
        return "text-lg";
      case "md":
        return "text-md";
      default:
        return "text-sm";
    }
  };

  return (
    <div
      data-testid="like-button-wrapper"
      className={`${isUpdating ? "animate-pulse" : ""}`}
    >
      <button
        type="button"
        data-reply-like-button={replyId}
        onClick={handleLikeToggle}
        className={`flex items-center space-x-1 ${getSizeClasses()} ${
          initialIsLiked ? "text-blue-400" : "text-gray-400 hover:text-blue-300"
        } ${
          isUpdating ? "opacity-50 cursor-wait" : "cursor-pointer"
        } transition-all duration-200`}
        aria-label={initialIsLiked ? "Unlike reply" : "Like reply"}
        aria-busy={isUpdating}
        aria-pressed={initialIsLiked}
        disabled={isUpdating || !getUserId()}
      >
        <FaThumbsUp className={`${initialIsLiked ? "text-blue-400" : ""}`} />
        <span data-reply-like-count={replyId} className="ml-1">
          {initialLikeCount || 0}
        </span>
      </button>
    </div>
  );
};

LikeButton.propTypes = {
  replyId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  isLiked: PropTypes.bool.isRequired,
  likeCount: PropTypes.number.isRequired,
  size: PropTypes.oneOf(["sm", "md", "lg"]),
  onLikeStatusChange: PropTypes.func, // Callback for Redux dispatch
};

export default LikeButton;