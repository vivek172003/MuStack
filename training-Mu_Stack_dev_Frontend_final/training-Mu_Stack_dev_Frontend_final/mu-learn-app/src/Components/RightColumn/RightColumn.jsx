import React, { useState } from "react";
import { toast } from "react-toastify";
import PropTypes from "prop-types";
import { useSelector } from "react-redux";
import QueryReplies from "./QueryReply/QueryReply";
import {
  FaUser,
  FaClock,
  FaBookOpen,
  FaEdit,
  FaTrash,
} from "../../assets/AssetsImport";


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

// Function to format date in local readable format
const formatDateTime = (dateString) => {
  try {
    if (!dateString) return "Unknown Date";

    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "Invalid Date";

    // Format options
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
    return "Unknown Date";
  }
};

// Extract roles checking to a separate function
const hasRole = (userFunctionIDs, requiredFunctionID) => {
  return (
    Array.isArray(userFunctionIDs) &&
    userFunctionIDs.includes(requiredFunctionID)
  );
};

// Check if user is admin based on role name
const checkAdminRole = (role) => {
  if (!role) return false;
  const normalizedRole = String(role).toLowerCase();
  return ["admin", "adim"].includes(normalizedRole);
};

// TruncatedText component for query descriptions
const TruncatedText = ({ text, maxLength = 300 }) => {
  const [expanded, setExpanded] = useState(false);

  // Make sure text is a string
  const content = typeof text === "string" ? text : String(text || "");
  const isTooLong = content.length > maxLength;

  const displayText = 
    expanded || !isTooLong ? content : `${content.substring(0, maxLength)}...`;

  return (
    <div className="description-content">
      <pre className="text-gray-300 whitespace-pre-wrap break-words text-lg bg-transparent font-sans">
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

TruncatedText.propTypes = {
  text: PropTypes.string,
  maxLength: PropTypes.number,
};

const RightColumn = ({
  queries,
  onReply,
  onDeleteQuery,
  onDeleteReply,
  onEditQuery,
  onEditReply,
  onLikeReply,
  currentUser,
  currentUserDetails,
}) => {
  // Get Redux state directly to ensure we have the latest auth data
  const authState = useSelector((state) => state.auth);
  const authUser = authState?.user;
  const userFunctionIDs =
    authUser?.functions?.map((func) => func.functionID) || [];

  const [originalTitle, setOriginalTitle] = useState("");
  const [originalDescription, setOriginalDescription] = useState("");
  const [editingQuery, setEditingQuery] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [actionStatus, setActionStatus] = useState({
    type: null,
    message: null,
    isError: false,
  });
  console.log("actionStatus", actionStatus);

  const canUpdateForumQueries = hasRole(userFunctionIDs, 43); // Update Forum
  const canDeleteForumQuery = hasRole(userFunctionIDs, 47); // Delete Forum

  // Enhanced getCurrentUserId function
  const getCurrentUserId = () => {
    // Try getting ID from Redux first (most reliable source)
    if (authUser?.userID) {
      return normalizeId(authUser.userID);
    }

    // Fall back to props
    if (currentUserDetails?.id) {
      return normalizeId(currentUserDetails.id);
    }

    if (currentUser) {
      const propsId = currentUser.userID || currentUser.userId;
      if (propsId) {
        return normalizeId(propsId);
      }
    }

    return null;
  };

  // Improved admin detection - prioritize user_role directly from Redux auth state

  const isUserAdmin = () =>
    (authUser &&
      (checkAdminRole(authUser.role_name) || checkAdminRole(authUser.role))) ||
    (currentUser && checkAdminRole(currentUser.role)) ||
    false;

  const currentUserId = getCurrentUserId();
  const isAdmin = isUserAdmin();

  // Improved isOwner function that properly compares user IDs
  const isOwner = (item) => {
    if (!currentUserId || !item) return false;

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
  };

  const canDelete = (item) => {
    // Admin can delete anything
    if (isAdmin) {
      return true;
    }

    // Non-admin can only delete their own content
    return isOwner(item);
  };

  // Edit permission: ONLY owner (even admins can't edit others' content)
  const canEdit = (item) => {
    return isOwner(item);
  };

  // Function to start editing a query
  const startEditingQuery = (query) => {
    setEditingQuery(query.id);
    setEditTitle(query.title || "");
    setEditDescription(query.description || "");
    setOriginalTitle(query.title || "");
    setOriginalDescription(query.description || "");
  };

  // Function to cancel editing a query
  const cancelEditingQuery = () => {
    setEditingQuery(null);
    setEditTitle("");
    setEditDescription("");
    setOriginalTitle("");
    setOriginalDescription("");
  };

  // Function to check if the query has been modified
  const hasQueryChanged = () => {
    return (
      editTitle.trim() !== originalTitle.trim() ||
      editDescription.trim() !== originalDescription.trim()
    );
  };

  // Function to save edited query
  const handleSaveQuery = async (queryId) => {
    if (!hasQueryChanged()) {
      toast.info("No changes have been made to save");
      return false;
    }

    try {
      // Call the onEditQuery function and await its result
      const success = await onEditQuery(queryId, editTitle, editDescription);

      if (success) {
        setActionStatus({
          type: "success",
          message: "Question updated successfully",
          isError: false,
        });

        // Reset form state
        cancelEditingQuery();
        return true;
      }

      setActionStatus({
        type: "error",
        message: "Failed to update question",
        isError: true,
      });
      return false;
    } catch (error) {
      console.error("Error updating query:", error);
      const errorMessage = error?.message || "An error occurred while updating";

      setActionStatus({
        type: "error",
        message: errorMessage,
        isError: true,
      });
      toast.error(errorMessage);
      return false;
    }
  };

  // Render edit form for a query
  const renderEditForm = (query) => (
    <div className="space-y-2">
      <input
        type="text"
        value={editTitle}
        onChange={(e) => setEditTitle(e.target.value)}
        className="w-full rounded-md bg-gray-700 text-white border border-gray-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 px-3 py-2"
        aria-label="Edit title"
      />
      <textarea
        value={editDescription}
        onChange={(e) => setEditDescription(e.target.value)}
        className="w-full rounded-md bg-gray-700 text-white border border-gray-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 px-3 py-2"
        rows="4"
        aria-label="Edit description"
      ></textarea>
      <div className="flex space-x-2 justify-end">
        <button
          onClick={cancelEditingQuery}
          className="cursor-pointer px-3 py-1 bg-gray-700 text-white rounded-md hover:bg-gray-600"
          aria-label="Cancel editing"
        >
          Cancel
        </button>
        <button
          onClick={() => handleSaveQuery(query.id)}
          className={`px-3 py-1 ${
            hasQueryChanged()
              ? "bg-blue-600 hover:bg-blue-700"
              : "bg-blue-600/50 cursor-not-allowed"
          } text-white rounded-md`}
          title={
            !hasQueryChanged()
              ? "No changes have been made"
              : "Save your changes"
          }
          disabled={!hasQueryChanged()}
          aria-label="Save changes"
        >
          Save Changes
        </button>
      </div>
    </div>
  );

  // Render query content (non-edit mode)
  const renderQueryContent = (query) => (
    <>
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-xl font-bold text-purple-400">
          <span className="text-lg font-bold text-red-600">Q. </span>
          {query.title}
        </h3>

        <div className="flex space-x-2">
          {canUpdateForumQueries && canEdit(query) && (
            <button
              onClick={() => startEditingQuery(query)}
              className="cursor-pointer text-blue-400 hover:text-blue-300"
              aria-label="Edit post"
            >
              <FaEdit />
            </button>
          )}

          {canDeleteForumQuery && canDelete(query) && (
            <button
              onClick={() => onDeleteQuery(query.id)}
              className="cursor-pointer text-red-600 text-sm bg-white p-1 rounded-full"
              aria-label="Delete post"
            >
              <FaTrash />
            </button>
          )}
        </div>
      </div>
      {/* <div className="border-b border-gray-700 mb-2" /> */}

      <div className="flex flex-wrap text-white mb-2 space-x-3 text-sm pt-2 pb-2">
        <span className="flex gap-1 px-1.5 items-center text-sm bg-purple-300/50 rounded-lg">
          <FaUser className="text-sm" />
          {getUserName(query.user)}
        </span>
        <span className="flex gap-1 items-center text-sm">
          <FaClock className="text-sm" />
          {formatDateTime(query.date || query.updatedDate || query.createdDate)}
        </span>
        {query.courseName && (
          <span className="flex gap-1 text-sm items-center bg-yellow-400/50 rounded-lg px-1.5">
            <FaBookOpen className="text-sm" />
            {query.courseName}
          </span>
        )}
      </div>
      {/* <div className="border-b border-gray-700 mb-2" /> */}

      <div className="pb-2">
      <TruncatedText text={query.description} maxLength={300} />
    </div>
      {/* <div className="border-b border-gray-700 mb-2" /> */}
    </>
  );

  return (
    <div className="space-y-6 overflow-auto h-[55vh] border-1 border-gray-700 rounded-lg p-4 bg-gray-900">
      {queries.map((query) => (
        <div
          key={query.id}
          className="bg-gray-800 rounded-lg overflow-hidden shadow-lg border-3 border-gray-700"
        >
          <div className="px-3 py-2 border-gray-700">
            {editingQuery === query.id
              ? renderEditForm(query)
              : renderQueryContent(query)}
          </div>

          <QueryReplies
            query={query}
            onReply={onReply}
            onDeleteReply={onDeleteReply}
            onEditReply={onEditReply}
            onLikeReply={onLikeReply}
          />
        </div>
      ))}

      {queries.length === 0 && (
        <div className="text-center py-8 text-gray-400">
          No queries found. Start a new discussion!
        </div>
      )}
    </div>
  );
};

RightColumn.propTypes = {
  queries: PropTypes.array.isRequired,
  onReply: PropTypes.func.isRequired,
  onDeleteQuery: PropTypes.func.isRequired,
  onDeleteReply: PropTypes.func.isRequired,
  onEditQuery: PropTypes.func.isRequired,
  onEditReply: PropTypes.func.isRequired,
  onLikeReply: PropTypes.func.isRequired,
  currentUser: PropTypes.object,
  currentUserDetails: PropTypes.object,


};

export default RightColumn;
