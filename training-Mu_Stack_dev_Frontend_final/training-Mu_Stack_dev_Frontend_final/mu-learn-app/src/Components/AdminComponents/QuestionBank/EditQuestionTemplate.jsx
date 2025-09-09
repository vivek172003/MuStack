import React, { useEffect, useState, useCallback } from "react";
import { PiToggleRightFill, PiToggleLeftFill } from "react-icons/pi";
import { MdCancel, MdAdd } from "react-icons/md";
import { CiEdit } from "react-icons/ci";
import Loader from "../../../Components/Loader/Loader";
import PropTypes from "prop-types";
import CustomDropdown from "./CustomDropdown";
import { validateForumText } from "../../../inputvalidation";
import { toast } from "react-toastify";

// Custom hook for form state management
const useFormState = (questionToEdit, flashcardTypeId) => {
  const [formData, setFormData] = useState({
    selectedCourseId: "",
    selectedTopicId: "",
    selectedQuestionTypeId: "",
    questionText: "",
    answer: "",
    comments: "",
    questionOptions: [],
    newOption: "",
    newOptionDesc: "",
    isNewOptionCorrect: false,
    isAddingOption: false,
    editingOptionIndex: null,
    isEditingOption: false,
  });
  const [errors, setErrors] = useState({
    questionText: "",
    answer: "",
    optionText: "",
    optionDesc: "",
    comments: "",
    options: "",
  });
  const [loading, setLoading] = useState(true);
  const [originalData, setOriginalData] = useState(null);
  const [hasChanges, setHasChanges] = useState(false);
  const resetForm = useCallback(() => {
    setFormData({
      selectedCourseId: "",
      selectedTopicId: "",
      selectedQuestionTypeId: "",
      questionText: "",
      answer: "",
      comments: "",
      questionOptions: [],
      newOption: "",
      newOptionDesc: "",
      isNewOptionCorrect: false,
      isAddingOption: false,
      editingOptionIndex: null,
      isEditingOption: false,
    });
    setErrors({
      questionText: "",
      answer: "",
      optionText: "",
      optionDesc: "",
      comments: "",
      options: "",
    });
    setLoading(true);
  }, []);
  const populateFormData = useCallback(() => {
    try {
      setErrors({ questionText: "", answer: "", optionText: "", optionDesc: "", comments: "", options: "" });
      const questionTextValue = questionToEdit.questionText || "";
      const commentsValue = questionToEdit.comments || "";
      const courseIdValue = questionToEdit.courseID ? String(questionToEdit.courseID) : "";
      const topicIdValue = questionToEdit.topicID ? String(questionToEdit.topicID) : "";
      const questionTypeIdValue = questionToEdit.questionTypeID ? String(questionToEdit.questionTypeID) : "";
      let formattedOptions = [];
      let answerValue = "";
      if (questionToEdit.options?.length > 0) {
        formattedOptions = questionToEdit.options.map(opt => ({
          id: opt.optionID,
          text: opt.optionContent || "",
          description: opt.optionExplanation || "",
          isCorrect: Boolean(opt.isCorrect),
        }));
        const isFlashcard = flashcardTypeId && String(questionToEdit.questionTypeID) === String(flashcardTypeId);
        if (isFlashcard) {
          const correctOption = formattedOptions.find(opt => opt.isCorrect);
          if (correctOption) answerValue = correctOption.text;
        }
      }
      setFormData(prev => ({
        ...prev,
        questionText: questionTextValue,
        comments: commentsValue,
        selectedCourseId: courseIdValue,
        selectedTopicId: topicIdValue,
        selectedQuestionTypeId: questionTypeIdValue,
        questionOptions: formattedOptions,
        answer: answerValue,
      }));
      setOriginalData({
        questionText: questionTextValue,
        comments: commentsValue,
        courseId: courseIdValue,
        topicId: topicIdValue,
        questionTypeId: questionTypeIdValue,
        options: JSON.parse(JSON.stringify(formattedOptions)),
        answer: answerValue,
      });
      setHasChanges(false);
      setLoading(false);
    } catch (error) {
      console.error("Error populating form data:", error);
      setErrors(prev => ({ ...prev, questionText: "Failed to initialize form" }));
    }
  }, [questionToEdit, flashcardTypeId]);
  return {
    formData,
    setFormData,
    errors,
    setErrors,
    loading,
    originalData,
    hasChanges,
    setHasChanges,
    resetForm,
    populateFormData,
  };
};

