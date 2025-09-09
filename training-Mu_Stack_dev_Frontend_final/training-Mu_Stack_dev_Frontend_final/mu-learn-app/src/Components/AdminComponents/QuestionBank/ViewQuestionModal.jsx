import React from "react";
import PropTypes from "prop-types";


const ViewQuestionModal = ({
  showViewModal,
  currentQuestion,
  closeViewModal,
  getQuestionTypeName,
  getTopicName,
  getCourseName,
  toggleQuestionStatus,
  openStatusConfirmationModal,
}) => {
  if (!showViewModal || !currentQuestion) return null;

  return (
    <div className="fixed inset-0 backdrop-blur-md bg-opacity-50 flex items-center justify-center z-50 cursor-pointer">
      <div className="bg-gray-700 rounded-xl p-6 w-full max-w-4xl max-h-screen overflow-y-auto ">
        <h3 className="text-xl font-semibold mb-4">Question Details</h3>
        <div className="bg-gray-800 p-4 rounded-lg mb-4">
          <h4 className="text-lg font-medium mb-2">Question:</h4>
          <p className="mb-4 break-words">{currentQuestion.questionText}</p>

          <h4 className="text-lg font-medium mb-2">Options:</h4>
          <ul className="list-disc pl-5 mb-4">
            {currentQuestion.options?.map((option) => (
                <li
                  key={option.optionID}
                  className={`${
                    option.isCorrect ? "text-green-400" : ""
                  } break-words`}
                >
                  {option.optionContent} {option.isCorrect && "(Correct)"}
                </li>
              ))}
          </ul>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="text-md font-medium">Question Type:</h4>
              <p>
                {currentQuestion.questionTypeDescription || "Not specified"}
              </p>
            </div>
            <div>
              <h4 className="text-md font-medium">Topic:</h4>
              <p>{currentQuestion.topicName || "Not specified"}</p>
            </div>
            <div>
              <h4 className="text-md font-medium">Course:</h4>
              <p>
                {getCourseName(currentQuestion.courseID) || "Not specified"}
              </p>
            </div>
            <div>
              <h4 className="text-md font-medium">Created By:</h4>
              <p>
                {currentQuestion.createdByName ||
                  currentQuestion.createdBy ||
                  "Unknown"}
              </p>
            </div>
            <div>
              <h4 className="text-md font-medium">Created Date:</h4>
              <p>
                {currentQuestion.createdDate
                  ? new Date(currentQuestion.createdDate).toLocaleString()
                  : "Unknown"}
              </p>
            </div>
            <div>
              <h4 className="text-md font-medium">Status:</h4>
              <p
                className={
                  currentQuestion.isActive ? "text-green-400" : "text-red-400"
                }
              >
                {currentQuestion.isActive ? "Active" : "Inactive"}
              </p>
            </div>
            {currentQuestion.comments && (
              <div className="col-span-1 md:col-span-2">
                <h4 className="text-md font-medium">Comments:</h4>
                <p className="break-words">{currentQuestion.comments}</p>
              </div>
            )}
          </div>
        </div>
        <div className="flex justify-end space-x-3">
          <button
            onClick={() => {
              closeViewModal();
              openStatusConfirmationModal(
                currentQuestion.questionID,
                currentQuestion.isActive
              );
            }}
            className={`px-4 py-2 text-white rounded transition cursor-pointer ${
              currentQuestion.isActive
                ? "bg-red-500 hover:bg-red-700"
                : "bg-green-500 hover:bg-green-700 cursor-pointer"
            }`}
          >
            {currentQuestion.isActive ? "Mark as Inactive" : "Mark as Active"}
          </button>
          <button
            onClick={closeViewModal}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-700 transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

ViewQuestionModal.propTypes = {
  showViewModal: PropTypes.bool.isRequired,
  currentQuestion: PropTypes.shape({
    questionID: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
      .isRequired,
    questionText: PropTypes.string,
    options: PropTypes.arrayOf(
      PropTypes.shape({
        optionID: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
          .isRequired,
        optionContent: PropTypes.string.isRequired,
        isCorrect: PropTypes.bool.isRequired,
      })
    ),
    questionTypeDescription: PropTypes.string,
    topicName: PropTypes.string,
    courseID: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    createdByName: PropTypes.string,
    createdBy: PropTypes.string,
    createdDate: PropTypes.string,
    isActive: PropTypes.bool,
    comments: PropTypes.string,
  }),
  closeViewModal: PropTypes.func.isRequired,
  getQuestionTypeName: PropTypes.func.isRequired,
  getTopicName: PropTypes.func.isRequired,
  getCourseName: PropTypes.func.isRequired,
  toggleQuestionStatus: PropTypes.func.isRequired,
  openStatusConfirmationModal: PropTypes.func.isRequired,
};

export default ViewQuestionModal;
