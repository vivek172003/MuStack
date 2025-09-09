import React from "react";
import PropTypes from "prop-types";
import ActiveInactiveFilter from "./ActiveInactiveFilter";
import CustomDropdown from "../CustomDropdown";

const QuestionFilters = ({
  courses,
  topics,
  questionTypes,
  selectedCourse,
  selectedTopic,
  selectedQuestionType,
  questionTypeLoading,
  activeView,
  setActiveView,
  handleCourseChange,
  handleTopicChange,
  handleQuestionTypeChange,
  resetFilters,
  searchText,
  handleSearchChange,
}) => {
  // Format data for custom dropdowns
  const courseOptions = [
    { value: "", label: "Select a course" },
    ...courses.map((course) => ({
      value: course.courseID,
      label: course.courseName,
    })),
  ];

  const topicOptions = [
    { value: "", label: "All Topics" },
    ...topics.map((topic) => ({
      value: topic.topicID,
      label: topic.topicName,
    })),
  ];

  const questionTypeOptions = [
    { value: "", label: "All Types" },
    ...questionTypes.map((type) => ({
      value: type.questionTypeID,
      label: type.questionTypeDescription,
    })),
  ];

  return (
    <div className="mb-6">
      <div className="flex flex-wrap gap-5 mb-0">
        {/* Search bar */}
        <div className="w-[250px]">
          <label
            htmlFor="search-filter"
            className="block text-sm font-medium text-gray-400 mb-1"
          >
            Search Questions
          </label>
          <input
            type="text"
            id="search-filter"
            value={searchText}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search question text..."
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
        {/* Active/Inactive Filter */}
        <div className="w-[200px]">
          <label
            htmlFor="status-filter"
            className="block text-sm font-medium text-gray-400 mb-1"
          >
            Question Status
          </label>
          <ActiveInactiveFilter
            activeView={activeView}
            setActiveView={setActiveView}
          />
        </div>
        {/* Course filter */}
        <div className="w-[200px]">
          <label
            htmlFor="course-filter"
            className="block text-sm font-medium text-gray-400 mb-1"
          >
            Course
          </label>
          <CustomDropdown
            options={courseOptions}
            value={selectedCourse}
            onChange={(value) => handleCourseChange({ target: { value } })}
            placeholder="Select a course"
          />
        </div>

        {/* Topic filter */}
        <div className="w-[200px]">
          <label
            htmlFor="topic-filter"
            className="block text-sm font-medium text-gray-400 mb-1"
          >
            Topic
          </label>
          <CustomDropdown
            options={topicOptions}
            value={selectedTopic}
            onChange={(value) => handleTopicChange({ target: { value } })}
            placeholder="All Topics"
            disabled={!selectedCourse}
          />
        </div>

        {/* Question Type filter */}
        <div className="w-[200px]">
          <label
            htmlFor="question-type-filter"
            className="block text-sm font-medium text-gray-400 mb-1"
          >
            Question Type
            {questionTypeLoading && (
              <span className="text-xs">(loading...)</span>
            )}
          </label>
          <CustomDropdown
            options={questionTypeOptions}
            value={selectedQuestionType}
            onChange={(value) =>
              handleQuestionTypeChange({ target: { value } })
            }
            placeholder="All Types"
          />
        </div>

        {/* Reset button */}
        <div className="flex items-end">
          <button
            onClick={resetFilters}
            className={`${
              selectedCourse || selectedTopic || selectedQuestionType
                ? "bg-purple-600 hover:bg-purple-700"
                : "bg-gray-600 hover:bg-gray-500 opacity-50"
            } text-white px-4 py-2 rounded-md transition cursor-pointer`}
            disabled={
              !selectedCourse && !selectedTopic && !selectedQuestionType
            }
          >
            Reset Filters
          </button>
        </div>
      </div>
    </div>
  );
};

QuestionFilters.propTypes = {
  courses: PropTypes.arrayOf(
    PropTypes.shape({
      courseID: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
        .isRequired,
      courseName: PropTypes.string.isRequired,
    })
  ).isRequired,
  topics: PropTypes.arrayOf(
    PropTypes.shape({
      topicID: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
        .isRequired,
      topicName: PropTypes.string.isRequired,
    })
  ).isRequired,
  questionTypes: PropTypes.arrayOf(
    PropTypes.shape({
      questionTypeID: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
        .isRequired,
      questionTypeDescription: PropTypes.string.isRequired,
    })
  ).isRequired,
  selectedCourse: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  selectedTopic: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  selectedQuestionType: PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.number,
  ]),
  questionTypeLoading: PropTypes.bool.isRequired,
  activeView: PropTypes.string.isRequired,
  setActiveView: PropTypes.func.isRequired,
  handleCourseChange: PropTypes.func.isRequired,
  handleTopicChange: PropTypes.func.isRequired,
  handleQuestionTypeChange: PropTypes.func.isRequired,
  resetFilters: PropTypes.func.isRequired,
  searchText: PropTypes.string.isRequired,
  handleSearchChange: PropTypes.func.isRequired,
};

export default QuestionFilters;
