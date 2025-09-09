import React from "react";
import PropTypes from "prop-types";

const InstructionsView = ({ startQuiz, backToQuiz, isInQuiz }) => (
  <div className="mt-4">
    <h2 className="text-xl mb-4">Quiz Instructions</h2>
    <ul className="list-disc ml-5 space-y-2">
      <li>This quiz consists of multiple-choice questions.</li>
      <li>Answer all questions to submit the quiz.</li>
      <li>
        You can navigate between questions using the sidebar or the
        next/previous buttons.
      </li>
      <li>Once submitted, you cannot change your answers.</li>
    </ul>

    {isInQuiz ? (
      <button
        onClick={backToQuiz}
        className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-md mt-6 cursor-pointer"
      >
        Back to Quiz
      </button>
    ) : (
      <button
        onClick={startQuiz}
        className="bg-purple-500 hover:bg-purple-600 text-white font-bold py-2 px-4 rounded-md mt-6 cursor-pointer"
      >
        Start Quiz
      </button>
    )}
  </div>
);

InstructionsView.propTypes = {
  startQuiz: PropTypes.func.isRequired,
  backToQuiz: PropTypes.func.isRequired,
  isInQuiz: PropTypes.bool.isRequired,
};

export default InstructionsView;
