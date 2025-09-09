import React, { useState, useEffect, useRef } from "react";
import PropTypes from "prop-types";
import { Filter } from "bad-words";
import {
  FaTimes,
  FaPaperPlane,
  FaExclamationCircle,
} from "../../../assets/AssetsImport";

const ReplyPopup = ({ query, onClose, onSubmit }) => {
  const [replyText, setReplyText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationError, setValidationError] = useState("");
  const popupRef = useRef(null);
  const textareaRef = useRef(null);

  // Constants for validation
  const MIN_REPLY_LENGTH = 25;
  const MAX_REPLY_LENGTH = 1000;
  // Focus textarea when popup opens
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  }, []);

  // Clear validation error when text changes
  useEffect(() => {
    if (validationError) {
      setValidationError("");
    }
  }, [replyText]);

  // Handle click outside to close the popup
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (popupRef.current && !popupRef.current.contains(event.target)) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [onClose]);

  // Handle escape key to close the popup
  useEffect(() => {
    const handleEscKey = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscKey);
    return () => {
      document.removeEventListener("keydown", handleEscKey);
    };
  }, [onClose]);
  const isSpecialChar = (char) => {
    return typeof char === "string" && /[^\w\s]/.test(char);
  };
  const isOnlySpecialChars = (text) => {
    if (typeof text !== "string") return false;
    const cleaned = text.replace(/\s/g, "");
    return cleaned.length > 0 && [...cleaned].every(isSpecialChar);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const filter = new Filter();
    try {
      // Clear previous validation errors
      setValidationError("");

      if (!replyText || replyText.trim().length < MIN_REPLY_LENGTH) {
        setValidationError(
          `Reply must be at least ${MIN_REPLY_LENGTH} characters long.`
        );
        return;
      }

      if (isOnlySpecialChars(replyText)) {
        setValidationError("Text cannot contain only special characters");
        return;
      }

      if (filter.isProfane(replyText)) {
        setValidationError(`Please remove inappropriate language.`);
        return;
      }

      if (replyText.startsWith(".")) {
        setValidationError(`Text cannot start with a period`);
        return;
      }

      setIsSubmitting(true);

      // Try submitting without any validation here (validation will happen in the thunk)
      const result = await onSubmit(query.id, replyText);

      // Only close if successful
      if (result) {
        setReplyText("");
        onClose();
      }
    } catch (error) {
      console.error("Reply submission failed", error);
      setValidationError(
        error?.message || "Failed to submit reply. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 bg-opacity-50 backdrop-blur-md p-4">
      <div
        ref={popupRef}
        className="bg-gray-800 rounded-lg p-6 w-full max-w-lg shadow-xl border border-gray-700"
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold text-white">
            Reply to Discussion
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <FaTimes />
          </button>
        </div>

        <div className="mb-4">
          <h4 className="font-medium text-purple-300 mb-1">Question:</h4>
          <p className="text-gray-300 bg-gray-700/40 p-3 rounded">
            {query.title || "Untitled Question"}
          </p>
        </div>

        <div className="mb-6">
          <label
            htmlFor="replyTextarea"
            className="block text-sm font-medium text-purple-300 mb-1"
          >
            Your Reply:
          </label>
          <textarea
            ref={textareaRef}
            id="replyTextarea"
            value={replyText}
            onChange={(e) => {
              let newText = e.target.value;

              // Remove leading whitespace
              newText = newText.replace(/^\s+/, "");

              // Replace multiple consecutive spaces with a single space
              newText = newText.replace(/\s{2,}/g, " ");
              setReplyText(newText);
            }}
            className={`w-full rounded-md bg-gray-700 text-white border 
                     ${validationError ? "border-red-500" : "border-gray-600"} 
                     focus:border-purple-500 focus:ring-1 focus:ring-purple-500 
                     px-3 py-2 min-h-[120px]`}
            placeholder="Write your reply here..."
            maxLength={MAX_REPLY_LENGTH}
          />

          {validationError && (
            <div className="mt-1 text-red-400 flex items-center gap-1 text-sm">
              <FaExclamationCircle />
              <span>{validationError}</span>
            </div>
          )}

          <div className="flex justify-end mt-1">
            <span
              className={`text-xs ${
                replyText.length > MAX_REPLY_LENGTH * 0.9
                  ? "text-red-400"
                  : "text-gray-400"
              }`}
            >
              {replyText.length}/{MAX_REPLY_LENGTH}
            </span>
          </div>
        </div>

        <div className="flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-md"
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className={`px-4 py-2 bg-purple-600 text-white rounded-md flex items-center
                     ${
                       isSubmitting || !replyText.trim()
                         ? "opacity-70 cursor-not-allowed"
                         : "hover:bg-purple-500"
                     }`}
            disabled={!replyText.trim() || isSubmitting}
          >
            <FaPaperPlane className="mr-2" />
            {isSubmitting ? "Submitting..." : "Submit Reply"}
          </button>
        </div>
      </div>
    </div>
  );
};

ReplyPopup.propTypes = {
  query: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
};

export default ReplyPopup;
