import React, { useState } from "react";
import PropTypes from "prop-types";
import { validateForumTextDescription } from "../../../inputvalidation";

const DeleteModal = ({ selectedEmployee, onClose, onConfirm }) => {
  const [comment, setComment] = useState("");
  const [commentError, setCommentError] = useState("");
  const isDeactivating = selectedEmployee.isActive;

  // Validate comment on change
  const handleCommentChange = (e) => {
    let value = e.target.value;

    // Remove leading whitespace
    value = value.replace(/^\s+/, "");

    // Replace multiple consecutive spaces with a single space
    value = value.replace(/\s{2,}/g, " ");
    setComment(value);

    if (isDeactivating) {
      if (!value.trim()) {
        setCommentError("Comment is required for deactivation");
      } else {
        const validation = validateForumTextDescription(value, 5, 25);
        if (!validation.valid) {
          setCommentError(validation.message);
        } else {
          setCommentError("");
        }
      }
    }
  };

  const handleConfirm = () => {
    // Validate before confirmation for deactivation
    if (isDeactivating) {
      const validation = validateForumTextDescription(comment);
      if (!validation.valid) {
        setCommentError(validation.message);
        return;
      }
    }

    onConfirm(comment); // Pass comment to parent
  };

  return (
    <div className="fixed inset-0 backdrop-blur-md bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-900 p-6 rounded-lg shadow-lg max-w-md w-full">
        <h3 className="text-lg font-medium text-red-300 mb-4">
          {isDeactivating ? "Deactivate Employee" : "Activate Employee"}
        </h3>
        <p className="text-gray-200 mb-4">
          Are you sure you want to {isDeactivating ? "deactivate" : "activate"}{" "}
          {selectedEmployee.employeeName}?
        </p>

        {isDeactivating && (
          <div className="mb-6">
            <label
              htmlFor="deactivationComment"
              className="block text-sm font-medium text-gray-300 mb-1"
            >
              Reason for deactivation (required)
            </label>
            <textarea
              id="deactivationComment"
              className={`w-full border resize-none text-gray-100 ${
                commentError ? "border-red-500" : "border-gray-300"
              } rounded-md p-2 text-sm`}
              rows="3"
              placeholder="Please provide a reason for deactivation"
              value={comment}
              onChange={handleCommentChange}
              required
            />
            {commentError && (
              <p className="mt-1 text-sm text-red-400">{commentError}</p>
            )}
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button
            className="px-4 cursor-pointer py-2 bg-gray-200 text-black rounded-md hover:bg-gray-300"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className={`px-4 py-2 cursor-pointer ${
              isDeactivating
                ? "bg-red-500 hover:bg-red-700"
                : "bg-green-500 hover:bg-green-700"
            } text-white rounded-md ${
              isDeactivating && (commentError || !comment.trim())
                ? "opacity-50 cursor-not-allowed"
                : ""
            }`}
            onClick={handleConfirm}
            disabled={isDeactivating && (commentError || !comment.trim())}
          >
            {isDeactivating ? "Deactivate" : "Activate"}
          </button>
        </div>
      </div>
    </div>
  );
};

DeleteModal.propTypes = {
  selectedEmployee: PropTypes.shape({
    isActive: PropTypes.bool.isRequired,
    employeeName: PropTypes.string.isRequired,
  }).isRequired,
  onClose: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
};

export default DeleteModal;
