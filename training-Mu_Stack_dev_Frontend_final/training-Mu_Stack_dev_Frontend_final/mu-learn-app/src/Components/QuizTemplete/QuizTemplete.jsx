import { useDispatch, useSelector } from "react-redux";
import React, { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { useLocation, useNavigate } from "react-router-dom";
import {
  startFinalQuiz,
  goToNextFinalQuestion,
  goToPreviousFinalQuestion,
  setFinalSelectedAnswer,
  resetFinalQuiz,
  fetchFinalQuiz,
  submitFinalQuiz,
} from "../../redux/finalQuizSlice";
import { addNotification } from "../../redux/notificationSlice";
import QuizSidebar from "./QuizSidebar";
import InstructionsView from "./InstructionsView";
import QuizCompletedView from "./QuizCompletedView";
import ActiveQuizView from "./ActiveQuizView";
import ErrorDisplay from "./ErrorDisplay";


const QuizTemplate = ({ customCourseID, customUserID }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const searchParams = new URLSearchParams(location.search);

  const authState = useSelector((state) => state.auth);
  const courseState = useSelector((state) => state.course);
  const finalQuizState = useSelector((state) => state.finalQuiz);
  const selectedCourse = useSelector((state) => state.courses.selectedCourse);

  const courseID =
    customCourseID ||
    searchParams.get("Course_id") ||
    courseState?.currentCourse?.courseID;

  const userID = customUserID || authState.user?.userID;
  const sessionID = authState.user?.sessionID;

  const {
    finalQuiz,
    finalCurrentQuestionIndex,
    finalSelectedAnswers,
    finalIsSubmitted,
    finalScore,
    finalVisitedQuestions,
    finalIsLoading,
    finalError: reduxError,
  } = finalQuizState;

  const [isOpen, setIsOpen] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  const [tempInstructions, setTempInstructions] = useState(false);
  const [error, setError] = useState(null);
  const [totalMarks, setTotalMarks] = useState(0);
 
  // Reset quiz on unmount
  useEffect(() => {
    return () => {
      dispatch(resetFinalQuiz());
    };
  }, [dispatch]);

  // Handle Redux errors
  useEffect(() => {
    if (reduxError) {
      setError(reduxError);
    }
  }, [reduxError]);

  // Close sidebar when quiz is submitted
  useEffect(() => {
    if (finalIsSubmitted) {
      setIsOpen(false);
    }
  }, [finalIsSubmitted]);

  // Check if all questions are answered
  const allQuestionsAnswered = finalQuiz.questions?.every(
    (_, index) => finalSelectedAnswers[index] !== null
  );

  const startQuiz = async () => {
    if (!courseID || !userID) {
      setError("Missing course ID or user ID");
      return;
    }

    setError(null);
    try {
      const resultAction = await dispatch(
        fetchFinalQuiz({ courseID, sessionID })
      ).unwrap();

      if (resultAction?.questions?.length > 0) {
        dispatch(startFinalQuiz());
        setShowInstructions(false);
      } else {
        setError("No questions found for this quiz");
      }
    } catch (err) {
      setError(`Error fetching quiz: ${err}`);
    }
  };

  const handleAnswerSelect = (optionID) => {
    dispatch(
      setFinalSelectedAnswer({
        questionIndex: finalCurrentQuestionIndex,
        option: optionID,
      })
    );
  };

  const handleSubmit = async () => {
    if (!courseID || !sessionID) {
      setError("Missing parameters");
      return;
    }

    const answers = finalQuiz.questions.map((q, index) => ({
      questionID: q.questionID,
      selectedOptionID: finalSelectedAnswers[index] || null,
    }));

    try {
      const result = await dispatch(
        submitFinalQuiz({ sessionID, courseID, answers })
      ).unwrap();

      if (result.responseBody?.totalMarks) {
        setTotalMarks(result.responseBody.totalMarks);
      }
      console.log("total marks",result);
      dispatch(addNotification({
        notificationId: result.responseBody.notificationId,
        notificationText: `Hi ${authState.user?.employeeName} you are successfully completed the quiz for the course ${selectedCourse.courseName}`,
        redirectedTo: `/course/coursepage?Course_id=${courseID}`,
        createdDate: new Date(),
        isSeenDate: null,
      }))
    } catch (err) {
      setError(`Failed to submit quiz: ${err}`);
    }
  };

  const handleRestartQuiz = () => {
    dispatch(resetFinalQuiz());
    startQuiz();
  };

  const navigateToTrackProgress = () => {
    navigate("/profile/trackprogress");
  };

  const goToPrevious = () => dispatch(goToPreviousFinalQuestion());
  const goToNext = () => dispatch(goToNextFinalQuestion());

  const toggleInstructions = () => {
    setTempInstructions(!tempInstructions);
  };

  const renderInstructions = (isInQuiz) => (
    <InstructionsView
      startQuiz={startQuiz}
      backToQuiz={() => isInQuiz && setTempInstructions(false)}
      isInQuiz={isInQuiz}
    />
  );

  const renderCompletedQuiz = () => (
    <QuizCompletedView
      finalScore={finalScore}
      totalMarks={totalMarks}
      questions={finalQuiz.questions || []}
      handleRestartQuiz={handleRestartQuiz}
      navigateToTrackProgress={navigateToTrackProgress}
    />
  );

  const renderActiveQuiz = () => (
    <ActiveQuizView
      questions={finalQuiz.questions || []}
      currentQuestionIndex={finalCurrentQuestionIndex}
      selectedAnswers={finalSelectedAnswers}
      allQuestionsAnswered={allQuestionsAnswered}
      handleAnswerSelect={handleAnswerSelect}
      goToPrevious={goToPrevious}
      goToNext={goToNext}
      handleSubmit={handleSubmit}
      isLoading={finalIsLoading}
    />
  );

  const renderMainContent = () => {
    if (showInstructions) {
      return renderInstructions(false);
    }
    if (tempInstructions) {
      return renderInstructions(true);
    }
    if (finalIsSubmitted) {
      return renderCompletedQuiz();
    }
    return renderActiveQuiz();
  };

  if (error) {
    return <ErrorDisplay error={error} onDismiss={() => setError(null)} />;
  }

  return (
    <div className="flex flex-col md:flex-row w-full h-full overflow-y-auto bg-gray-900 rounded-2xl text-white" data-testid="quiz-template">
      <QuizSidebar
        isOpen={isOpen}
        setIsOpen={setIsOpen}
        showInstructions={showInstructions}
        questions={finalQuiz.questions || []}
        currentQuestionIndex={finalCurrentQuestionIndex}
        selectedAnswers={finalSelectedAnswers}
        visitedQuestions={finalVisitedQuestions}
        isSubmitted={finalIsSubmitted}
        dispatch={dispatch}
        toggleInstructions={toggleInstructions}
        currentQuestionSetter={(index) =>
          dispatch(setFinalSelectedAnswer({ questionIndex: index }))}
      />

      <div
        className={`flex-1 p-6 mt-20 md:mt-0 relative ${showInstructions ? "" : "ml-0 md:ml-16"}`}
        data-testid="quiz-content"
      >
        <h1 className="text-2xl font-bold text-purple-500">
          <span className="course-title">
            {selectedCourse?.courseName || "Course"} Quiz Assessment
          </span>
        </h1>

        {renderMainContent()}
      </div>
    </div>
  );
};

QuizTemplate.propTypes = {
  customCourseID: PropTypes.string,
  customUserID: PropTypes.string,
};

QuizTemplate.defaultProps = {
  customCourseID: null,
  customUserID: null,
};

export default QuizTemplate;
