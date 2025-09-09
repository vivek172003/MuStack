import React from "react";
import PropTypes from "prop-types";

const QuizCompletedView = ({
  finalScore,
  questions,
  handleRestartQuiz,
  navigateToTrackProgress,
}) => (
  <div className="mt-4">
    <h2 className="text-xl font-bold mb-2">Quiz Completed!</h2>
    <div className="bg-gray-800 p-4 rounded-md mb-4">
      <p className="text-lg">
        Your Score:{" "}
        <span className="text-green-500 font-bold">{finalScore}</span> /{" "}
        {questions?.length}
      </p>
      <div className="w-full bg-gray-700 rounded-full h-2.5 mt-2">
        <div
          className="bg-green-500 h-2.5 rounded-full"
          style={{
            width: `${(finalScore / questions?.length) * 100}%`,
          }}
        ></div>
      </div>
      <p className="mt-3 text-sm text-gray-300">
        You answered {finalScore} out of {questions?.length} questions
        correctly.
      </p>
    </div>
    <div className="flex gap-2">
      <button
        onClick={handleRestartQuiz}
        className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded-md cursor-pointer"
      >
        Retake Quiz
      </button>
      <button
        onClick={navigateToTrackProgress}
        className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-md cursor-pointer"
      >
        Track Progress
      </button>
    </div>
  </div>
);

QuizCompletedView.propTypes = {
  finalScore: PropTypes.number.isRequired,
  questions: PropTypes.array.isRequired,
  handleRestartQuiz: PropTypes.func.isRequired,
  navigateToTrackProgress: PropTypes.func.isRequired,
};

export default QuizCompletedView;
