/* eslint-disable no-unused-vars */
import { validateForumText } from "../../../inputvalidation";
export const validateInput = (value, fieldName) => {
  const result = validateForumText(value);
  if (!result.valid) {
    return {
      isValid: false,
      errorMessage: `${result.message}`,
    };
  }
  return {
    isValid: true,
    errorMessage: "",
  };
};

export const validateField = (name, value) => {
  // Helper to check if a string is empty or undefined
  const isEmpty = (val) => !val?.trim();

  // Common validation for text fields
  const validateTextField = (val, fieldLabel) => {
    if (isEmpty(val)) return `${fieldLabel} is required`;
    const validation = validateInput(val, fieldLabel);
    return validation.isValid ? "" : validation.errorMessage;
  };

  // Validation rules for each field
  const validators = {
    courseTitle: () => validateTextField(value, "Course Title"),
    courseDescription: () => validateTextField(value, "Course Description"),
    duration: () => {
      if (!value) return "Course duration is required";
      if (isNaN(value)) return "Please enter a valid number";
      const numValue = Number(value);
      if (numValue < 1) return "Course duration must be at least 1 day";
      if (numValue > 365) return "Course duration cannot exceed 365 days";
      if (!Number.isInteger(numValue)) return "Course duration must be an Integer";
      return "";
    },
  };

  // Execute the validator for the given field name or return empty string for unknown fields
  return validators[name]?.() || "";
};

export const validateListItem = (value, index, listName) => {
  if (!value?.trim()) {
    return `${listName} point is required`;
  }

  if (value?.trim()) {
    const validation = validateInput(value, `${listName} point ${index + 1}`);
    if (!validation.isValid) {
      return validation.errorMessage;
    }
  }
  return "";
};

export const validateForm = (
    formData,
    overview,
    benefits,
    learningPoints,
    topics,
    setErrors
  ) => {
    let formErrors = {};
    let hasSubtopicErrors = false;
  
    const validateFieldWrapper = (fieldName, value) =>
      validateField(fieldName, value || "");
  
    const validateList = (list, key, label) => {
      if (list.every((item) => !item?.trim())) {
        formErrors[key] = `At least one ${label.toLowerCase()} is required`;
      } else {
        list.forEach((item, index) => {
          const error = validateListItem(item, index, label);
          if (error) {
            formErrors[`${key}_${index}`] = error;
          }
        });
      }
    };
  
    const validateContent = (content, topicIndex, subtopicIndex, contentIndex) => {
      if (!content.heading?.trim()) {
        formErrors[
          `content_${topicIndex}_${subtopicIndex}_${contentIndex}_heading`
        ] = "Content section heading is required";
        hasSubtopicErrors = true;
      }
  
      if (
        !content.contentPoints?.length ||
        content.contentPoints.every((point) => !point?.trim())
      ) {
        formErrors[
          `content_${topicIndex}_${subtopicIndex}_${contentIndex}_points`
        ] = "At least one content point is required";
        hasSubtopicErrors = true;
      } else {
        content.contentPoints.forEach((point, pointIndex) => {
          if (!point?.trim()) {
            formErrors[
              `content_${topicIndex}_${subtopicIndex}_${contentIndex}_point_${pointIndex}`
            ] = "Content point cannot be empty";
            hasSubtopicErrors = true;
          }
        });
      }
  
      if (!content.language?.trim()) {
        formErrors[
          `content_${topicIndex}_${subtopicIndex}_${contentIndex}_language`
        ] = "Programming language is required";
        hasSubtopicErrors = true;
      }
  
      if (
        !content.codeSnippets?.length ||
        content.codeSnippets.every((snippet) => !snippet?.trim())
      ) {
        formErrors[
          `content_${topicIndex}_${subtopicIndex}_${contentIndex}_snippets`
        ] = "At least one code snippet is required";
        hasSubtopicErrors = true;
      } else {
        content.codeSnippets.forEach((snippet, snippetIndex) => {
          if (!snippet?.trim()) {
            formErrors[
              `content_${topicIndex}_${subtopicIndex}_${contentIndex}_snippet_${snippetIndex}`
            ] = "Code snippet cannot be empty";
            hasSubtopicErrors = true;
          }
        });
      }
    };
  
    const validateSubtopics = (subtopics, topicIndex) => {
      subtopics?.forEach((subtopic, subtopicIndex) => {
        if (!subtopic.subtopicName?.trim()) {
          formErrors[`subtopic_${topicIndex}_${subtopicIndex}_name`] =
            "Subtopic name is required";
          hasSubtopicErrors = true;
        }
  
        subtopic.subtopicContent?.forEach((content, contentIndex) => {
          validateContent(content, topicIndex, subtopicIndex, contentIndex);
        });
      });
    };
  
    const validateTopics = () => {
      if (!topics.length) {
        formErrors.topics = "At least one topic is required";
      } else {
        topics.forEach((topic, topicIndex) => {
          if (!topic.topicName?.trim()) {
            formErrors[`topic_${topicIndex}_name`] = "Topic name is required";
          }
  
          if (topic.subtopics?.length) {
            validateSubtopics(topic.subtopics, topicIndex);
          }
        });
      }
    };
  
    // --- Main validations ---
    formErrors.courseTitle = validateFieldWrapper("courseTitle", formData.courseTitle);
    formErrors.courseDescription = validateFieldWrapper("courseDescription", formData.courseDescription);
    formErrors.duration = validateFieldWrapper("duration", formData.duration);
  
    validateList(overview, "overview", "Overview");
    validateList(benefits, "benefits", "Benefit");
    validateList(learningPoints, "learningPoints", "Learning Point");
    validateTopics();
  
    if (hasSubtopicErrors) {
      formErrors.subtopics = "Please check your subtopics, content sections, content points, and code snippets for errors";
    }
  
    const filteredErrors = Object.fromEntries(
      Object.entries(formErrors).filter(([_, value]) => value !== "")
    );
  
    setErrors(filteredErrors);
    return Object.keys(filteredErrors).length === 0;
  };
  