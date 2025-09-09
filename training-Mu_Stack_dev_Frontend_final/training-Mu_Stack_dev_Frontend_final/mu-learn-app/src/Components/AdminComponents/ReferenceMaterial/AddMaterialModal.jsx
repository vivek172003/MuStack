import { React, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { validateForumText } from "../../../inputvalidation";
import { useSelector, useDispatch } from "react-redux";
import { fetchCourses } from "../../../redux/courseSlice"; // Adjust the import path as needed
import { toast } from "react-toastify";

// Custom Dropdown Component
const CustomDropdown = ({
  options,
  value,
  onChange,
  placeholder,
  disabled,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState("");
  const dropdownRef = useRef(null);

  // Find the label for the current value
  useEffect(() => {
    const selected = options.find((opt) => opt.value === value);
    setSelectedLabel(selected ? selected.label : placeholder);
  }, [value, options, placeholder]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownRef]);

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full bg-gray-700 text-white rounded-md px-3 py-2 border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 flex justify-between items-center cursor-pointer ${
          disabled ? "opacity-50 cursor-not-allowed" : ""
        }`}
      >
        <span className="truncate">{selectedLabel}</span>
        <svg
          className={`w-5 h-5 transition-transform ${
            isOpen ? "transform rotate-180" : ""
          }`}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      </button>
      {isOpen && !disabled && (
        <div className="absolute z-10 w-full mt-1 bg-gray-700 border border-gray-600 rounded-md shadow-lg " role="listbox">
          <div className="max-h-60 overflow-y-auto py-1">
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                 role="option"
                tabIndex={0}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    onChange(option.value);
                    setIsOpen(false);
                  }
                }}
                className={`w-full text-left px-3 py-2 cursor-pointer hover:bg-gray-600 ${
                  value === option.value ? "bg-purple-600" : ""
                }`}
                aria-selected={value === option.value}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

CustomDropdown.propTypes = {
  options: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
        .isRequired,
      label: PropTypes.string.isRequired,
    })
  ).isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string.isRequired,
  disabled: PropTypes.bool,
};

const Modal = ({
  newMaterial,
  setNewMaterial,
  handleAddMaterial,
  setShowModal,
  courses = [],
}) => {
  const descriptionRef = useRef(null);
  const commentsRef = useRef(null);
  const dispatch = useDispatch();
  const auth = useSelector((state) => state.auth);
  const courseState = useSelector((state) => state.courses);
  const [loadingCourses, setLoadingCourses] = useState(false);

  // Error state for validation
  const [errors, setErrors] = useState({
    materialTitle: "",
    materialDescription: "",
    referenceMaterialPath: "",
    comments: "",
  });

  // Check if we need to fetch courses from API
  useEffect(() => {
    if (
      courses.length === 0 &&
      courseState.courses.length === 0 &&
      !loadingCourses
    ) {
      const sessionID = auth.user?.sessionID;
      if (sessionID) {
        setLoadingCourses(true);
        dispatch(fetchCourses(sessionID)).finally(() =>
          setLoadingCourses(false)
        );
      }
    }
  }, [dispatch, courses, courseState.courses, auth.user, loadingCourses]);

  // Use either the passed courses prop or courses from the Redux store
  const availableCourses =
    courses.length > 0 ? courses : courseState.courses || [];

  // Format course options for custom dropdown
  const courseOptions = availableCourses.map((course) => ({
    value: course.courseID,
    label: course.courseName,
  }));

  const handleAutoResize = (el) => {
    if (el) {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    }
  };

  useEffect(() => {
    handleAutoResize(descriptionRef.current);
    handleAutoResize(commentsRef.current);
  }, [newMaterial.materialDescription, newMaterial.comments]);

  // Validation handler for text inputs
  const validateField = (name, value, isRequired = true, useForumValidation = true) => {
    if (isRequired && (!value || value.trim() === "")) {
      return "This field is required";
    }
    if (useForumValidation && value && value.trim() !== "") {
      const validation = validateForumText(value);
      if (!validation.valid) {
        return validation.message;
      }
    }
    // Note: If 'validateMaterial' is intended for referenceMaterialPath, define it here or import it from inputvalidation.js
    // Example: const validation = validateMaterial(value); // Currently undefined
    return "";
  };

  // Handle text input changes with validation
  const handleInputChange = (name, value, isRequired = true) => {
    const updatedMaterial = { ...newMaterial };
    let newText = value;
    // Remove leading whitespace
    newText = newText.replace(/^\s+/, "");
    // Replace multiple consecutive spaces with a single space
    newText = newText.replace(/\s{2,}/g, " ");
    updatedMaterial[name] = newText;
    setNewMaterial(updatedMaterial);
    const useForumValidation = name !== "referenceMaterialPath";
    const errorMessage = validateField(name, value, isRequired, useForumValidation);
    setErrors((prev) => ({ ...prev, [name]: errorMessage }));
  };

  // Handle course selection
  const handleCourseChange = (courseId) => {
    setNewMaterial({ ...newMaterial, courseID: courseId });
  };

  // Validate all fields before submission
  const handleSubmit = () => {
    // Validate all required fields
    const titleError = validateField(
      "materialTitle",
      newMaterial.materialTitle,
      true,
      true
    );
    const descError = validateField(
      "materialDescription",
      newMaterial.materialDescription,
      true,
      true
    );
    const linkError = validateField(
      "referenceMaterialPath",
      newMaterial.referenceMaterialPath,
      true,
      false
    );
    const commentError = validateField(
      "comments",
      newMaterial.comments,
      true,
      true
    );

    // Update all errors
    setErrors({
      materialTitle: titleError,
      materialDescription: descError,
      referenceMaterialPath: linkError,
      comments: commentError,
    });

    // Check if courseID is selected
    if (!newMaterial.courseID) {
      toast.warning("Please select a course", {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }

    // If no errors, proceed with adding material
    if (!titleError && !descError && !linkError && !commentError) {
      handleAddMaterial();
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-opacity-50 backdrop-blur-md z-50">
      <div className="bg-gray-800 p-6 rounded-lg shadow-lg w-96">
        <h2 className="text-xl font-semibold mb-4 text-white">
          Add Reference Material
        </h2>
        <div className="mb-3">
          <input
            type="text"
            placeholder="Title"
            className={`border p-2 w-full text-white ${
              errors.materialTitle
                ? "border-red-500 bg-red-900/20"
                : "border-gray-600 bg-gray-700"
            }`}
            value={newMaterial.materialTitle}
            onChange={(e) => handleInputChange("materialTitle", e.target.value)}
            required
          />
          {errors.materialTitle && (
            <p className="text-red-500 text-xs mt-1">{errors.materialTitle}</p>
          )}
        </div>
        <div className="mb-3">
          <textarea
            ref={descriptionRef}
            placeholder="Description"
            className={`border p-2 w-full text-white resize-none overflow-hidden ${
              errors.materialDescription
                ? "border-red-500 bg-red-900/20"
                : "border-gray-600 bg-gray-700"
            }`}
            value={newMaterial.materialDescription}
            onChange={(e) => {
              handleInputChange("materialDescription", e.target.value);
              handleAutoResize(e.target);
            }}
            required
          ></textarea>
          {errors.materialDescription && (
            <p className="text-red-500 text-xs mt-1">
              {errors.materialDescription}
            </p>
          )}
        </div>
        <div className="mb-3">
          <CustomDropdown
            options={courseOptions}
            value={newMaterial.courseID}
            onChange={handleCourseChange}
            placeholder={
              loadingCourses ? "Loading courses..." : "Select Course"
            }
            disabled={loadingCourses}
          />
        </div>
        <div className="mb-3">
          <input
            type="text"
            placeholder="Material Link"
            className={`border p-2 w-full text-white ${
              errors.referenceMaterialPath
                ? "border-red-500 bg-red-900/20"
                : "border-gray-600 bg-gray-700"
            }`}
            value={newMaterial.referenceMaterialPath}
            onChange={(e) =>
              handleInputChange("referenceMaterialPath", e.target.value)
            }
            required
          />
          {errors.referenceMaterialPath && (
            <p className="text-red-500 text-xs mt-1">
              {errors.referenceMaterialPath}
            </p>
          )}
        </div>
        <div className="mb-4">
          <textarea
            ref={commentsRef}
            placeholder="Comments"
            className={`border p-2 w-full text-white resize-none overflow-hidden ${
              errors.comments
                ? "border-red-500 bg-red-900/20"
                : "border-gray-600 bg-gray-700"
            }`}
            value={newMaterial.comments}
            onChange={(e) => {
              handleInputChange("comments", e.target.value, false); // Not required
              handleAutoResize(e.target);
            }}
          ></textarea>
          {errors.comments && (
            <p className="text-red-500 text-xs mt-1">{errors.comments}</p>
          )}
        </div>
        <div className="flex justify-end gap-4">
          <button
            onClick={() => setShowModal(false)}
            className="px-4 py-2 bg-red-600 rounded text-white hover:bg-red-700 cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 cursor-pointer"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
};

Modal.propTypes = {
  newMaterial: PropTypes.shape({
    materialTitle: PropTypes.string.isRequired,
    materialDescription: PropTypes.string.isRequired,
    courseID: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    referenceMaterialPath: PropTypes.string.isRequired,
    comments: PropTypes.string,
  }).isRequired,
  setNewMaterial: PropTypes.func.isRequired,
  handleAddMaterial: PropTypes.func.isRequired,
  setShowModal: PropTypes.func.isRequired,
  courses: PropTypes.arrayOf(
    PropTypes.shape({
      courseID: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
        .isRequired,
      courseName: PropTypes.string.isRequired,
    })
  ),
};

export default Modal;