import React from "react";
import PropTypes from "prop-types";
import { ChevronDown, ChevronUp } from "../../../assets/AssetsImport";
import SubtopicItem from "./SubtopicItem";

const TopicItem = ({
  topic,
  index,
  topics,
  setTopics,
  errors,
  setErrors,
  touched,
  setTouched,
  setConfirmModal,
  setConfirmAction,
  setConfirmMessage,
}) => {
  const toggleTopicAccordion = () => {
    const newTopics = [...topics];
    newTopics[index].isOpen = !newTopics[index].isOpen;
    setTopics(newTopics);
  };

  const handleTopicChange = (field, value) => {
    const newTopics = [...topics];
    newTopics[index][field] = value;
    setTopics(newTopics);

    if (field === "topicName") {
      const error = value.trim() ? "" : "Topic name is required";
      setErrors((prev) => ({
        ...prev,
        [`topic_${index}_name`]: error,
      }));
    }
  };

  const removeTopic = () => {
    setConfirmMessage("Are you sure you want to remove this topic?");
    setConfirmAction(() => () => {
      const newTopics = [...topics];
      newTopics.splice(index, 1);
      setTopics(newTopics);

      const newErrors = { ...errors };
      delete newErrors[`topic_${index}_name`];
      for (let i = index + 1; i < topics.length; i++) {
        if (newErrors[`topic_${i}_name`]) {
          newErrors[`topic_${i - 1}_name`] = newErrors[`topic_${i}_name`];
          delete newErrors[`topic_${i}_name`];
        }
      }
      if (newTopics.length === 0) {
        newErrors.topics = "At least one topic is required";
      }
      setErrors(newErrors);
    });
    setConfirmModal(true);
  };

  const addSubtopic = () => {
    const newTopics = [...topics];
    if (!newTopics[index].subtopics) {
      newTopics[index].subtopics = [];
    }
    newTopics[index].subtopics.push({
      subtopicName: "",
      isActive: true,
      isOpen: true,
      subtopicContent: [],
    });
    setTopics(newTopics);
  };

  return (
    <div
      className={`mb-4 border ${
        errors[`topic_${index}_name`] ? "border-red-500" : "border-gray-600"
      } rounded-lg`}
    >
      <button
        className="bg-gray-700 px-4 py-2 flex justify-between items-center cursor-pointer w-full"
        onClick={(e) => {
            e.stopPropagation();
            toggleTopicAccordion()
          }}
        type="button"
        onKeyDown={(e) => {
          if (e.key === "Enter") toggleTopicAccordion();
        }}
        tabIndex={0}
        aria-label={`Toggle topic ${index + 1}`}
      >
        <span>{topic.topicName ? topic.topicName : `Topic ${index + 1}`}</span>
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              removeTopic();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") removeTopic();
            }}
            className="bg-red-600 px-2 py-1 rounded-lg text-white text-sm cursor-pointer"
          >
            Remove
          </button>
          <span>
            {topic.isOpen ? <ChevronUp /> : <ChevronDown />}
          </span>
        </div>
      </button>
      {topic.isOpen && (
        <div className="p-4 space-y-3">
          <input
            type="text"
            placeholder="Topic Name *"
            value={topic.topicName}
            onChange={(e) => handleTopicChange("topicName", e.target.value)}
            className={`w-full p-2 rounded-lg bg-gray-700 text-white ${
              errors[`topic_${index}_name`] ? "border border-red-500" : ""
            }`}
          />
          {errors[`topic_${index}_name`] && (
            <p className="text-red-500 text-sm">{errors[`topic_${index}_name`]}</p>
          )}
          <textarea
            placeholder="Comments (optional)"
            value={topic.comments || ""}
            onChange={(e) => handleTopicChange("comments", e.target.value)}
            className="w-full p-2 rounded-lg bg-gray-700 text-white"
          />
          <div className="mt-4">
            <h3 className="text-gray-300 font-semibold">Subtopics</h3>
            {topic.subtopics?.map((subtopic, subtopicIndex) => (
                <SubtopicItem
                  key={subtopicIndex}
                  subtopic={subtopic}
                  topicIndex={index}
                  subtopicIndex={subtopicIndex}
                  topics={topics}
                  setTopics={setTopics}
                  errors={errors}
                  setErrors={setErrors}
                  touched={touched}
                  setTouched={setTouched}
                />
              ))}
            <button
              type="button"
              onClick={addSubtopic}
              className="bg-purple-600 px-3 py-1 rounded-lg text-white mt-3 cursor-pointer"
            >
              + Add Subtopic
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

TopicItem.propTypes = {
  topic: PropTypes.object.isRequired,
  index: PropTypes.number.isRequired,
  topics: PropTypes.array.isRequired,
  setTopics: PropTypes.func.isRequired,
  errors: PropTypes.object.isRequired,
  setErrors: PropTypes.func.isRequired,
  touched: PropTypes.object.isRequired,
  setTouched: PropTypes.func.isRequired,
  setConfirmModal: PropTypes.func.isRequired,
  setConfirmAction: PropTypes.func.isRequired,
  setConfirmMessage: PropTypes.func.isRequired,
};

export default TopicItem;