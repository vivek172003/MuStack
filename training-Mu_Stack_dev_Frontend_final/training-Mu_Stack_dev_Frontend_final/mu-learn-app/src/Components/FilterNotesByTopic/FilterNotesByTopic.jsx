import React, { useState, useEffect } from "react";
import { FaAngleDown } from "../../assets/AssetsImport";
import PropTypes from "prop-types";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";

const FilterNotesByTopic = ({
  courseId,
  onTopicSelect,
  selectedTopic: externalSelectedTopic,
  onClearTopic,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [internalSelectedTopic, setInternalSelectedTopic] = useState(null);
  const topicsByCourse = useSelector((state) => state.topics.topicsByCourse);
  const loading = useSelector((state) => state.topics.loading);
  const error = useSelector((state) => state.topics.error);

  const selectedTopic =
    externalSelectedTopic !== undefined
      ? externalSelectedTopic
      : internalSelectedTopic;

  useEffect(() => {
    if (!courseId) {
      setInternalSelectedTopic(null);
    }
    if (
      selectedTopic &&
      courseId &&
      topicsByCourse[courseId] &&
      !topicsByCourse[courseId].some((t) => t.topicId === selectedTopic.topicId)
    ) {
      handleClearTopic();
    }
  }, [courseId, topicsByCourse, selectedTopic]);

  useEffect(() => {
    if (error) {
      toast.error(`Failed to load topics: ${error}`);
    }
  }, [error]);

  const handleTopicSelect = (topic) => {
    const newSelection = topic
      ? {
          topicId: topic.topicId,
          topicName: topic.topicName,
        }
      : null;
    setInternalSelectedTopic(newSelection);
    setIsOpen(false);
    onTopicSelect?.(newSelection);
  };

  const handleClearTopic = () => {
    setInternalSelectedTopic(null);
    setIsOpen(false);
    onClearTopic?.();
    toast.info("Topic filter cleared");
  };

  const isDisabled = !courseId || loading || !topicsByCourse[courseId]?.length;

  // Extracted ternary operation into an independent statement
  let dropdownText;
  if (loading) {
    dropdownText = "Loading...";
  } else if (!topicsByCourse[courseId]?.length) {
    dropdownText = "No topics available";
  } else {
    dropdownText = selectedTopic?.topicName || "All Topics";
  }

  return (
    <div className="relative w-52 -mt-2">
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={isDisabled}
        className={`text-white bg-gray-900 gap-2 font-medium rounded-lg text-sm px-3 py-2 text-center flex items-center w-full justify-between ${
          isDisabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
        }`}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        {dropdownText}
        {!isDisabled && (
          <FaAngleDown
            className={`transition-transform ${
              isOpen ? "rotate-180" : "rotate-0"
            }`}
            aria-hidden="true"
          />
        )}
      </button>
      {isOpen && topicsByCourse[courseId]?.length > 0 && (
        <div className="absolute left-0 mt-2 z-10 w-full bg-gray-700 rounded-lg shadow-lg">
          <ul className="py-1 text-sm text-gray-200 max-h-40 overflow-y-auto">
            <li>
              <button
                onClick={() => handleTopicSelect(null)}
                className="block px-4 py-2 hover:bg-gray-600 w-full text-left cursor-pointer"
                type="button"
              >
                All Topics
              </button>
            </li>
            {topicsByCourse[courseId]
              .filter((topic) => topic.isActive)
              .map((topic) => (
                <li key={topic.topicId}>
                  <button
                    onClick={() => handleTopicSelect(topic)}
                    className="block px-4 py-2 hover:bg-gray-600 w-full text-left cursor-pointer"
                    type="button"
                  >
                    {topic.topicName}
                  </button>
                </li>
              ))}
          </ul>
        </div>
      )}
    </div>
  );
};

FilterNotesByTopic.propTypes = {
  courseId: PropTypes.number,
  onTopicSelect: PropTypes.func,
  onClearTopic: PropTypes.func,
  selectedTopic: PropTypes.shape({
    topicId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    topicName: PropTypes.string,
  }),
};

export default FilterNotesByTopic;