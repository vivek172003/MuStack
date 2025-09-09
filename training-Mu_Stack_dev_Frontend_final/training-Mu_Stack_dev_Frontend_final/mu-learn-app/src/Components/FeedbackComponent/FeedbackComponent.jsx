import React, { useState, useEffect } from "react";
import {
  MessageCircle,
  X,
  Star,
  Send,
  Loader2,
  CheckCircle,
} from "../../assets/AssetsImport";
import PropTypes from "prop-types";
import { useLocation } from "react-router-dom";
import { submitFeedback } from "./FeedbackAPIcalls";
import { useSelector } from "react-redux";
// Import the validation utility
import { validateFeedback } from "../../inputvalidation";

// Helper function to extract query parameters from URL
const useQuery = () => {
  return new URLSearchParams(useLocation().search);
};

const FeedbackComponent = ({ courseId }) => {
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [characterCount, setCharacterCount] = useState(0);
  const [currentUser, setCurrentUser] = useState(null);

  // Get courseId from URL if not provided as prop
  const query = useQuery();
  const urlCourseId = query.get("Course_id");
  const actualCourseId = courseId || urlCourseId;
  const sessionID = useSelector((state) => state.auth.user?.sessionID);
  const loggedInUserString = sessionStorage.getItem("loggedInUser");
  const loggedInUser = loggedInUserString
    ? JSON.parse(loggedInUserString)
    : null;

  const userFunctionIDs =
    loggedInUser?.functions?.map((func) => func.functionID) || [];

  const FeedbackAccess = userFunctionIDs.includes(28);

  // Get and store logged-in user information from sessionStorage
  useEffect(() => {
    const loggedInUserString = sessionStorage.getItem("loggedInUser");
    if (loggedInUserString) {
      try {
        const loggedInUser = JSON.parse(loggedInUserString);
        setCurrentUser(loggedInUser);
        console.log("Current logged in user:", loggedInUser);
      } catch (err) {
        console.error("Error parsing user data from session storage:", err);
      }
    } else {
      console.log("No user found in session storage");
    }
  }, []);

  // Update character count when feedback text changes
  useEffect(() => {
    setCharacterCount(feedbackText.length);
  }, [feedbackText]);

  // Close modal with escape key
  useEffect(() => {
    const handleEscKey = (e) => {
      if (e.key === "Escape" && feedbackOpen) {
        setFeedbackOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscKey);
    return () => window.removeEventListener("keydown", handleEscKey);
  }, [feedbackOpen]);

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (rating === 0) {
      setError("Please provide a rating before submitting");
      return;
    }

    if (!actualCourseId) {
      setError("Course ID is missing. Cannot submit feedback.");
      return;
    }

    // Check if user is logged in
    if (!currentUser?.userID) {
      setError("You must be logged in to submit feedback");
      return;
    }

    // Add validation for feedback text
    if (feedbackText.trim().length === 0) {
      setError("Feedback text cannot be empty");
      return;
    }

    // Validate feedback text using our validation utility
    const validationResult = validateFeedback(feedbackText);
    if (!validationResult.valid) {
      setError(`Feedback: ${validationResult.message}`);
      return;
    }

    setIsSubmitting(true);

    // Create feedback data with the correct userID
    const feedbackData = {
      // userID: currentUser.userID, // Use the userID from the logged in user
      courseID: parseInt(actualCourseId),
      ratings: rating,
      feedback: feedbackText,
    };

    // Log the request body for debugging
    console.log("Submitting feedback with data:", feedbackData);

    try {
      const result = await submitFeedback(feedbackData, sessionID);

      if (result.success) {
        // Show success message
        setFeedbackSubmitted(true);

        // Reset form after a short delay
        setTimeout(() => {
          setFeedbackSubmitted(false);
          setFeedbackText("");
          setRating(0);
          setFeedbackOpen(false);
        }, 3000);
      } else {
        setError(
          result.error || "Failed to submit feedback. Please try again."
        );
      }
    } catch (err) {
      console.error("Error submitting feedback:", err);
      setError("Network error. Please check your connection and try again.");
    }

    setIsSubmitting(false);
  };

  const handleRatingClick = (value) => {
    setRating(value);
  };

  const handleRatingHover = (value) => {
    setHoveredRating(value);
  };

  const handleFeedbackTextChange = (e) => {
    let newText = e.target.value;

    // Remove leading whitespace
    newText = newText.replace(/^\s+/, "");

    // Replace multiple consecutive spaces with a single space
    newText = newText.replace(/\s{2,}/g, " ");

    setFeedbackText(newText);

    // Clear previous error if the user starts typing
    if (error?.includes("Feedback:")) {
      setError("");
    }
  };

  const resetForm = () => {
    setFeedbackText("");
    setRating(0);
    setError("");
  };

  // Rating labels
  const ratingLabels = {
    1: "Poor",
    2: "Fair",
    3: "Good",
    4: "Very Good",
    5: "Excellent",
  };

  return (
    <div>
      {/* Feedback Button */}
      {FeedbackAccess && (
        <button
          onClick={() => {
            setFeedbackOpen(true);
            resetForm();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              setFeedbackOpen(true);
              resetForm();
            }
          }}
          className="flex cursor-pointer  items-center w-full px-4 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 rounded-lg  shadow-md hover:shadow-lg text-white group"
          aria-label="Open feedback form"
        >
          <MessageCircle className="w-5 h-5 mr-2 group-hover:animate-pulse" />
          <span className="font-medium">Share Feedback</span>
        </button>
      )}

      {/* Feedback Modal */}
      {feedbackOpen && (
        <div
          className="fixed inset-0 backdrop-blur-md  flex items-center justify-center z-50 "
          onClick={() => setFeedbackOpen(false)}
          role="dialog"
          aria-describedby="feedback-desc"
          aria-labelledby="feedback-title"
        >
          <div
            className="bg-gradient-to-b from-gray-800 to-gray-900 rounded-2xl p-6 w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-700 "
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-labelledby="feedback-title"
            aria-describedby="feedback-desc"
          >
            <div className="flex justify-between items-center mb-6">
              <h2
                id="feedback-title"
                className="text-2xl font-bold text-white bg-gradient-to-r from-purple-400 to-indigo-400 bg-clip-text "
              >
                Share Your Feedback
              </h2>
              <button
                onClick={() => setFeedbackOpen(false)}
                className="text-gray-400 hover:text-white bg-gray-700 hover:bg-gray-600 rounded-full p-1.5 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500"
                aria-label="Close feedback form"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {feedbackSubmitted ? (
              <div className="text-center py-12 px-4 animate-fadeIn">
                <div className="flex flex-col items-center">
                  <CheckCircle className="w-16 h-16 text-green-500 mb-4" />
                  <h3 className="text-xl font-bold mb-2 text-white">
                    Thank you for your feedback!
                  </h3>
                  <p className="text-gray-300">
                    Your insights help us improve the learning experience.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleFeedbackSubmit} className="space-y-6">
                {error && (
                  <div className="bg-red-500/20 border border-red-500 text-red-100 p-4 rounded-lg shadow-md animate-pulse">
                    <p className="font-medium flex items-center">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5 mr-2"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-1 1v2a1 1 0 102 0V8a1 1 0 00-1-1zm0 6a1 1 0 100 2 1 1 0 000-2z"
                          clipRule="evenodd"
                        />
                      </svg>
                      {error}
                    </p>
                  </div>
                )}

                {/* Removed the user information display while keeping currentUser state for functionality */}
                {!currentUser && (
                  <div className="bg-amber-500/20 border border-amber-500 text-amber-100 p-4 rounded-lg shadow-md">
                    <p className="font-medium flex items-center">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5 mr-2"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                          clipRule="evenodd"
                        />
                      </svg>
                      You need to be logged in to submit feedback
                    </p>
                  </div>
                )}

                <div>
                  <label
                    className="block text-gray-200 font-medium mb-3"
                    htmlFor="rating"
                    id="rating"
                  >
                    Rate Your Experience
                  </label>
                  <div
                    className="flex flex-col bg-gray-700/50 p-4 rounded-lg border border-gray-600 hover:border-gray-500 transition-colors"
                    id="rating"
                    aria-labelledby="rating-experience-lable"
                  >
                    <div className="flex justify-center items-center space-x-2 mb-2">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => handleRatingClick(value)}
                          onMouseEnter={() => handleRatingHover(value)}
                          onMouseLeave={() => handleRatingHover(0)}
                          className="focus:outline-none transform hover:scale-110 transition-transform cursor-pointer p-1"
                          aria-label={`Rate ${value} out of 5 stars`}
                          aria-pressed={rating === value}
                        >
                          <Star
                            className="w-8 h-8"
                            fill={
                              (hoveredRating || rating) >= value
                                ? "#FFC107"
                                : "none"
                            }
                            stroke={
                              (hoveredRating || rating) >= value
                                ? "#FFC107"
                                : "#9CA3AF"
                            }
                          />
                        </button>
                      ))}
                    </div>
                    <div className="text-center text-gray-200 font-medium">
                      {(hoveredRating || rating) > 0 ? (
                        <span className="inline-block px-3 py-1 bg-purple-500/20 rounded-full text-purple-200">
                          {ratingLabels[hoveredRating || rating]} (
                          {hoveredRating || rating}/5)
                        </span>
                      ) : (
                        <span className="text-gray-400">Select a rating</span>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-3">
                    <label
                      className="block text-gray-200 font-medium"
                      htmlFor="feedback"
                      id="feedback"
                    >
                      Your Thoughts
                    </label>
                    <span
                      className={`text-xs ${
                        characterCount > 500
                          ? "text-amber-400"
                          : "text-gray-400"
                      }`}
                    >
                      {characterCount}/1000 characters
                    </span>
                  </div>
                  <div className="relative">
                    <textarea
                      value={feedbackText}
                      id="feedback"
                      onChange={handleFeedbackTextChange}
                      className="w-full bg-gray-700/50 text-white rounded-lg p-4 border border-gray-600 focus:border-purple-500 focus:ring focus:ring-purple-500/30 focus:outline-none transition-all h-40 resize-none"
                      placeholder="Tell us what you liked and what we could improve..."
                      required
                      maxLength={1000}
                      aria-describedby="feedback-help"
                      disabled={!currentUser}
                    ></textarea>
                    <p
                      id="feedback-help"
                      className="mt-2 text-sm text-gray-400"
                    >
                      Your feedback helps us improve our courses. Be specific
                      and constructive. Maximum of 10 special characters
                      allowed.
                    </p>
                  </div>
                </div>

                <div className="flex justify-center">
                  <button
                    type="submit"
                    className="px-8 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center w-full max-w-xs font-medium cursor-pointer"
                    disabled={
                      isSubmitting || !feedbackText.trim() || !currentUser
                    }
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-5 h-5 mr-2" />
                        <span>Submit Feedback</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

FeedbackComponent.propTypes = {
  courseId: PropTypes.string,
};

export default FeedbackComponent;
