import React from "react";
import { CheckCircle, AlertCircle, X, Info } from "lucide-react";
import PropTypes from "prop-types";

/**
 * Component to display import results in a popup
 *
 * @param {Object} props - Component props
 * @param {Object} props.resultPopup - Result popup data
 * @param {Function} props.closePopup - Function to close the popup
 */
const ImportResultsPopup = ({ resultPopup, closePopup }) => {
  const { data } = resultPopup;
  const isSuccess = data?.statusCode < 300;

  // Render successful imports section
  const renderSuccessfulImports = () => {
    const { courses } = data.responseBody;

    if (!courses || courses.length === 0) {
      return null;
    }

    return (
      <div className="mb-6">
        <h4 className="text-lg font-medium mb-3 text-black">
          Successfully Imported Courses
        </h4>
        <div className="space-y-4">
          {courses.map((course) => renderCourseItem(course))}
        </div>
      </div>
    );
  };

  // Render a single course item
  const renderCourseItem = (course) => (
    <div key={course.id || course.courseName} className="border rounded-md p-4 bg-gray-50">
      <h5 className="font-semibold mb-2 text-black">{course.courseName}</h5>

      {course.topics && course.topics.length > 0 ? (
        <div className="ml-4">
          <h6 className="font-medium mb-1 text-black">Topics:</h6>
          <ul className="list-disc ml-6 space-y-2">
            {course.topics.map((topic) =>
              renderTopicItem(topic)
            )}
          </ul>
        </div>
      ) : (
        <div className="ml-4 text-gray-500">No topics added</div>
      )}
    </div>
  );

  // Render a single topic item
  const renderTopicItem = (topic) => (
    <li key={topic.id || topic.topicName} className="text-black">
      <div className="font-medium">{topic.topicName}</div>

      {topic.subtopics && topic.subtopics.length > 0 ? (
        <div className="ml-4 mt-1">
          <div className="font-medium text-sm text-gray-700">Subtopics:</div>
          <ul className="list-circle ml-4">
            {topic.subtopics.map((subtopic) => (
              <li key={subtopic.id || subtopic.subtopicName} className="text-sm text-black">
                {subtopic.subtopicName}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="ml-4 mt-1 text-sm text-gray-500">
          No subtopics added
        </div>
      )}
    </li>
  );

  // Render failed imports section
  const renderFailedImports = () => {
    const { failed } = data.responseBody;

    if (!failed || failed.length === 0) {
      return null;
    }

    return (
      <div>
        <h4 className="text-lg font-medium mb-3 text-black">
          {isSuccess ? "Failed Imports" : "Security Issues Detected"}
        </h4>
        <div className="space-y-2">
          {failed.map((item) => renderFailedItem(item))}
        </div>
      </div>
    );
  };

  // Render a single failed item
  const renderFailedItem = (item) => (
    <div 
      key={item.id || `${item.courseTitle}-${item.reason}`} 
      className="border border-red-200 rounded-md p-3 bg-red-50"
    >
      <div className="flex items-start">
        <Info className="h-5 w-5 text-red-600 mr-2 mt-0.5" />
        <div>
          {item.courseTitle && (
            <span className="font-medium text-black">{item.courseTitle}:</span>
          )}
          <span className="text-black ml-1">{item.reason}</span>
          {item.recommendedFix && (
            <div className="mt-1 text-sm text-gray-700">
              {item.recommendedFix}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[80vh] overflow-hidden">
        <div className="flex justify-between items-center border-b p-4">
          <h3 className="text-xl font-semibold text-black">
            {isSuccess ? "Import Results" : "Validation Results"}
          </h3>
          <button
            onClick={closePopup}
            className="text-gray-500 hover:text-gray-700"
            aria-label="Close"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(80vh-8rem)]">
          {data && (
            <div>
              {/* Status Header */}
              <div
                className={`mb-4 p-3 rounded-md ${
                  isSuccess
                    ? "bg-green-50 border border-green-200"
                    : "bg-red-50 border border-red-200"
                }`}
              >
                <div className="flex items-center text-black">
                  {isSuccess ? (
                    <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
                  )}
                  <span className="font-medium">
                    {data.responseBody.message}
                  </span>
                </div>
              </div>

              {/* Successful Imports */}
              {renderSuccessfulImports()}

              {/* Failed Imports */}
              {renderFailedImports()}
            </div>
          )}
        </div>

        <div className="border-t p-4 flex justify-end">
          <button
            onClick={closePopup}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

ImportResultsPopup.propTypes = {
  resultPopup: PropTypes.shape({
    data: PropTypes.shape({
      statusCode: PropTypes.number.isRequired,
      responseBody: PropTypes.shape({
        message: PropTypes.string,
        courses: PropTypes.arrayOf(
          PropTypes.shape({
            id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
            courseName: PropTypes.string.isRequired,
            topics: PropTypes.arrayOf(
              PropTypes.shape({
                id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
                topicName: PropTypes.string.isRequired,
                subtopics: PropTypes.arrayOf(
                  PropTypes.shape({
                    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
                    subtopicName: PropTypes.string.isRequired,
                  })
                ),
              })
            ),
          })
        ),
        failed: PropTypes.arrayOf(
          PropTypes.shape({
            id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
            courseTitle: PropTypes.string,
            reason: PropTypes.string.isRequired,
            recommendedFix: PropTypes.string,
          })
        ),
      }),
    }),
  }).isRequired,
  closePopup: PropTypes.func.isRequired,
};

export default ImportResultsPopup;