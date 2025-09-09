import React, { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchQuizAttempts,
  fetchQuizAttemptDetails,
} from "../../redux/attemptSnapshotSlice";
import Loader from "../Loader/Loader";
import {
  FaTimes,
  ChevronDown,
  ChevronUp,
  Check,
} from "../../assets/AssetsImport";

const QuizSnapshotTemplate = ({ courseId }) => {
  const dispatch = useDispatch();
  const {
    attempts,
    attemptDetails,
    attemptDetailsCache,
    currentCourseID,
    loading,
  } = useSelector((state) => state.quizAttempt);

  const [expandedAttempt, setExpandedAttempt] = useState(null);
  const [localLoading, setLocalLoading] = useState(false);
  const [localError, setLocalError] = useState(null);

  const { sessionID } = useSelector((state) => state.auth.user || {});

  useEffect(() => {
    const loadAttempts = async () => {
      if (!sessionID || !courseId) {
        return;
      }
      
      // Only fetch if we don't have data for this course or if it's a different course
      if (currentCourseID !== courseId) {
        setLocalLoading(true);
        try {
          await dispatch(
            fetchQuizAttempts({ sessionID, courseID: courseId })
          ).unwrap();
          setLocalError(null);
        } catch (error) {
          setLocalError(error || "Failed to load quiz attempts");
        } finally {
          setLocalLoading(false);
        }
      }
    };

    loadAttempts();
  }, [dispatch, courseId, sessionID, currentCourseID]);

  const toggleAttemptDetails = async (quizAttemptID) => {
    if (expandedAttempt === quizAttemptID) {
      setExpandedAttempt(null);
      return;
    }
    
    setExpandedAttempt(quizAttemptID);

    // Check if we already have the details cached
    const cachedDetails = attemptDetailsCache[quizAttemptID];

    if (!cachedDetails) {
      setLocalLoading(true);
      try {
        await dispatch(
          fetchQuizAttemptDetails({
            quizAttemptID,
            sessionID,
            courseID: courseId,
          })
        ).unwrap();
      } catch (error) {
        setLocalError(error || "Failed to load attempt details");
      } finally {
        setLocalLoading(false);
      }
    }
  };

  const renderOptionIcon = (isSelected, isCorrect) => {
    if (!isSelected) {
      return <div className="w-5 h-5 mr-2 flex-shrink-0" />;
    }
    
    if (isCorrect) {
      return <Check className="w-5 h-5 text-green-600 mt-0.5 mr-2 flex-shrink-0" />;
    }
    
    return <FaTimes className="w-5 h-5 text-red-600 mt-0.5 mr-2 flex-shrink-0" />;
  };

  const getOptionBackgroundColor = (isSelected, isCorrect) => {
    if ((isSelected && isCorrect) || (!isSelected && isCorrect)) {
      return "bg-green-100";
    }
    
    if (isSelected && !isCorrect) {
      return "bg-red-100";
    }
    
    return "bg-white";
  };

  // Determine if we have attempts for this course
  const hasAttempts = Array.isArray(attempts) && attempts.length > 0;
  const isLoadingData = loading || localLoading;

  if (isLoadingData && !hasAttempts) {
    return <Loader />;
  }

  if (localError && !hasAttempts) {
    return (
      <div className="text-red-500 p-4 bg-red-100 rounded-md">{localError}</div>
    );
  }

  return (
    <div className="w-full">
      {!hasAttempts ? (
        <div className="text-center py-6 text-gray-500">
          No quiz attempts found for this course.
        </div>
      ) : (
        <div className="space-y-4">
          {attempts.map((attempt, index) => {
            // Determine which attempt details to use
            const currentAttemptDetails =
              attemptDetailsCache[attempt.quizAttemptID] ||
              (attemptDetails?.quizAttemptID === attempt.quizAttemptID
                ? attemptDetails
                : null);

            return (
              <div
                key={attempt.quizAttemptID}
                className="border rounded-lg overflow-hidden"
              >
                <button
                  className="w-full flex justify-between items-center p-4 bg-gray-50 cursor-pointer hover:bg-gray-100 text-left"
                  onClick={() => toggleAttemptDetails(attempt.quizAttemptID)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      toggleAttemptDetails(attempt.quizAttemptID);
                    }
                  }}
                >
                  <div className="space-y-1">
                    <div className="font-medium text-gray-700">
                      Attempt #{attempts.length - index}
                    </div>
                    <div className="text-sm text-gray-500">
                      Date: {attempt.createdDate}
                    </div>
                  </div>

                  <div  className="flex items-center space-x-4">
                    <div
                      className={`text-sm font-medium ${
                        attempt.marksObtained / attempt.totalMarks > 0.7
                          ? "text-green-600"
                          : attempt.marksObtained / attempt.totalMarks > 0.4
                          ? "text-yellow-600"
                          : "text-red-600"
                      }`}
                    >
                      {attempt.marksObtained} / {attempt.totalMarks}
                    </div>

                    {expandedAttempt === attempt.quizAttemptID ? (
                      <ChevronUp data-testid="chevron-up" className="w-5 h-5 text-gray-600" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-600" />
                    )}
                  </div>
                </button>

                {expandedAttempt === attempt.quizAttemptID && (
                  <div className="p-4 bg-gray-100 border-t">
                    {isLoadingData ? (
                      <div className="py-4 text-center">
                        <Loader />
                      </div>
                    ) : localError ? (
                      <div className="text-red-500 p-2 text-sm">
                        Failed to load attempt details. Please try again.
                      </div>
                    ) : (
                      <div className="max-h-96 overflow-y-auto pr-2">
                        {currentAttemptDetails?.quizSnapshot ? (
                          <div className="space-y-4">
                            {currentAttemptDetails.quizSnapshot.map(
                              (question, index) => (
                                <div
                                  key={question.questionID}
                                  className="border rounded-md p-3 bg-gray-50"
                                >
                                  <p className="font-medium mb-2 text-gray-700">
                                    Q{index + 1}. {question.questionText}
                                  </p>

                                  <div className="space-y-2 ml-4 text-gray-600">
                                    {question.options?.map((option) => {
                                      const isSelected =
                                        option.optionContent ===
                                        question.selectedOption;
                                      const isCorrect =
                                        option.optionContent ===
                                        question.correctOption;
                                      
                                      const bgColor = getOptionBackgroundColor(isSelected, isCorrect);
                                      
                                      return (
                                        <div
                                          key={option.optionContent}
                                          className={`flex items-start p-2 rounded ${bgColor}`}
                                        >
                                          {renderOptionIcon(isSelected, isCorrect)}
                                          <div>
                                            <p>{option.optionContent}</p>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                  {/* Explanation at the Bottom */}
                                  {question.selectedOptionExplanation && (
                                    <div className="mt-3 p-2 bg-gray-100 rounded-md text-gray-700 text-sm">
                                      <strong>
                                        Selected Option Explanation:
                                      </strong>{" "}
                                      {question.selectedOptionExplanation}
                                    </div>
                                  )}
                                </div>
                              )
                            )}
                          </div>
                        ) : (
                          <div className="py-4 text-center text-gray-500">
                            No snapshot data available for this attempt.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

QuizSnapshotTemplate.propTypes = {
  courseId: PropTypes.string.isRequired,
};

export default QuizSnapshotTemplate;