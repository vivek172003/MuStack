import React from "react";
import PropTypes from "prop-types";
import NavigationButtons from "./NavigationButtons";

const ActiveQuizView = ({
  questions,
  currentQuestionIndex,
  selectedAnswers,
  allQuestionsAnswered,
  handleAnswerSelect,
  goToPrevious,
  goToNext,
  handleSubmit,
  isLoading,
}) => {
  const currentQuestion = questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === questions.length - 1;

  return (
    <div className="mt-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold">
          Question {currentQuestionIndex + 1} of {questions.length}
        </h3>
        <span className="bg-gray-700 px-3 py-1 rounded-full text-sm">
          {allQuestionsAnswered
            ? "All questions answered"
            : `${selectedAnswers.filter((a) => a !== null).length}/${
                questions.length
              } answered`}
        </span>
      </div>

      <div className="bg-gray-800 p-4 rounded-md mb-4 max-h-48 overflow-auto">
        <p className="text-lg break-words whitespace-pre-wrap  select-none cursor-not-allowed">
          {currentQuestion?.questionText || "Loading question..."}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
        {currentQuestion?.options?.map((option) => (
          <button
            key={option.optionID}
            className={`min-h-20 h-auto max-h-40 overflow-auto flex items-center justify-start p-4 rounded-md transition-colors duration-200 text-left cursor-pointer
                ${
                  selectedAnswers[currentQuestionIndex] === option.optionID
                    ? "bg-purple-500 border-2 border-purple-300"
                    : "bg-gray-700 hover:bg-gray-600"
                }`}
            onClick={() => handleAnswerSelect(option.optionID)}
            style={{ wordBreak: "break-word", whiteSpace: "normal" }}
          >
            {option.optionText}
          </button>
        ))}
      </div>

      <NavigationButtons
        currentQuestionIndex={currentQuestionIndex}
        totalQuestions={questions.length}
        goToPrevious={goToPrevious}
        goToNext={goToNext}
        handleSubmit={handleSubmit}
        allQuestionsAnswered={allQuestionsAnswered}
        isLoading={isLoading}
        isLastQuestion={isLastQuestion}
      />
    </div>
  );
};

ActiveQuizView.propTypes = {
  questions: PropTypes.arrayOf(
    PropTypes.shape({
      questionText: PropTypes.string,
      options: PropTypes.arrayOf(
        PropTypes.shape({
          optionID: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
            .isRequired,
          optionText: PropTypes.string.isRequired,
        })
      ),
    })
  ).isRequired,
  currentQuestionIndex: PropTypes.number.isRequired,
  selectedAnswers: PropTypes.array.isRequired,
  allQuestionsAnswered: PropTypes.bool.isRequired,
  handleAnswerSelect: PropTypes.func.isRequired,
  goToPrevious: PropTypes.func.isRequired,
  goToNext: PropTypes.func.isRequired,
  handleSubmit: PropTypes.func.isRequired,
  isLoading: PropTypes.bool.isRequired,
};

export default ActiveQuizView;
