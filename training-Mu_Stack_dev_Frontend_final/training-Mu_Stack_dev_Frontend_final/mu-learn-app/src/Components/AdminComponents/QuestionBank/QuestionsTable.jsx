import React, { useState } from "react";
import { FaEye, FaEdit } from "react-icons/fa";
import PropTypes from "prop-types";

const QuestionsTable = ({
  filteredQuestions,
  getCorrectAnswer,
  getQuestionTypeName,
  getTopicName,
  toggleQuestionStatus,
  handleView,
  handleEdit,
  questionTypeLoading,
  openStatusConfirmationModal,
}) => {
  return (
    <div className="w-full h-auto shadow-md rounded-lg">
      <div className="overflow-x-auto overflow-y-auto rounded-lg max-h-96 custom-scrollbar">
        <table className="w-full table-fixed bg-white">
          <thead className="bg-gray-700 text-black uppercase text-sm sticky top-0">
            <tr className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
              <th className="p-3 text-left w-1/4">Question</th>
              <th className="p-3 text-left w-1/4">Options & Answers</th>
              <th className="p-3 text-left w-1/8">Question Type</th>
              <th className="p-3 text-left w-1/8">Topic</th>
              <th className="p-3 text-center w-1/8">Status</th>
              <th className="p-3 text-center w-1/8">Actions</th>
            </tr>
          </thead>
          <tbody className="text-gray-600 text-sm">
            {filteredQuestions.length > 0 ? (
              filteredQuestions.map((question) => (
                <QuestionRow
                  key={question.questionID}
                  question={question}
                  getCorrectAnswer={getCorrectAnswer}
                  getQuestionTypeName={getQuestionTypeName}
                  getTopicName={getTopicName}
                  openStatusConfirmationModal={openStatusConfirmationModal}
                  handleView={handleView}
                  handleEdit={handleEdit}
                />
              ))
            ) : (
              <tr className="text-center">
                <td colSpan={6} className="p-3 text-black-300">
                  {questionTypeLoading
                    ? "Loading questions..."
                    : "No questions found. Try adjusting your filters."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

QuestionsTable.propTypes = {
  filteredQuestions: PropTypes.arrayOf(
    PropTypes.shape({
      questionID: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
        .isRequired,
      questionText: PropTypes.string,
      isActive: PropTypes.bool,
    })
  ).isRequired,
  getCorrectAnswer: PropTypes.func.isRequired,
  getQuestionTypeName: PropTypes.func.isRequired,
  getTopicName: PropTypes.func.isRequired,
  toggleQuestionStatus: PropTypes.func.isRequired,
  handleView: PropTypes.func.isRequired,
  handleEdit: PropTypes.func.isRequired,
  questionTypeLoading: PropTypes.bool.isRequired,
  openStatusConfirmationModal: PropTypes.func.isRequired,
};

const QuestionRow = ({
  question,
  getQuestionTypeName,
  getTopicName,
  handleView,
  handleEdit,
}) => {
  const [showFullQuestion, setShowFullQuestion] = useState(false);
  const [showFullOptions, setShowFullOptions] = useState(false);

  const questionText = question.questionText || "";
  const questionTypeName =
    getQuestionTypeName(question.questionID) || "Not specified";
    let topicName;

    if (question.topicID) {
      topicName = getTopicName(question.topicID);
    } else if (question.topicCourseMapping?.topicID) {
      topicName = getTopicName(question.topicCourseMapping.topicID);
    } else {
      topicName = "Not specified";
    }
    

  // Check if text exceeds reasonable length
  const questionIsLong = questionText.length > 100;

  // Get options for the question
  const options = question.options || [];
  const optionsExist = options.length > 0;
  const optionsAreMany = options.length > 3;

  return (
    <tr className="bg-gray-800 border-b border-gray-700">
      <td className="p-3 text-left">
        <div className="px-2 py-2 text-sm text-gray-300">
          <div className={showFullQuestion ? "" : "line-clamp-3"}>
            {questionText}
          </div>
          {questionIsLong && (
            <button
              onClick={() => setShowFullQuestion(!showFullQuestion)}
              className="text-purple-400 hover:text-purple-300 text-xs mt-1 cursor-pointer"
            >
              {showFullQuestion ? "Show less" : "Show more..."}
            </button>
          )}
        </div>
      </td>
      <td className="p-3 text-left">
        <div className="px-2 py-2 text-sm text-gray-300">
          {optionsExist ? (
            <div className={showFullOptions ? "" : "line-clamp-3"}>
              <ul className="list-disc pl-5">
                {options.map((option, index) => (
                  <li
                    key={option.optionID || index}
                    className={option.isCorrect ? "text-green-400" : ""}
                  >
                    {option.optionContent}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <span className="italic text-gray-400">No options available</span>
          )}
          {optionsAreMany && (
            <button
              onClick={() => setShowFullOptions(!showFullOptions)}
              className="text-purple-400 hover:text-purple-300 text-xs mt-1 cursor-pointer"
            >
              {showFullOptions ? "Show less" : "Show more..."}
            </button>
          )}
        </div>
      </td>
      <td className="p-3 text-left text-gray-300 text-sm">
        {questionTypeName}
      </td>
      <td className="p-3 text-left text-gray-300 text-sm">{topicName}</td>
      <td className="p-3 text-center">
        <div className="flex justify-center">
          <span
            className={`px-4 py-1 rounded-full text-white cursor-default ${
              question.isActive ? "bg-green-500" : "bg-red-500"
            }`}
          >
            {question.isActive ? "Active" : "Inactive"}
          </span>
        </div>
      </td>
      <td className="p-3 text-center">
        <div className="flex justify-center space-x-2">
          <button
            onClick={() => handleView(question)}
            className="bg-blue-500 text-white p-2 rounded-md hover:bg-blue-700 transition cursor-pointer"
            title="View"
          >
            <FaEye />
          </button>
          <button
            onClick={() => handleEdit(question.questionID)}
            className="bg-yellow-500 text-white p-2 rounded-md hover:bg-yellow-700 transition cursor-pointer"
            title="Edit"
          >
            <FaEdit />
          </button>
        </div>
      </td>
    </tr>
  );
};
QuestionRow.propTypes = {
  question: PropTypes.shape({
    questionID: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
      .isRequired,
    questionText: PropTypes.string,
    isActive: PropTypes.bool,
    options: PropTypes.arrayOf(
      PropTypes.shape({
        optionID: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        optionContent: PropTypes.string,
        isCorrect: PropTypes.bool,
      })
    ),
    topicID: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    topicCourseMapping: PropTypes.shape({
      topicID: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    }),
  }).isRequired,
  getQuestionTypeName: PropTypes.func.isRequired,
  getTopicName: PropTypes.func.isRequired,
  handleView: PropTypes.func.isRequired,
  handleEdit: PropTypes.func.isRequired,
};

export default QuestionsTable;