// Custom hook for options and dropdowns
const useOptions = (courses, topics, questionTypes, selectedCourseId) => {
  const formatOptions = useCallback((items, valueKey, labelKey) => {
    if (!items || items.length === 0) return [];
    return items.map(item => ({
      value: String(item[valueKey]),
      label: item[labelKey] || `Type ${item[valueKey]}`,
    }));
  }, []);
  const [courseOptions, setCourseOptions] = useState([]);
  const [topicOptions, setTopicOptions] = useState([]);
  const [questionTypeOptions, setQuestionTypeOptions] = useState([]);
  useEffect(() => {
    setCourseOptions(formatOptions(courses, 'courseID', 'courseName'));
  }, [courses, formatOptions]);
  useEffect(() => {
    if (!selectedCourseId) {
      setTopicOptions([]);
      return;
    }
    const topicsForCourse = topics.filter(topic => String(topic.courseID) === String(selectedCourseId));
    setTopicOptions(formatOptions(topicsForCourse, 'topicID', 'topicName'));
  }, [selectedCourseId, topics, formatOptions]);
  useEffect(() => {
    setQuestionTypeOptions(formatOptions(questionTypes, 'questionTypeID', 'questionTypeDescription'));
  }, [questionTypes, formatOptions]);
  return { courseOptions, topicOptions, questionTypeOptions };
};

// Component for rendering question options
const QuestionOptions = ({
  questionOptions,
  flashcardTypeId,
  selectedQuestionTypeId,
  errors,
  handleToggleCorrect,
  handleEditOption,
  handleRemoveOption,
  isAddingOption,
  newOption,
  newOptionDesc,
  isNewOptionCorrect,
  isEditingOption,
  handleOptionTextChange,
  handleOptionDescChange,
  handleToggleOptionCorrect,
  handleAddOption,
  cancelOptionEdit,
  setFormData, // Add this prop to access setFormData
}) => {
  if (flashcardTypeId && String(selectedQuestionTypeId) === String(flashcardTypeId)) return null;
  return (
    <>
      <label htmlFor="question-options" className="text-white mb-1">Options:</label>
      {questionOptions.length > 0 ? (
        questionOptions.map((option, index) => (
          <div key={option.id} className="flex items-center mb-2 space-x-2 cursor-pointer">
            <button
              type="button"
              role="switch"
              aria-checked={option.isCorrect}
              onClick={() => handleToggleCorrect(index)}
              className={`px-2 py-1 rounded ${option.isCorrect ? 'bg-green-900' : 'bg-red-900'}`}
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && handleToggleCorrect(index)}
            >
              {option.isCorrect ? 'Correct' : 'Incorrect'}
            </button>
            <input
              type="text"
              value={option.text}
              className="w-full bg-gray-700 border border-gray-600 p-2 text-white rounded-md cursor-pointer"
              readOnly
            />
            <button type="button" onClick={() => handleEditOption(index)}>
              <CiEdit className="text-yellow-500 cursor-pointer" size={24} />
            </button>
            <button type="button" onClick={() => handleRemoveOption(index)}>
              <MdCancel className="text-red-500 cursor-pointer" size={24} />
            </button>
          </div>
        ))
      ) : (
        <div className="text-yellow-500 mb-2">No options available. Please add options below.</div>
      )}
      {errors.options && <p className="text-red-500 text-xs mb-2">{errors.options}</p>}
      {isAddingOption ? (
        <div className="flex flex-col mb-2">
          <h4 className="text-sm font-semibold mb-1 text-white">
            {isEditingOption ? 'Edit Option' : 'Add New Option'}
          </h4>
          <div className="flex items-center mb-1">
            <input
              type="text"
              value={newOption}
              onChange={handleOptionTextChange}
              className={`flex-1 bg-gray-700 border p-2 text-white rounded-md ${
                errors.optionText ? 'border-red-500' : 'border-gray-600'
              }`}
              placeholder="Option Text"
            />
            <span className="mx-2 text-sm whitespace-nowrap text-white">
              {isNewOptionCorrect ? 'Correct' : 'Incorrect'}
            </span>
            <button
              type="button"
              onClick={() => handleToggleOptionCorrect(!isNewOptionCorrect)}
              className="ml-1 cursor-pointer"
            >
              {isNewOptionCorrect ? (
                <PiToggleRightFill className="text-green-500" size={24} />
              ) : (
                <PiToggleLeftFill className="text-red-500" size={24} />
              )}
            </button>
          </div>
          {errors.optionText && <p className="text-red-500 text-xs mb-1">{errors.optionText}</p>}
          <input
            type="text"
            value={newOptionDesc}
            onChange={handleOptionDescChange}
            className={`w-full bg-gray-700 border p-2 mb-1 text-white rounded-md ${
              errors.optionDesc ? 'border-red-500' : 'border-gray-600'
            }`}
            placeholder="Option Description"
          />
          {errors.optionDesc && <p className="text-red-500 text-xs mb-1">{errors.optionDesc}</p>}
          <div className="flex items-center space-x-2 mt-1">
            <button type="button" onClick={handleAddOption}>
              <MdAdd className="text-green-500 cursor-pointer" size={24} />
            </button>
            <button type="button" onClick={cancelOptionEdit}>
              <MdCancel className="text-red-500 cursor-pointer" size={24} />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setFormData(prev => ({ ...prev, isAddingOption: true }))}
          className="bg-purple-500 text-white p-2 rounded w-full mb-2 cursor-pointer"
        >
          + Add Option
        </button>
      )}
    </>
  );
};

