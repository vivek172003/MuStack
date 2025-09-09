import React from "react";
import PropTypes from "prop-types";
import { ChevronLeft, ChevronRight, BookOpen } from "../../assets/AssetsImport";
import { getQuestionButtonClass } from "./quizHelpers";

const QuizSidebar = ({
  isOpen,
  setIsOpen,
  showInstructions,
  questions,
  currentQuestionIndex,
  selectedAnswers,
  visitedQuestions,
  isSubmitted,
  toggleInstructions,
  currentQuestionSetter,
}) => {
  return (
    <div
      data-testid="quiz-sidebar"
      className={`p-4 fixed md:relative transition-all duration-300 ${
        isOpen ? "w-64" : "w-16"
      } bg-gray-800 z-10 h-screen md:h-auto`}
    >
      {!showInstructions && (
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer bg-gray-600 hover:bg-gray-600 transition-all duration-500
            ${
              isOpen
                ? "absolute top-4 right-4 z-50"
                : "absolute top-10 transform -translate-y-1/2"
            } ${isSubmitted ? "cursor-not-allowed opacity-50" : ""}`}
          disabled={isSubmitted}
          aria-label={isOpen ? "Collapse sidebar" : "Expand sidebar"}
        >
          {isOpen ? <ChevronLeft /> : <ChevronRight />}
        </button>
      )}

      {!isOpen && (
        <div className="flex items-center justify-end mb-16 h-full">
          <p
            className="text-gray-400 text-2xl font-semibold tracking-wide"
            style={{
              writingMode: "vertical-rl",
              transform: "rotate(180deg)",
              whiteSpace: "nowrap",
            }}
          >
            Quiz <span className="text-purple-500"> Questions</span>
          </p>
        </div>
      )}

      {isOpen && !showInstructions && (
        <div>
          <h3 className="text-2xl font-bold mb-4">
            Quiz <span className="text-purple-500">Questions</span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {questions.map((_, index) => (
              <button
                key={index}
                onClick={() => currentQuestionSetter(index)}
                className={`cursor-pointer ${getQuestionButtonClass(
                  index,
                  currentQuestionIndex,
                  selectedAnswers,
                  visitedQuestions
                )}`}
                aria-label={`Question ${index + 1}`}
                disabled={isSubmitted}
              >
                {index + 1}
              </button>
            ))}
          </div>

          <button
            onClick={toggleInstructions}
            className="mt-8 flex items-center justify-center w-full bg-gray-700 hover:bg-gray-600 py-2 px-4 rounded-md text-sm cursor-pointer"
          >
            <BookOpen size={16} className="mr-2" /> Instructions
          </button>
        </div>
      )}
    </div>
  );
};

QuizSidebar.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  setIsOpen: PropTypes.func.isRequired,
  showInstructions: PropTypes.bool.isRequired,
  questions: PropTypes.array.isRequired,
  currentQuestionIndex: PropTypes.number.isRequired,
  selectedAnswers: PropTypes.array.isRequired,
  visitedQuestions: PropTypes.array.isRequired,
  isSubmitted: PropTypes.bool.isRequired,
  toggleInstructions: PropTypes.func.isRequired,
  currentQuestionSetter: PropTypes.func.isRequired,
};

export default QuizSidebar;
