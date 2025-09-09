import React, { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { solarizedDarkAtom } from "react-syntax-highlighter/dist/esm/styles/prism";

import {
  fetchTopicDetails,
  updateSubtopicCompletionStatus,
  clearSubtopicUpdateStatus,
} from "../../redux/courseSlice";

const SubtopicTemplate = () => {
  const dispatch = useDispatch();

  // Get all required state from Redux store
  const {
    selectedSubtopic,
    selectedCourse,
    selectedTopic,
    isEnrolled,
    topicDetails,
    topicDetailsLoading,
    topicDetailsError,
    subtopicUpdateLoading,
    subtopicUpdateError,
    subtopicUpdateSuccess,
  } = useSelector((state) => state.courses);

  // Local state
  const [subtopicContent, setSubtopicContent] = useState(null);

  // For debugging - log what we have
  useEffect(() => {
    console.log("Selected Subtopic:", selectedSubtopic);
    console.log("Topic Details:", topicDetails);
  }, [selectedSubtopic, topicDetails]);

  // Calculate progress directly from Redux store data
  // We now check both possible data structures for subtopics
  const subtopics =
    topicDetails?.responseBody?.subtopics || topicDetails?.subtopics || [];
  const totalSubtopics = subtopics.length;
  const completedSubtopics = subtopics.filter(
    (subtopic) => subtopic.isCompleted === true
  ).length;
  const progress =
    totalSubtopics > 0
      ? Math.round((completedSubtopics / totalSubtopics) * 100)
      : 0;

  const loggedInUserString = sessionStorage.getItem("loggedInUser");
  const loggedInUser = loggedInUserString
    ? JSON.parse(loggedInUserString)
    : null;

  const userFunctionIDs =
    loggedInUser?.functions?.map((func) => func.functionID) || [];

  const MarkAsCompletedAccess = userFunctionIDs.includes(35);

  const isSubtopicCompleted =
    selectedSubtopic?.subtopicID && subtopics.length > 0
      ? subtopics.find(
          (st) =>
            st.subtopicID.toString() === selectedSubtopic.subtopicID.toString()
        )?.isCompleted === true
      : false;

  useEffect(() => {
    const loadSubtopic = async () => {
      if (selectedCourse?.courseID && selectedTopic?.topicID) {
        try {
          await dispatch(
            fetchTopicDetails({
              courseId: selectedCourse.courseID,
              topicId: selectedTopic.topicID,
            })
          ).unwrap();
        } catch (error) {
          console.error("Error fetching topic details:", error);
        }
      }

      // Clear previous update status
      dispatch(clearSubtopicUpdateStatus());
    };

    loadSubtopic();
  }, [dispatch, selectedCourse?.courseID, selectedTopic?.topicID]);

  // Find and set the subtopic content when topicDetails or selectedSubtopic changes

  useEffect(() => {
    if (!selectedSubtopic?.subtopicID) {
      setSubtopicContent(null);
      return;
    }

    const subtopicId = selectedSubtopic.subtopicID.toString();

    // Extract subtopic finding logic into a separate function
    const findSubtopicById = (subtopicId) => {
      // Check in responseBody.subtopics
      if (topicDetails?.responseBody?.subtopics) {
        const subtopic = topicDetails.responseBody.subtopics.find(
          (s) => s.subtopicID.toString() === subtopicId
        );
        if (subtopic) return subtopic;
      }

      // Check in direct subtopics
      if (topicDetails?.subtopics) {
        return topicDetails.subtopics.find(
          (s) => s.subtopicID.toString() === subtopicId
        );
      }

      return null;
    };

    // Extract content formatting logic into a separate function
    const formatSubtopicContent = (content) => {
      return Array.isArray(content) ? content : [content];
    };

    // Find the subtopic
    const foundSubtopic = findSubtopicById(subtopicId);

    // Determine what content to use
    let contentToUse = null;

    if (foundSubtopic?.subtopicContent) {
      contentToUse = foundSubtopic.subtopicContent;
      console.log("Found subtopic:", foundSubtopic);
    } else if (selectedSubtopic.subtopicContent) {
      contentToUse = selectedSubtopic.subtopicContent;
      console.log(
        "Using content from selectedSubtopic:",
        selectedSubtopic.subtopicContent
      );
    } else {
      console.log("No content found for subtopic");
    }

    // Set the content based on what we found
    if (contentToUse) {
      setSubtopicContent(formatSubtopicContent(contentToUse));
    } else {
      setSubtopicContent(null);
    }
  }, [topicDetails, selectedSubtopic]);

  // Mark subtopic as completed using PATCH API
  const handleMarkComplete = async () => {
    if (!selectedSubtopic?.subtopicID || !isEnrolled || isSubtopicCompleted) {
      return;
    }

    try {
      const subtopicId = selectedSubtopic.subtopicID;

      // Dispatch the updateSubtopicCompletionStatus action
      await dispatch(
        updateSubtopicCompletionStatus({
          subtopicId,
        })
      ).unwrap();

      // Show success briefly then clear it after a timeout
      setTimeout(() => {
        dispatch(clearSubtopicUpdateStatus());
      }, 3000);
    } catch (error) {
      console.error("Failed to mark subtopic as completed:", error);
    }
  };

  // Determine button state based on completion status and enrollment
  const getButtonState = () => {
    if (subtopicUpdateLoading) {
      return {
        text: "Processing...",
        disabled: true,
        className: "bg-blue-400 cursor-wait",
      };
    } else if (isSubtopicCompleted) {
      return {
        text: "Completed ✓",
        disabled: true,
        className: "bg-green-500 cursor-not-allowed",
      };
    } else if (!isEnrolled) {
      return {
        text: "Enroll to Mark Complete",
        disabled: true,
        className: "bg-gray-400 cursor-not-allowed",
      };
    } else {
      return {
        text: "Mark Complete",
        disabled: false,
        className: "bg-blue-500 hover:bg-blue-600 cursor-pointer",
      };
    }
  };

  // Helper function to highlight HTML tags in code
  const highlightHTMLTags = (text) => {
    if (!text) return "";
  
    // Prevent extremely long input from causing performance issues
    if (text.length > 10000) {
      return <span className="text-red-500">Input too long</span>;
    }
  
    // Split text into parts using safer regex (non-greedy and bounded)
    const parts = text.split(/(<[^<>]*?>)|(['"][^'"]*['"])|(`[^`]*`)|({[^{}]*})/);
  
    return parts
      .map((part, idx) => {
        if (!part) return null;
  
        // Match HTML tags
        if (/^<[^<>]*?>$/.test(part)) {
          return (
            <span key={`tag-${idx}`} className="text-red-400">
              {part}
            </span>
          );
        }
  
        // Match quoted strings (single or double)
        else if (/^['"][^'"]*['"]$/.test(part)) {
          return (
            <span key={`string-${idx}`} className="text-blue-400">
              {part}
            </span>
          );
        }
  
        // Match backtick-enclosed code
        else if (/^`[^`]*`$/.test(part)) {
          return (
            <span key={`backtick-${idx}`} className="text-green-400">
              {part}
            </span>
          );
        }
  
        // Match curly brace content
        else if (/^{[^{}]*}$/.test(part)) {
          return (
            <span key={`brace-${idx}`} className="text-yellow-400">
              {part}
            </span>
          );
        }
  
        // Default: return as-is
        return part;
      })
      .filter(Boolean);
  };
  

  // Show loading state
  if (topicDetailsLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center p-8 bg-gray-800 rounded-lg">
          <h2 className="text-2xl font-bold text-white mb-4">
            Loading Subtopic Content...
          </h2>
          <p className="text-gray-300">
            Please wait while we fetch the content.
          </p>
        </div>
      </div>
    );
  }

  // Show error state
  if (topicDetailsError) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center p-8 bg-gray-800 rounded-lg">
          <h2 className="text-2xl font-bold text-red-500 mb-4">
            Error Loading Content
          </h2>
          <p className="text-gray-300">{topicDetailsError}</p>
          <button
            className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            onClick={() => {
              dispatch(
                fetchTopicDetails({
                  courseId: selectedCourse?.courseID,
                  topicId: selectedTopic?.topicID,
                })
              );
            }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Show empty state when no subtopic selected or content available
  if (!subtopicContent) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center p-8 bg-gray-800 rounded-lg">
          <h2 className="text-2xl font-bold text-white mb-4">
            No Content Available
          </h2>
          <p className="text-gray-300">
            {selectedSubtopic
              ? "This subtopic doesn't have any content yet."
              : "Please select a subtopic to view its content."}
          </p>
          <div className="mt-4 text-gray-400">
            <p>Debug Info:</p>
            <p>
              Selected Subtopic ID: {selectedSubtopic?.subtopicID || "None"}
            </p>
            <p>Topic Details Available: {topicDetails ? "Yes" : "No"}</p>
            <p>Subtopics Count: {subtopics.length}</p>
          </div>
        </div>
      </div>
    );
  }

  const buttonState = getButtonState();

  return (
    <div className="p-4">
      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between mb-1">
          <span className="text-sm font-medium">Topic Progress</span>
          <span className="text-sm font-medium">{progress}%</span>
        </div>

        <div className="w-full bg-gray-200 rounded-full h-2.5">
          <div
            className={`h-2.5 rounded-full transition-all duration-300 ease-in-out ${
              progress <= 30
                ? "bg-red-600"
                : progress <= 70
                ? "bg-yellow-500"
                : "bg-green-600"
            }`}
            style={{ width: `${progress}%` }}
          ></div>
        </div>

        <div className="mt-1 text-xs text-gray-500">
          {completedSubtopics} of {totalSubtopics} subtopics completed
        </div>
      </div>

      {/* Subtopic Content */}
      {subtopicContent.map((sub, index) => (
        <div key={`content-${index}`} className="pb-6">
          {/* Dynamic Heading */}
          <h1 className="text-3xl pb-4">
            {sub.heading && selectedCourse?.courseName
              ? sub.heading
                  .split(selectedCourse.courseName)
                  .map((part, idx, array) => (
                    <React.Fragment key={`heading-part-${idx}`}>
                      {part}
                      {idx < array.length - 1 && (
                        <span className="text-purple-600 font-bold">
                          {selectedCourse.courseName}
                        </span>
                      )}
                    </React.Fragment>
                  ))
              : sub.heading || "Subtopic Content"}
          </h1>

          {/* Display List Content */}
          {sub.content && Array.isArray(sub.content) && (
            <ul className="list-disc pl-6 space-y-2">
              {sub.content.map((item, itemIdx) => (
                <li key={`content-item-${itemIdx}`} className="text-lg">
                  {highlightHTMLTags(item)}
                </li>
              ))}
            </ul>
          )}

          {/* Display Code Snippets */}
          {sub.codeSnippet && Array.isArray(sub.codeSnippet)
            ? sub.codeSnippet.map((snippet, snippetIdx) => (
                <div key={`code-snippet-${snippetIdx}`} className="mt-4">
                  <SyntaxHighlighter
                    language={sub.language || "javascript"}
                    style={solarizedDarkAtom}
                    customStyle={{
                      backgroundColor: "#363535",
                      borderRadius: "1rem",
                      padding: "1rem",
                    }}
                  >
                    {snippet}
                  </SyntaxHighlighter>
                </div>
              ))
            : sub.codeSnippet && (
                <div className="mt-4">
                  <SyntaxHighlighter
                    language={sub.language || "javascript"}
                    style={solarizedDarkAtom}
                    customStyle={{
                      backgroundColor: "#363535",
                      borderRadius: "1rem",
                      padding: "1rem",
                    }}
                  >
                    {sub.codeSnippet}
                  </SyntaxHighlighter>
                </div>
              )}
        </div>
      ))}

      {/* Mark Complete Button Section */}
      <div className="mt-6 text-center">
        {/* Error display */}
        {subtopicUpdateError && (
          <div className="text-red-500 mb-2">{subtopicUpdateError}</div>
        )}

        {/* Enrollment status notice when not enrolled */}
        {!isEnrolled && (
          <div className="mb-3 text-yellow-500">
            You need to enroll in this course to track your progress.
          </div>
        )}

        {/* Mark Complete Button */}

        {MarkAsCompletedAccess ? (
          <button
            className={`px-6 py-3 rounded-md font-medium text-white ${buttonState.className}`}
            onClick={handleMarkComplete}
            disabled={buttonState.disabled}
          >
            {buttonState.text}
          </button>
        ) : null}

        {/* Success message */}
        {subtopicUpdateSuccess && !subtopicUpdateLoading && (
          <div className="mt-2 text-green-500"></div>
        )}
      </div>
    </div>
  );
};

export default SubtopicTemplate;
