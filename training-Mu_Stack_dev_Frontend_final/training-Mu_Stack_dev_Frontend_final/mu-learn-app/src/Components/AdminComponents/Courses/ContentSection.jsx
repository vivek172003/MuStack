import React from "react";
import PropTypes from "prop-types";
import CustomDropdown from "./CustomDropDown";
import { programmingLanguages } from "./constants";

const ContentSection = ({
  content,
  topicIndex,
  subtopicIndex,
  contentIndex,
  topics,
  setTopics,
  errors,
  setErrors,
}) => {
  const handleContentChange = (field, value) => {
    const newTopics = [...topics];
    newTopics[topicIndex].subtopics[subtopicIndex].subtopicContent[contentIndex][
      field
    ] = value;
    setTopics(newTopics);

    if (field === "heading") {
        const error = !value?.trim() ? "Content section heading is required" : "";
      setErrors((prev) => ({
        ...prev,
        [`content_${topicIndex}_${subtopicIndex}_${contentIndex}_heading`]: error,
      }));
    } else if (field === "language") {
      const error = !value?.trim() ? "Programming language is required" : "";
      setErrors((prev) => ({
        ...prev,
        [`content_${topicIndex}_${subtopicIndex}_${contentIndex}_language`]: error,
      }));
    }
  };

  const handleContentPointsChange = (pointIndex, value) => {
    const newTopics = JSON.parse(JSON.stringify(topics));
    newTopics[topicIndex].subtopics[subtopicIndex].subtopicContent[
      contentIndex
    ].contentPoints[pointIndex] = value;
    setTopics(newTopics);

    const error = !value?.trim() ? "Content point cannot be empty" : "";
    setErrors((prev) => ({
      ...prev,
      [`content_${topicIndex}_${subtopicIndex}_${contentIndex}_point_${pointIndex}`]:
        error,
    }));
  };

  const addContentPoint = () => {
    const newTopics = [...topics];
    newTopics[topicIndex].subtopics[subtopicIndex].subtopicContent[
      contentIndex
    ].contentPoints.push("");
    setTopics(newTopics);
  };

  const removeContentPoint = (pointIndex) => {
    const newTopics = [...topics];
    if (
      newTopics[topicIndex].subtopics[subtopicIndex].subtopicContent[
        contentIndex
      ].contentPoints.length > 1
    ) {
      newTopics[topicIndex].subtopics[subtopicIndex].subtopicContent[
        contentIndex
      ].contentPoints.splice(pointIndex, 1);
      setTopics(newTopics);
    }
  };

  const handleCodeSnippetChange = (snippetIndex, value) => {
    const newTopics = JSON.parse(JSON.stringify(topics));
    newTopics[topicIndex].subtopics[subtopicIndex].subtopicContent[
      contentIndex
    ].codeSnippets[snippetIndex] = value;
    setTopics(newTopics);

    const error = !value?.trim() ? "Code snippet cannot be empty" : "";
    setErrors((prev) => ({
      ...prev,
      [`content_${topicIndex}_${subtopicIndex}_${contentIndex}_snippet_${snippetIndex}`]:
        error,
    }));
  };

  const addCodeSnippet = () => {
    const newTopics = [...topics];
    newTopics[topicIndex].subtopics[subtopicIndex].subtopicContent[
      contentIndex
    ].codeSnippets.push("");
    setTopics(newTopics);
  };

  const removeCodeSnippet = (snippetIndex) => {
    const newTopics = [...topics];
    if (
      newTopics[topicIndex].subtopics[subtopicIndex].subtopicContent[
        contentIndex
      ].codeSnippets.length > 1
    ) {
      newTopics[topicIndex].subtopics[subtopicIndex].subtopicContent[
        contentIndex
      ].codeSnippets.splice(snippetIndex, 1);
      setTopics(newTopics);
    }
  };

  return (
    <div
      className={`mt-3 border ${
        errors[
          `content_${topicIndex}_${subtopicIndex}_${contentIndex}_heading`
        ] ||
        errors[`content_${topicIndex}_${subtopicIndex}_${contentIndex}_points`] ||
        errors[
          `content_${topicIndex}_${subtopicIndex}_${contentIndex}_language`
        ] ||
        errors[`content_${topicIndex}_${subtopicIndex}_${contentIndex}_snippets`]
          ? "border-red-500"
          : "border-gray-600"
      } rounded-lg p-3`}
    >
      <input
        type="text"
        placeholder="Section Heading *"
        value={content.heading || ""}
        onChange={(e) => handleContentChange("heading", e.target.value)}
        className={`w-full p-2 rounded-lg bg-gray-700 text-white mb-3 ${
          errors[`content_${topicIndex}_${subtopicIndex}_${contentIndex}_heading`]
            ? "border border-red-500"
            : ""
        }`}
      />
      {errors[`content_${topicIndex}_${subtopicIndex}_${contentIndex}_heading`] && (
        <p className="text-red-500 text-sm mt-1 mb-2">
          {errors[`content_${topicIndex}_${subtopicIndex}_${contentIndex}_heading`]}
        </p>
      )}
      <h5 className="text-gray-400 mt-2">Content Points *:</h5>
      {errors[`content_${topicIndex}_${subtopicIndex}_${contentIndex}_points`] && (
        <p className="text-red-500 text-sm mb-2">
          {errors[`content_${topicIndex}_${subtopicIndex}_${contentIndex}_points`]}
        </p>
      )}
      {content.contentPoints?.map((point, pointIndex) => (
          <div key={pointIndex} className="flex items-center space-x-2 mt-2">
            <textarea
              placeholder="Content point *"
              value={point || ""}
              onChange={(e) =>
                handleContentPointsChange(pointIndex, e.target.value)
              }
              className={`w-full p-2 rounded-lg bg-gray-700 text-white ${
                errors[
                  `content_${topicIndex}_${subtopicIndex}_${contentIndex}_point_${pointIndex}`
                ]
                  ? "border border-red-500"
                  : ""
              }`}
            />
            {errors[
              `content_${topicIndex}_${subtopicIndex}_${contentIndex}_point_${pointIndex}`
            ] && (
              <p className="text-red-500 text-sm">!</p>
            )}
            {content.contentPoints.length > 1 && (
              <button
                type="button"
                onClick={() => removeContentPoint(pointIndex)}
                className="bg-red-600 p-3 rounded-lg text-white text-sm cursor-pointer"
              >
                X
              </button>
            )}
          </div>
        ))}
      <button
        type="button"
        onClick={addContentPoint}
        className="bg-purple-600 px-3 py-1 rounded-lg text-white mt-2 text-sm cursor-pointer"
      >
        + Add Point
      </button>
      <h5 className="text-gray-400 mt-4">Code Snippets *:</h5>
      <div className="mb-3">
        <CustomDropdown
          options={programmingLanguages}
          value={content.language}
          onChange={(e) => handleContentChange("language", e.target.value)}
          placeholder="Select Programming Language *"
          error={
            errors[
              `content_${topicIndex}_${subtopicIndex}_${contentIndex}_language`
            ]
          }
        />
      </div>
      {errors[
        `content_${topicIndex}_${subtopicIndex}_${contentIndex}_snippets`
      ] && (
        <p className="text-red-500 text-sm mb-2">
          {
            errors[
              `content_${topicIndex}_${subtopicIndex}_${contentIndex}_snippets`
            ]
          }
        </p>
      )}
      {content.codeSnippets?.map((snippet, snippetIndex) => (
          <div key={snippetIndex} className="flex items-center space-x-2 mt-2">
            <textarea
              placeholder="Code snippet *"
              value={snippet || ""}
              onChange={(e) =>
                handleCodeSnippetChange(snippetIndex, e.target.value)
              }
              className={`w-full p-2 rounded-lg bg-gray-700 text-white font-mono ${
                errors[
                  `content_${topicIndex}_${subtopicIndex}_${contentIndex}_snippet_${snippetIndex}`
                ]
                  ? "border border-red-500"
                  : ""
              }`}
              rows={3}
            />
            {errors[
              `content_${topicIndex}_${subtopicIndex}_${contentIndex}_snippet_${snippetIndex}`
            ] && (
              <p className="text-red-500 text-sm">!</p>
            )}
            {content.codeSnippets.length > 1 && (
              <button
                type="button"
                onClick={() => removeCodeSnippet(snippetIndex)}
                className="bg-red-600 p-3 rounded-lg text-white text-sm cursor-pointer"
              >
                X
              </button>
            )}
          </div>
        ))}
      <button
        type="button"
        onClick={addCodeSnippet}
        className="bg-purple-600 px-3 py-1 rounded-lg text-white mt-2 text-sm cursor-pointer"
      >
        + Add Code Snippet
      </button>
    </div>
  );
};

ContentSection.propTypes = {
  content: PropTypes.object.isRequired,
  topicIndex: PropTypes.number.isRequired,
  subtopicIndex: PropTypes.number.isRequired,
  contentIndex: PropTypes.number.isRequired,
  topics: PropTypes.array.isRequired,
  setTopics: PropTypes.func.isRequired,
  errors: PropTypes.object.isRequired,
  setErrors: PropTypes.func.isRequired,
};

export default ContentSection;