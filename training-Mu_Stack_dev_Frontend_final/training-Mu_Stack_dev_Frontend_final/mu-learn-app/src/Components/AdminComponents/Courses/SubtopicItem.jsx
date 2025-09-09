import React from "react";
import PropTypes from "prop-types";
import { ChevronDown, ChevronUp } from "../../../assets/AssetsImport";
import ContentSection from "./ContentSection";

const SubtopicItem = ({
  subtopic,
  topicIndex,
  subtopicIndex,
  topics,
  setTopics,
  errors,
  setErrors,
 
}) => {
  const toggleSubtopicAccordion = () => {
    const newTopics = [...topics];
    newTopics[topicIndex].subtopics[subtopicIndex].isOpen =
      !newTopics[topicIndex].subtopics[subtopicIndex].isOpen;
    setTopics(newTopics);
  };

  const handleSubtopicChange = (field, value) => {
    const newTopics = [...topics];
    newTopics[topicIndex].subtopics[subtopicIndex][field] = value;
    setTopics(newTopics);

    if (field === "subtopicName") {
      const error = !value?.trim() ? "Subtopic name is required" : "";
      setErrors((prev) => ({
        ...prev,
        [`subtopic_${topicIndex}_${subtopicIndex}_name`]: error,
      }));
    }
  };

  const removeSubtopic = () => {
    const newTopics = [...topics];
    newTopics[topicIndex].subtopics.splice(subtopicIndex, 1);
    setTopics(newTopics);
  };

  const addContentSection = () => {
    const newTopics = [...topics];
    if (!newTopics[topicIndex].subtopics[subtopicIndex].subtopicContent) {
      newTopics[topicIndex].subtopics[subtopicIndex].subtopicContent = [];
    }
    newTopics[topicIndex].subtopics[subtopicIndex].subtopicContent.push({
      heading: "",
      contentPoints: [""],
      language: "",
      codeSnippets: [""],
    });
    setTopics(newTopics);
  };

  return (
    <div
      className={`mt-3 border ${
        errors[`subtopic_${topicIndex}_${subtopicIndex}_name`]
          ? "border-red-500"
          : "border-gray-600"
      } rounded-lg`}
    >
      <button
      type="button"
        className="bg-gray-700 px-4 py-2 flex justify-between items-center cursor-pointer w-full"
        onClick={(e) => {
            e.stopPropagation();
            toggleSubtopicAccordion();
          }}
        onKeyDown={(e) => {
          if (e.key === "Enter") toggleSubtopicAccordion();
        }}
        tabIndex={0}
      >
        <span>
          {subtopic.subtopicName
            ? subtopic.subtopicName
            : `Subtopic ${subtopicIndex + 1}`}
        </span>
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              removeSubtopic();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") removeSubtopic();
            }}
            className="bg-red-600 px-2 py-1 rounded-lg text-white text-sm cursor-pointer"
          >
            Remove
          </button>
          <span>
            {subtopic.isOpen ? <ChevronUp /> : <ChevronDown />}
          </span>
        </div>
      </button>
      {subtopic.isOpen && (
        <div className="p-4 space-y-3">
          <input
            type="text"
            placeholder="Subtopic Name *"
            value={subtopic.subtopicName || ""}
            onChange={(e) =>
              handleSubtopicChange("subtopicName", e.target.value)
            }
            className={`w-full p-2 rounded-lg bg-gray-700 text-white ${
              errors[`subtopic_${topicIndex}_${subtopicIndex}_name`]
                ? "border border-red-500"
                : ""
            }`}
          />
          {errors[`subtopic_${topicIndex}_${subtopicIndex}_name`] && (
            <p className="text-red-500 text-sm mt-1">
              {errors[`subtopic_${topicIndex}_${subtopicIndex}_name`]}
            </p>
          )}
          <div className="mt-4">
            <h4 className="text-gray-300">Content Sections</h4>
            {subtopic.subtopicContent?.map((content, contentIndex) => (
                <ContentSection
                  key={contentIndex}
                  content={content}
                  topicIndex={topicIndex}
                  subtopicIndex={subtopicIndex}
                  contentIndex={contentIndex}
                  topics={topics}
                  setTopics={setTopics}
                  errors={errors}
                  setErrors={setErrors}
                />
              ))}
            <button
              type="button"
              onClick={addContentSection}
              className="bg-purple-600 px-3 py-1 rounded-lg text-white mt-2 cursor-pointer"
            >
              + Add Content Section
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

SubtopicItem.propTypes = {
  subtopic: PropTypes.object.isRequired,
  topicIndex: PropTypes.number.isRequired,
  subtopicIndex: PropTypes.number.isRequired,
  topics: PropTypes.array.isRequired,
  setTopics: PropTypes.func.isRequired,
  errors: PropTypes.object.isRequired,
  setErrors: PropTypes.func.isRequired,
};

export default SubtopicItem;
