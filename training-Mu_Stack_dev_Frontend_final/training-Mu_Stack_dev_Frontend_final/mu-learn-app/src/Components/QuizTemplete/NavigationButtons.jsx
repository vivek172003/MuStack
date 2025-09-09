import React from "react";
import PropTypes from "prop-types";
import { ChevronLeft, ChevronRight } from "../../assets/AssetsImport";

const NavigationButtons = ({
  currentQuestionIndex,
  goToPrevious,
  goToNext,
  handleSubmit,
  allQuestionsAnswered,
  isLoading,
  totalQuestions,
}) => {
  const isPreviousDisabled = currentQuestionIndex === 0;
  const isNextDisabled = currentQuestionIndex === totalQuestions - 1;

  return (
    <div className="mt-6 flex justify-between items-center gap-4">
      <button
        onClick={goToPrevious}
        disabled={isPreviousDisabled}
        className={`bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-md flex items-center cursor-pointer ${
          isPreviousDisabled ? "opacity-50 " : ""
        }`}
      >
        <ChevronLeft size={16} className="mr-1" /> Previous
      </button>

      <button
        onClick={handleSubmit}
        disabled={!allQuestionsAnswered || isLoading}
        className={`text-white font-bold py-2 px-4 rounded-md transition-all ${
          !allQuestionsAnswered || isLoading
            ? "bg-gray-500 cursor-not-allowed"
            : "bg-red-500 hover:bg-red-600 cursor-pointer"
        }`}
      >
        {isLoading ? "Submitting..." : "Submit Quiz"}
      </button>

      <button
        onClick={goToNext}
        disabled={isNextDisabled}
        className={`bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-md flex items-center cursor-pointer ${
          isNextDisabled ? "opacity-50 " : ""
        }`}
      >
        Next <ChevronRight size={16} className="ml-2" />
      </button>
    </div>
  );
};

NavigationButtons.propTypes = {
  currentQuestionIndex: PropTypes.number.isRequired,
  totalQuestions: PropTypes.number.isRequired,
  goToPrevious: PropTypes.func.isRequired,
  goToNext: PropTypes.func.isRequired,
  handleSubmit: PropTypes.func.isRequired,
  allQuestionsAnswered: PropTypes.bool.isRequired,
  isLoading: PropTypes.bool.isRequired,
};

export default NavigationButtons;