QuestionOptions.propTypes = {
  questionOptions: PropTypes.array.isRequired,
  flashcardTypeId: PropTypes.string,
  selectedQuestionTypeId: PropTypes.string,
  errors: PropTypes.object.isRequired,
  handleToggleCorrect: PropTypes.func.isRequired,
  handleEditOption: PropTypes.func.isRequired,
  handleRemoveOption: PropTypes.func.isRequired,
  isAddingOption: PropTypes.bool.isRequired,
  newOption: PropTypes.string.isRequired,
  newOptionDesc: PropTypes.string.isRequired,
  isNewOptionCorrect: PropTypes.bool.isRequired,
  isEditingOption: PropTypes.bool.isRequired,
  handleOptionTextChange: PropTypes.func.isRequired,
  handleOptionDescChange: PropTypes.func.isRequired,
  handleToggleOptionCorrect: PropTypes.func.isRequired,
  handleAddOption: PropTypes.func.isRequired,
  cancelOptionEdit: PropTypes.func.isRequired,
  setFormData: PropTypes.func.isRequired, // Add setFormData to PropTypes
};

const EditQuestionTemplate = ({
  isOpen,
  onClose,
  questionToEdit,
  courses,
  topics,
  questionTypes,
  onSubmitEdit,
}) => {
  const flashcardTypeId = React.useMemo(() => {
    const flashcardType = questionTypes.find(
      (type) => type.questionTypeDescription?.toLowerCase() === "flashcard question"
    );
    return flashcardType ? flashcardType.questionTypeID : null;
  }, [questionTypes]);

  const {
    formData,
    setFormData,
    errors,
    setErrors,
    loading,
    originalData,
    hasChanges,
    setHasChanges,
    resetForm,
    populateFormData,
  } = useFormState(questionToEdit, flashcardTypeId);

  const { courseOptions, topicOptions, questionTypeOptions } = useOptions(
    courses,
    topics,
    questionTypes,
    formData.selectedCourseId
  );

  const normalizeString = useCallback((str) => (str || '').trim().replace(/\s+/g, ' '), []);

  const validateText = useCallback((text, errorKey, setError = true) => {
    const validation = validateForumText(text);
    if (!validation.valid && setError) {
      setErrors(prev => ({ ...prev, [errorKey]: validation.message }));
    }
    return validation;
  }, [setErrors]);

  const validateBasicFields = useCallback(() => {
    const errors = [];
    const validationResults = {
      questionValidation: null,
      commentsValidation: null,
    };

    if (!formData.selectedCourseId) {
      errors.push({ key: "questionText", message: "Please select a course" });
      toast.error("Please select a course");
    }

    if (!formData.selectedTopicId) {
      errors.push({ key: "questionText", message: "Please select a topic" });
      toast.error("Please select a topic");
    }

    if (!formData.selectedQuestionTypeId) {
      errors.push({ key: "questionText", message: "Please select a question type" });
      toast.error("Please select a question type");
    }

    if (!topicOptions.some(t => String(t.value) === String(formData.selectedTopicId))) {
      errors.push({ key: "questionText", message: "Invalid topic selected" });
      toast.error("Invalid topic selected");
    }

    const questionValidation = validateText(formData.questionText, 'questionText');
    if (!questionValidation.valid) {
      errors.push({ key: "questionText", message: questionValidation.message });
    }

    const commentsValidation = formData.comments 
      ? validateText(formData.comments, 'comments') 
      : { valid: true, normalizedText: "" };
    if (!commentsValidation.valid) {
      errors.push({ key: "comments", message: commentsValidation.message });
    }

    if (errors.length > 0) {
      setErrors(prev => ({
        ...prev,
        ...errors.reduce((acc, err) => ({ ...acc, [err.key]: err.message }), {}),
      }));
      return { isValid: false, ...validationResults };
    }

    return { 
      isValid: true, 
      questionValidation, 
      commentsValidation 
    };
  }, [formData, topicOptions, validateText, setErrors]);

  const validateFlashcard = useCallback(() => {
    if (!formData.answer.trim()) {
      setErrors(prev => ({ ...prev, answer: "Answer is required for flashcard questions" }));
      toast.error("Answer is required for flashcard questions");
      return false;
    }
    const answerValidation = validateText(formData.answer, 'answer');
    return answerValidation.valid;
  }, [formData.answer, validateText, setErrors]);

  const validateNonFlashcard = useCallback(() => {
    if (formData.questionOptions.length === 0) {
      setErrors(prev => ({ ...prev, questionText: "At least one option is required for non-flashcard questions" }));
      toast.error("At least one option is required for non-flashcard questions");
      return false;
    }
    if (!formData.questionOptions.some(opt => opt.isCorrect)) {
      setErrors(prev => ({ ...prev, options: "There should be at least one correct option" }));
      toast.error("There should be at least one correct option");
      return false;
    }
    return true;
  }, [formData.questionOptions, setErrors]);

  const validateForm = useCallback(() => {
    setErrors(prev => ({ ...prev, questionText: "", options: "", answer: "" }));
    const basicValidation = validateBasicFields();
    if (!basicValidation.isValid) {
      return { isValid: false, questionValidation: null, commentsValidation: null };
    }
    const { questionValidation, commentsValidation } = basicValidation;
    const isFlashcard = flashcardTypeId && String(formData.selectedQuestionTypeId) === String(flashcardTypeId);
    const isTypeValid = isFlashcard ? validateFlashcard() : validateNonFlashcard();
    if (!isTypeValid) {
      return { isValid: false, questionValidation, commentsValidation };
    }
    return { isValid: true, questionValidation, commentsValidation };
  }, [validateBasicFields, validateFlashcard, validateNonFlashcard, flashcardTypeId, formData.selectedQuestionTypeId, setErrors]);

  const checkForChanges = useCallback(() => {
    if (!originalData) return false;
    const compareStrings = (current, original) => normalizeString(current) !== normalizeString(original);
    if (compareStrings(formData.questionText, originalData.questionText)) return true;
    if (compareStrings(formData.comments, originalData.comments)) return true;
    if (formData.selectedCourseId !== originalData.courseId) return true;
    if (formData.selectedTopicId !== originalData.topicId) return true;
    if (formData.selectedQuestionTypeId !== originalData.questionTypeId) return true;
    if (compareStrings(formData.answer, originalData.answer)) return true;
    if (formData.questionOptions.length !== originalData.options.length) return true;
    const normalizeOption = opt => ({
      id: opt.id,
      text: normalizeString(opt.text),
      description: normalizeString(opt.description),
      isCorrect: Boolean(opt.isCorrect),
    });
    const currentOptions = formData.questionOptions.map(normalizeOption);
    const originalOptions = originalData.options.map(normalizeOption);
    return currentOptions.some((currentOpt, i) => {
      const originalOpt = originalOptions[i];
      return !originalOpt ||
        currentOpt.id !== originalOpt.id ||
        currentOpt.text !== originalOpt.text ||
        currentOpt.description !== originalOpt.description ||
        currentOpt.isCorrect !== originalOpt.isCorrect;
    });
  }, [formData, originalData, normalizeString]);

  const handleInputChange = useCallback((field, errorKey) => (e) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
    if (errors[errorKey]) setErrors(prev => ({ ...prev, [errorKey]: "" }));
  }, [errors, setFormData, setErrors]);

  const handleAnswerChange = useCallback((e) => {
    const value = e.target.value;
    setFormData(prev => ({ ...prev, answer: value }));
    if (errors.answer) setErrors(prev => ({ ...prev, answer: "" }));
    if (flashcardTypeId && String(formData.selectedQuestionTypeId) === String(flashcardTypeId)) {
      setFormData(prev => {
        const prevOptions = prev.questionOptions;
        const correctOptionIndex = prevOptions.findIndex(opt => opt.isCorrect);
        if (correctOptionIndex >= 0) {
          const updated = [...prevOptions];
          updated[correctOptionIndex] = { ...updated[correctOptionIndex], text: value };
          return { ...prev, questionOptions: updated };
        }
        if (prevOptions.length > 0) {
          const updated = [...prevOptions];
          updated[0] = { ...updated[0], text: value, isCorrect: true };
          return { ...prev, questionOptions: updated };
        }
        return {
          ...prev,
          questionOptions: [{ id: Date.now(), text: value, description: "Flashcard answer", isCorrect: true }],
        };
      });
    }
  }, [errors, flashcardTypeId, formData.selectedQuestionTypeId, setFormData, setErrors]);

  const handleCourseChange = useCallback((value) => {
    setFormData(prev => ({ ...prev, selectedCourseId: value, selectedTopicId: "" }));
  }, [setFormData]);

  const handleQuestionTypeChange = useCallback((value) => {
    setFormData(prev => ({ ...prev, selectedQuestionTypeId: value }));
    if (flashcardTypeId && String(value) === String(flashcardTypeId) && formData.questionOptions.length > 0) {
      const hasCorrect = formData.questionOptions.some(opt => opt.isCorrect);
      if (!hasCorrect) {
        setFormData(prev => {
          const updated = [...prev.questionOptions];
          updated[0] = { ...updated[0], isCorrect: true };
          return { ...prev, questionOptions: updated, answer: updated[0].text };
        });
      } else {
        const correctOption = formData.questionOptions.find(opt => opt.isCorrect);
        setFormData(prev => ({ ...prev, answer: correctOption.text }));
      }
    }
  }, [flashcardTypeId, formData.questionOptions, setFormData]);

  const handleAddOption = useCallback(() => {
    if (!formData.newOption.trim()) {
      setErrors(prev => ({ ...prev, optionText: "Option text is required" }));
      return;
    }
    const optionValidation = validateText(formData.newOption, 'optionText');
    const descValidation = validateText(formData.newOptionDesc, 'optionDesc');
    if (!optionValidation.valid || !descValidation.valid) return;
    setFormData(prev => {
      const updatedOptions = prev.isEditingOption && prev.editingOptionIndex !== null
        ? prev.questionOptions.map((opt, i) => i === prev.editingOptionIndex
            ? { id: opt.id, text: optionValidation.normalizedText, description: descValidation.normalizedText, isCorrect: prev.isNewOptionCorrect }
            : opt)
        : [...prev.questionOptions, { id: Date.now(), text: optionValidation.normalizedText, description: descValidation.normalizedText, isCorrect: prev.isNewOptionCorrect }];
      return {
        ...prev,
        questionOptions: updatedOptions,
        newOption: "",
        newOptionDesc: "",
        isNewOptionCorrect: false,
        isAddingOption: false,
        isEditingOption: false,
        editingOptionIndex: null,
      };
    });
    setErrors(prev => ({ ...prev, optionText: "", optionDesc: "", options: "" }));
    setHasChanges(true);
  }, [formData, validateText, setFormData, setErrors, setHasChanges]);

  const handleRemoveOption = useCallback((index) => {
    setFormData(prev => ({ ...prev, questionOptions: prev.questionOptions.filter((_, i) => i !== index) }));
    setErrors(prev => ({ ...prev, options: "" }));
    setHasChanges(checkForChanges());
  }, [setFormData, setErrors, checkForChanges, setHasChanges]);

  const handleEditOption = useCallback((index) => {
    const option = formData.questionOptions[index];
    setFormData(prev => ({
      ...prev,
      newOption: option.text,
      newOptionDesc: option.description || '',
      isNewOptionCorrect: option.isCorrect,
      editingOptionIndex: index,
      isEditingOption: true,
      isAddingOption: true,
    }));
    setErrors(prev => ({ ...prev, optionText: "", optionDesc: "", options: "" }));
  }, [formData.questionOptions, setFormData, setErrors]);

  const cancelOptionEdit = useCallback(() => {
    setFormData(prev => ({
      ...prev,
      newOption: "",
      newOptionDesc: "",
      isNewOptionCorrect: false,
      isAddingOption: false,
      isEditingOption: false,
      editingOptionIndex: null,
    }));
    setErrors(prev => ({ ...prev, optionText: "", optionDesc: "", options: "" }));
  }, [setFormData, setErrors]);

  const handleToggleCorrect = useCallback((index) => {
    setFormData(prev => {
      const updated = [...prev.questionOptions];
      updated[index] = { ...updated[index], isCorrect: !updated[index].isCorrect };
      return { ...prev, questionOptions: updated };
    });
    setErrors(prev => ({ ...prev, options: "" }));
    setHasChanges(true);
    if (flashcardTypeId && String(formData.selectedQuestionTypeId) === String(flashcardTypeId)) {
      setFormData(prev => ({ ...prev, answer: prev.questionOptions[index].text }));
    }
  }, [flashcardTypeId, formData.selectedQuestionTypeId, setFormData, setErrors, setHasChanges]);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    const validation = validateForm();
    if (!validation.isValid) return;
    const { questionValidation, commentsValidation } = validation;
    const isFlashcard = flashcardTypeId && String(formData.selectedQuestionTypeId) === String(flashcardTypeId);
    try {
      const questionType = questionTypeOptions.find(qt => String(qt.value) === String(formData.selectedQuestionTypeId));
      const topicOption = topicOptions.find(t => String(t.value) === String(formData.selectedTopicId));
      const payload = {
        question: {
          questionID: questionToEdit.questionID,
          questionText: questionValidation.normalizedText,
          isActive: questionToEdit.isActive ?? true,
          courseID: formData.selectedCourseId,
          topicID: formData.selectedTopicId,
          questionTypeID: formData.selectedQuestionTypeId,
          topicName: topicOption.label,
          questionTypeDescription: questionType?.label || `Type (ID: ${formData.selectedQuestionTypeId})`,
          comments: commentsValidation.normalizedText,
        },
        options: isFlashcard
          ? [{ optionContent: validateText(formData.answer, 'answer').normalizedText, optionExplanation: "Flashcard answer", isCorrect: true }]
          : formData.questionOptions.map(opt => ({
              optionID: opt.id,
              optionContent: opt.text,
              optionExplanation: opt.description || '',
              isCorrect: opt.isCorrect,
            })),
      };
      await onSubmitEdit(payload);
      onClose();
      toast.success("Question updated successfully");
    } catch (error) {
      console.error("Error processing question update:", error);
      setErrors(prev => ({ ...prev, questionText: error.message || "Failed to update question" }));
      toast.error("Failed to update question");
    }
  }, [validateForm, flashcardTypeId, formData, questionTypeOptions, topicOptions, questionToEdit, onSubmitEdit, onClose, validateText, setErrors]);

  useEffect(() => {
    if (!isOpen) resetForm();
    else if (questionToEdit) populateFormData();
  }, [isOpen, questionToEdit, resetForm, populateFormData]);

  useEffect(() => {
    if (originalData) setHasChanges(checkForChanges());
  }, [formData, originalData, checkForChanges, setHasChanges]);

  useEffect(() => {
    if (flashcardTypeId && String(formData.selectedQuestionTypeId) === String(flashcardTypeId) && formData.questionOptions.length > 0) {
      const correctOption = formData.questionOptions.find(opt => opt.isCorrect);
      if (correctOption) {
        setFormData(prev => ({ ...prev, answer: correctOption.text }));
        setErrors(prev => ({ ...prev, answer: "" }));
      }
    }
  }, [flashcardTypeId, formData.selectedQuestionTypeId, formData.questionOptions, setFormData, setErrors]);

  if (!isOpen) return null;

  return (
    <div className="z-100 fixed inset-0 backdrop-blur-sm bg-black/30 flex justify-center items-center p-4">
      <div className="bg-gray-800 p-5 rounded w-6/7 max-h-[90vh] overflow-y-auto flex flex-col relative shadow-lg">
        <h2 className="text-lg font-bold mb-3 text-white">Edit Question</h2>
        {loading ? (
          <div className="flex justify-center items-center h-40">
            <Loader />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col flex-1">
            <label htmlFor="course-select" className="text-white mb-1">Course:</label>
            <div className="mb-3">
              <CustomDropdown
                id="course-select"
                options={courseOptions}
                value={formData.selectedCourseId}
                onChange={handleCourseChange}
                placeholder="Select a course"
              />
            </div>
            <label htmlFor="topic-select" className="text-white mb-1">Topic:</label>
            <div className="mb-3">
              <CustomDropdown
                id="topic-select"
                options={topicOptions}
                value={formData.selectedTopicId}
                onChange={(value) => setFormData(prev => ({ ...prev, selectedTopicId: value }))}
                placeholder="Select a topic"
                disabled={!formData.selectedCourseId}
              />
            </div>
            <label htmlFor="question-type-select" className="text-white mb-1">Question Type:</label>
            <div className="mb-3">
              <CustomDropdown
                id="question-type-select"
                options={questionTypeOptions}
                value={formData.selectedQuestionTypeId}
                onChange={handleQuestionTypeChange}
                placeholder={loading ? "Loading question types..." : "Select a question type"}
                disabled={loading || questionTypeOptions.length === 0}
              />
            </div>
            <label htmlFor="question-text" className="text-white mb-1">Question Text:</label>
            <textarea
              id="question-text"
              value={formData.questionText}
              onChange={handleInputChange('questionText', 'questionText')}
              className={`resize-none w-full bg-gray-700 border text-white p-2 mb-1 rounded-md ${
                errors.questionText ? 'border-red-500' : 'border-gray-600'
              }`}
              required
            />
            {errors.questionText && <p className="text-red-500 text-xs mb-2">{errors.questionText}</p>}
            {flashcardTypeId && String(formData.selectedQuestionTypeId) === String(flashcardTypeId) && (
              <>
                <label htmlFor="answer-text" className="text-white mb-1">Answer:</label>
                <textarea
                  id="answer-text"
                  value={formData.answer}
                  onChange={handleAnswerChange}
                  className={`w-full bg-gray-700 border text-white p-2 mb-1 rounded-md ${
                    errors.answer ? 'border-red-500' : 'border-gray-600'
                  }`}
                  required
                />
                {errors.answer && <p className="text-red-500 text-xs mb-2">{errors.answer}</p>}
              </>
            )}
            <QuestionOptions
              questionOptions={formData.questionOptions}
              flashcardTypeId={flashcardTypeId}
              selectedQuestionTypeId={formData.selectedQuestionTypeId}
              errors={errors}
              handleToggleCorrect={handleToggleCorrect}
              handleEditOption={handleEditOption}
              handleRemoveOption={handleRemoveOption}
              isAddingOption={formData.isAddingOption}
              newOption={formData.newOption}
              newOptionDesc={formData.newOptionDesc}
              isNewOptionCorrect={formData.isNewOptionCorrect}
              isEditingOption={formData.isEditingOption}
              handleOptionTextChange={handleInputChange('newOption', 'optionText')}
              handleOptionDescChange={handleInputChange('newOptionDesc', 'optionDesc')}
              handleToggleOptionCorrect={(value) => setFormData(prev => ({ ...prev, isNewOptionCorrect: value }))}
              handleAddOption={handleAddOption}
              cancelOptionEdit={cancelOptionEdit}
              setFormData={setFormData} // Add this
            />
            <label htmlFor="comments-text" className="text-white mb-1">Comments:</label>
            <textarea
              id="comments-text"
              value={formData.comments}
              onChange={handleInputChange('comments', 'comments')}
              className={`resize-none w-full bg-gray-700 border text-white p-2 mb-1 rounded-md ${
                errors.comments ? 'border-red-500' : 'border-gray-600'
              }`}
              placeholder="Add any comments about this question (optional)"
              rows={3}
            />
            {errors.comments && <p className="text-red-500 text-xs mb-2">{errors.comments}</p>}
            <div className="flex space-x-2 mt-2">
              <button
                type="button"
                onClick={onClose}
                className="bg-red-500 text-white p-2 rounded w-full cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`${hasChanges ? 'bg-green-500' : 'bg-gray-500'} text-white p-2 rounded w-full cursor-pointer`}
                disabled={loading || !hasChanges}
              >
                Update
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

EditQuestionTemplate.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  questionToEdit: PropTypes.object,
  courses: PropTypes.array.isRequired,
  topics: PropTypes.array.isRequired,
  questionTypes: PropTypes.array.isRequired,
  onSubmitEdit: PropTypes.func.isRequired,
};

export default EditQuestionTemplate;