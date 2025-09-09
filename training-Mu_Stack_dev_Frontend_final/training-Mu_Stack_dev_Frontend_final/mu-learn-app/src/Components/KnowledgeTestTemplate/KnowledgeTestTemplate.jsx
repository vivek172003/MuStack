import React, { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { toast } from "react-toastify";
import Loader from "../Loader/Loader";
import "react-toastify/dist/ReactToastify.css";
import {
  fetchKnowledgeTestQuestions,
  submitKnowledgeTest,
  resetTest,
  loadQuestionsForTopic,
  clearActiveTest,
} from "../../redux/knowledgeTestSlice";
import {
  CheckCircle,
  XCircle,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  RefreshCw,
  Flag,
} from "../../assets/AssetsImport";

const CompactKnowledgeTestTemplate = () => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const selectedTopic = useSelector((state) => state.courses.selectedTopic);
  const selectedCourse = useSelector((state) => state.courses.selectedCourse);
  const {
    questions,
    loading,
    error,
    submissionResult,
    score,
    attemptSnapshot,
    questionsByCourseAndTopic,
    currentTopicID,
  } = useSelector((state) => state.knowledgeTest);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [testTimer, setTestTimer] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [flaggedQuestions, setFlaggedQuestions] = useState([]);

  const sessionID = user?.sessionID;
  const courseID = selectedCourse?.courseID;
  const topicID = selectedTopic?.topicID;

  const userFunctionIDs = user?.functions?.map((func) => func.functionID) || [];

  const SubmitKnowledgeTest = userFunctionIDs.includes(53);

  // Calculate if all questions have been answered
  const totalAnswered = Object.keys(selectedOptions).length;
  const allAnswered =
    totalAnswered === questions.length && questions.length > 0;

  // Effect to handle topic changes
  useEffect(() => {
    if (topicID && topicID !== currentTopicID) {
      dispatch(clearActiveTest());
      setSubmitted(false);
      setSelectedOptions({});
      setCurrentQuestionIndex(0);
      setFlaggedQuestions([]);
      resetTimer();
    }
  }, [topicID, currentTopicID, dispatch]);

  // Start timer when questions load
  useEffect(() => {
    if (questions && questions.length > 0 && !submitted) {
      setIsTimerRunning(true);
    } else {
      setIsTimerRunning(false);
    }
  }, [questions, submitted]);

  // Timer implementation
  useEffect(() => {
    let interval;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTestTimer((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const resetTimer = () => {
    setTestTimer(0);
    setIsTimerRunning(false);
  };

  // Format timer display
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds < 10 ? "0" : ""}${remainingSeconds}`;
  };

  useEffect(() => {
    return () => {
      // Clear active test when navigating away
      dispatch(clearActiveTest());
    };
  }, [dispatch]);

  useEffect(() => {
    if (user && selectedCourse && selectedTopic) {
      if (courseID && sessionID && topicID) {
        if (questionsByCourseAndTopic[courseID]?.[topicID]?.length > 0) {
          dispatch(loadQuestionsForTopic({ courseID, topicID }));
        } else {
          dispatch(
            fetchKnowledgeTestQuestions({ courseID, topicID, sessionID })
          );
        }
      }
    }
  }, [
    user,
    selectedCourse,
    selectedTopic,
    dispatch,
    questionsByCourseAndTopic,
    courseID,
    topicID,
    sessionID,
  ]);

  // Reset submitted state when questions change
  useEffect(() => {
    if (questions && questions.length > 0) {
      setSubmitted(false);
    }
  }, [questions]);

  useEffect(() => {
    if (submissionResult) setSubmitted(true);
  }, [submissionResult]);

  const handleOptionSelect = (questionId, optionId) => {
    setSelectedOptions({ ...selectedOptions, [questionId]: optionId });
  };

  const toggleFlagQuestion = (questionId) => {
    if (flaggedQuestions.includes(questionId)) {
      setFlaggedQuestions(flaggedQuestions.filter((id) => id !== questionId));
    } else {
      setFlaggedQuestions([...flaggedQuestions, questionId]);
    }
  };

  const handleSubmit = () => {
    if (!allAnswered) {
      toast.error("Please answer all questions before submitting.");
      return;
    }

    setIsTimerRunning(false);
    const attemptData = questions.map((q) => ({
      questionID: Number(q.questionID),
      selectedOptionID: selectedOptions[q.questionID] ?? null,
    }));

    dispatch(
      submitKnowledgeTest({
        courseID,
        topicID,
        attemptSnapshot: attemptData,
        sessionID,
      })
    );
  };

  const handleCloseSummary = () => {
    setSubmitted(false);
    setSelectedOptions({});
    setCurrentQuestionIndex(0);
    setFlaggedQuestions([]);
    resetTimer();
    dispatch(resetTest());

    if (questionsByCourseAndTopic[courseID]?.[topicID]?.length > 0) {
      dispatch(loadQuestionsForTopic({ courseID, topicID }));
    } else {
      dispatch(fetchKnowledgeTestQuestions({ courseID, topicID, sessionID }));
    }
  };

  const getQuestionNavigationStatus = (index) => {
    const questionId = questions[index]?.questionID;

    if (!questionId) return "inactive";

    if (flaggedQuestions.includes(questionId)) {
      return selectedOptions[questionId] ? "flagged-answered" : "flagged";
    }

    return selectedOptions[questionId] ? "answered" : "unanswered";
  };

  const renderQuestionView = () => {
    if (!questions || questions.length === 0) return null;

    const question = questions[currentQuestionIndex];
    const isFirst = currentQuestionIndex === 0;
    const isLast = currentQuestionIndex === questions.length - 1;
    const isFlagged = flaggedQuestions.includes(question.questionID);

    return (
      <div className="bg-gradient-to-b from-gray-800 to-gray-900 shadow-xl rounded-lg w-full max-w-3xl  overflow-hidden border border-gray-700">
        {/* Top bar with progress and timer */}
        <div className="bg-gray-900 py-2 px-4 flex justify-between items-center border-b border-gray-700">
          <div className="flex items-center gap-2">
            <div className="h-2 w-32 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-purple-500 to-blue-500 rounded-full"
                style={{
                  width: `${(totalAnswered / questions.length) * 100}%`,
                }}
              />
            </div>
            <span className="text-xs font-medium text-gray-300">
              {totalAnswered}/{questions.length}
            </span>
          </div>
          <div className="flex items-center bg-gray-800 px-2 py-1 rounded-full">
            <span className="text-xs font-mono text-white">
              {formatTime(testTimer)}
            </span>
          </div>
        </div>

        {/* Compact question navigation */}
        <div className="flex overflow-x-auto p-2 bg-gray-900 border-b border-gray-700 gap-1 h">
          {questions.map((q, idx) => {
            const status = getQuestionNavigationStatus(idx);

            let bgColor = "bg-gray-700";
            if (status === "answered") bgColor = "bg-green-600";
            if (status === "flagged") bgColor = "bg-yellow-500";
            if (status === "flagged-answered") bgColor = "bg-orange-500";
            if (idx === currentQuestionIndex) bgColor = "bg-blue-500";

            return (
              <button
                key={q.questionId}
                onClick={() => setCurrentQuestionIndex(idx)}
                className={`${bgColor} w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium text-white flex-shrink-0 transition-all hover:scale-110`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Question content - more compact */}
        <div className="p-3">
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-base font-bold text-white">
              Question {currentQuestionIndex + 1}
            </h2>
            <button
              onClick={() => toggleFlagQuestion(question.questionID)}
              className={`p-1 rounded-full ${
                isFlagged
                  ? "bg-yellow-500 text-white"
                  : "bg-gray-700 text-gray-300 hover:bg-gray-600"
              }`}
              title={isFlagged ? "Unflag question" : "Flag for review"}
            >
              <Flag size={12} />
            </button>
          </div>

          <div className="bg-gray-800 p-3 rounded-lg mb-3 border border-gray-700">
            <p className="text-sm text-gray-100 select-none cursor-not-allowed">
              {question.questionText}
            </p>
          </div>

          <div className="space-y-2 overflow-y-auto">
            {question.options.map((option) => {
              const selected =
                selectedOptions[question.questionID] === option.optionID;
              return (
                <button
                  key={option.optionID}
                  onClick={() =>
                    handleOptionSelect(question.questionID, option.optionID)
                  }
                  className={`w-full px-3 py-2 border rounded-lg text-white cursor-pointer overflow-auto text-left flex items-center ${
                    selected
                      ? "bg-gradient-to-r from-purple-600 to-purple-700 border-purple-500"
                      : "bg-gray-800 border-gray-700 hover:bg-gray-700 hover:border-gray-600"
                  }`}
                >
                  <div
                    className={`mr-2 w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center border ${
                      selected
                        ? "border-white bg-purple-500"
                        : "border-gray-500"
                    }`}
                  >
                    {selected && (
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    )}
                  </div>
                  <span className="text-sm">{option.optionText}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom navigation */}
        <div className="bg-gray-900 py-2 px-3 flex justify-between items-center border-t border-gray-700">
          <button
            onClick={() => setCurrentQuestionIndex(currentQuestionIndex - 1)}
            disabled={isFirst}
            className={`px-4 py-3 rounded-lg flex items-center gap-1 text-sm ${
              isFirst
                ? "bg-gray-700 text-gray-500 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
            }`}
          >
            <ChevronLeft size={16} />
            <span>Previous</span>
          </button>

          {/* Submit button - visible on any question when all questions are answered */}

          {SubmitKnowledgeTest && (
            <>
              {allAnswered && (
                <button
                  onClick={handleSubmit}
                  className="px-4 py-3 rounded-lg font-semibold text-white text-sm bg-gradient-to-r from-purple-600 to-purple-800 hover:from-red-700 hover:to-red-700 shadow-lg cursor-pointer"
                >
                  Submit Test
                </button>
              )}
            </>
          )}

          <button
            onClick={() => setCurrentQuestionIndex(currentQuestionIndex + 1)}
            disabled={isLast}
            className={`px-4 py-3 rounded-lg flex items-center gap-1 text-sm ${
              isLast
                ? "bg-gray-700 text-gray-500 cursor-not-allowed"
                : "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
            }`}
          >
            <span>Next</span>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    );
  };

  const renderCompactSummaryView = () => {
    const correctCount = score || 0;
    const totalQuestions = questions.length;
    const percentage = Math.round((correctCount / totalQuestions) * 100);

    // Determine result message based on percentage
    let resultMessage = "Needs Improvement";
    let resultColor = "text-red-500";

    if (percentage >= 90) {
      resultMessage = "Excellent!";
      resultColor = "text-green-500";
    } else if (percentage >= 75) {
      resultMessage = "Great Job!";
      resultColor = "text-blue-500";
    } else if (percentage >= 60) {
      resultMessage = "Good Work";
      resultColor = "text-yellow-500";
    }
    const progressColor =
    percentage >= 75
      ? "text-green-500"
      : percentage >= 60
      ? "text-yellow-500"
      : "text-red-500";
  
    return (
      <div className="bg-gradient-to-b from-gray-800 to-gray-900 shadow-xl rounded-lg w-full max-w-3xl  overflow-hidden border border-gray-700">
        {/* Header with results */}
        <div className="bg-gray-900 py-3 px-4 border-b border-gray-700">
          <div className="flex justify-between items-center">
            <h1 className="text-lg font-bold text-white">Quiz Results</h1>
            <button
              className="bg-blue-600 hover:bg-blue-700 p-1 rounded-lg text-white cursor-pointer transition flex items-center gap-1 text-xs"
              onClick={handleCloseSummary}
            >
              <RefreshCw size={12} />
              <span>Retake</span>
            </button>
          </div>

          <div className="flex items-center justify-between mt-3">
            <div>
              <h2 className={`text-xl font-bold ${resultColor}`}>
                {resultMessage}
              </h2>
              <p className="text-gray-400 text-xs mt-1">
                Time: {formatTime(testTimer)}
              </p>
            </div>
            <div className="flex items-center">
              <div className="relative w-16 h-16">
                <svg className="w-16 h-16 transform -rotate-90">
                  <circle
                    className="text-gray-700"
                    strokeWidth="4"
                    stroke="currentColor"
                    fill="transparent"
                    r="24"
                    cx="32"
                    cy="32"
                  />
                  <circle
                    className={progressColor}
                    strokeWidth="4"
                    strokeDasharray={`${percentage * 1.51} 1000`}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                    r="24"
                    cx="32"
                    cy="32"
                  />
                </svg>
                <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center">
                  <span className="text-base font-bold text-white">
                    {percentage}%
                  </span>
                </div>
              </div>
              <div className="ml-3">
                <p className="text-base font-bold text-white">
                  {correctCount} / {totalQuestions}
                </p>
                <p className="text-xs text-gray-400">Correct</p>
              </div>
            </div>
          </div>
        </div>

        {/* Question review - compact with accordion style */}
        <div className="p-4 max-h-80 overflow-y-auto">
          {attemptSnapshot && Array.isArray(attemptSnapshot) ? (
            <div className="space-y-2">
              {attemptSnapshot.map((attempt, index) => {
                const question = questions.find(
                  (q) => q.questionID === attempt.questionID
                );
                const correct = attempt.correctOptionID;
                const selected = selectedOptions[attempt.questionID];
                const isCorrect = correct === selected;

                return (
                  <details key={attempt.questionID} className="group">
                    <summary
                      className={`flex items-center p-2 rounded-lg cursor-pointer hover:bg-gray-700 ${
                        isCorrect ? "bg-green-900/20" : "bg-red-900/20"
                      }`}
                    >
                      <div
                        className={`p-1 rounded-full mr-2 ${
                          isCorrect ? "bg-green-500" : "bg-red-500"
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle size={12} className="text-white" />
                        ) : (
                          <XCircle size={12} className="text-white" />
                        )}
                      </div>
                      <span className="text-xs text-white font-medium flex-1">
                        Q{index + 1}: {question?.questionText.substring(0, 40)}
                        {question?.questionText.length > 40 ? "..." : ""}
                      </span>
                      {/* Added ChevronDown with transition */}
                      <ChevronDown
                        size={16}
                        className="text-gray-400 transition-transform duration-300 group-open:rotate-180"
                      />
                    </summary>

                    <div className="pl-4 pr-2 py-2 bg-gray-800">
                      <div className="space-y-1">
                        {question?.options.map((option) => {
                          let optionClass = "bg-gray-700 border-gray-600";
                          let icon = null;

                          if (option.optionID === correct) {
                            optionClass =
                              "bg-green-600/20 border-green-500 text-green-400";
                            icon = (
                              <CheckCircle
                                size={12}
                                className="text-green-400"
                              />
                            );
                          } else if (
                            option.optionID === selected &&
                            option.optionID !== correct
                          ) {
                            optionClass =
                              "bg-red-600/20 border-red-500 text-red-400";
                            icon = (
                              <XCircle size={12} className="text-red-400" />
                            );
                          }

                          return (
                            <div
                              key={option.optionID}
                              className={`px-2 py-1 border rounded text-xs overflow-auto flex items-center justify-between ${optionClass}`}
                            >
                              <span>{option.optionText}</span>
                              {icon}
                            </div>
                          );
                        })}
                      </div>

                      {attempt.selectedOptionExplanation && (
                        <div className="mt-2 p-2 bg-gray-700/50 rounded text-xs border border-gray-700">
                          <p className="text-yellow-400 font-medium mb-1">
                            Explanation:
                          </p>
                          <p className="text-gray-300">
                            {attempt.selectedOptionExplanation}
                          </p>
                        </div>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-300 text-sm">No attempt data available</p>
          )}
        </div>
      </div>
    );
  };

  // Main render return
  return (
    <div className="flex flex-col items-center p-3 text-white">
      {loading ? (
        <div className="flex flex-col items-center justify-center h-40">
          <Loader />
          <p className="mt-2 text-sm text-gray-400">Loading...</p>
        </div>
      ) : error ? (
        <div className="bg-gradient-to-b from-gray-800 to-gray-900 shadow-lg rounded-lg p-4 border border-gray-700">
          <div className="text-center">
            <XCircle size={24} className="mx-auto text-red-500 mb-2" />
            <p className="text-gray-300 text-base mb-1">
              No questions available
            </p>
            <p className="text-gray-400 text-sm">
              No questions available for this topic.
            </p>
          </div>
        </div>
      ) : submitted ? (
        renderCompactSummaryView()
      ) : (
        renderQuestionView()
      )}
    </div>
  );
};

export default CompactKnowledgeTestTemplate; //original
