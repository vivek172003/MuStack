import React, { useState, useEffect, useRef } from "react";
import PropTypes from "prop-types";
import { useSelector, useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { FaPaperPlane, FaChevronDown } from "../../assets/AssetsImport";
// Import the validation utility
import {
  validateForumText1,
  validateForumTextDescription,
} from "../../inputvalidation";
import { fetchCourses } from "../../redux/courseSlice";

// Extracted helper functions to reduce cognitive complexity
const extractUserId = (currentUser) => {
  if (!currentUser) {
    console.error("Current user not found in Redux state");
    return null;
  }

  console.log(
    "Current user in LeftColumn:",
    JSON.stringify(currentUser, null, 2)
  );

  // Direct property checks
  const userId =
    currentUser.id ||
    currentUser.userID ||
    currentUser.userId ||
    currentUser.employeeId ||
    currentUser.employee?.id ||
    currentUser.employee?.userID ||
    currentUser.employee?.userId ||
    currentUser.employee?.employeeId;

  if (userId) return userId;

  // Attempt to find ID properties if direct checks failed
  const possibleIdProps = Object.keys(currentUser).filter(
    (key) =>
      (key.toLowerCase().includes("id") ||
        key.toLowerCase().includes("userid")) &&
      (typeof currentUser[key] === "number" ||
        typeof currentUser[key] === "string")
  );

  if (possibleIdProps.length > 0) {
    console.log("Found possible ID properties:", possibleIdProps);
    return currentUser[possibleIdProps[0]];
  }

  console.error("Could not find user ID in user object:", currentUser);
  return null;
};

// Separated validation logic
const validateInputs = (title, description, courseId) => {
  // Check title
  if (!title.trim()) {
    return { valid: false, message: "Title is required" };
  }

  // Validate title with forum validation utility
  const titleValidation = validateForumText1(title, 10, 25);
  if (!titleValidation.valid) {
    return { valid: false, message: `Title: ${titleValidation.message}` };
  }

  // Check description
  if (!description.trim()) {
    return { valid: false, message: "Description is required" };
  }

  // Validate description with forum validation utility
  const descValidation = validateForumTextDescription(description, 10, 1000);
  if (!descValidation.valid) {
    return { valid: false, message: `Description: ${descValidation.message}` };
  }

  // Check course
  if (!courseId) {
    return { valid: false, message: "Please select a course" };
  }

  return {
    valid: true,
    normalizedTitle: titleValidation.normalizedText || title.trim(),
    normalizedDescription: descValidation.normalizedText || description.trim(),
  };
};

const LeftColumn = ({ onAddQuery }) => {
  const dispatch = useDispatch();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [courseId, setCourseId] = useState("");
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [fetchingCourses, setFetchingCourses] = useState(true);
  const dropdownRef = useRef(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const currentUser = useSelector((state) => state.auth.user);
  const user = useSelector((state) => state.auth.user);
  const userFunctionIDs = user?.functions?.map((func) => func.functionID) || [];

  const AddForumQuestion = userFunctionIDs.includes(22);

  console.log(error, success);

  // Handle clicks outside the dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Fetch courses effect
  useEffect(() => {
    const fetchCourseData = async () => {
      try {
        const coursesData = await dispatch(
          fetchCourses(currentUser.sessionID)
        ).unwrap();

        if (Array.isArray(coursesData)) {
          setCourses(
            coursesData.map((course) => ({
              id: course.courseID,
              name: course.courseName,
            }))
          );
        }
      } catch (err) {
        console.error("Error fetching courses:", err);
        setError("Failed to load courses");
        toast.error("Failed to load courses");
      } finally {
        setFetchingCourses(false);
      }
    };

    fetchCourseData();
  }, []);

  // Form submission handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    // Validate inputs using the extracted helper function
    const validation = validateInputs(title, description, courseId);
    if (!validation.valid) {
      toast.error(validation.message);
      setError(validation.message);
      return;
    }

    const userId = extractUserId(currentUser);
    if (!userId) {
      const errorMessage = "User ID not found. Please try logging in again.";
      toast.error(errorMessage);
      setError(errorMessage);
      return;
    }

    setLoading(true);

    try {
      // Use normalized text from validation
      const { normalizedTitle, normalizedDescription } = validation;

      // Create payload with the correct user ID and normalized texts
      const payload = {
        userId: userId,
        forumTitle: normalizedTitle,
        forumText: normalizedDescription,
        courseId: parseInt(courseId),
        createdBy: userId,
      };

      console.log("Submitting query with payload:", payload);
      const success = await onAddQuery(
        normalizedTitle,
        normalizedDescription,
        courseId,
        payload
      );

      if (success) {
        setTitle("");
        setDescription("");
        setCourseId("");
        setError("");
        setSuccess(true);
        toast.success(null);
      } else {
        const errorMessage = "Failed to post question";
        toast.error(errorMessage);
        setError(errorMessage);
      }
    } catch (err) {
      console.error("Error posting question:", err);
      const errorMessage =
        "Error posting question: " + (err.message || "Unknown error");
      toast.error(errorMessage);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Text input handler with common sanitization logic
  const handleTextInput = (text, setter) => {
    // Remove leading whitespace
    let newText = text.replace(/^\s+/, "");
    // Replace multiple consecutive spaces with a single space
    newText = newText.replace(/\s{2,}/g, " ");
    setter(newText);
    setError("");
  };

  // Renders tab button with consistent styling

  return (
    <div className="bg-gray-700 p-6 rounded-lg shadow-lg left-5 top-[7vw] z-10">
      {AddForumQuestion ? (
        <>
          <h4 className="text-[30px] font-bold mb-4">
            <span className="text-purple-500">A</span>
            <span className="text-white">sk</span>
            <span className="text-white"> a </span>
            <span className="text-purple-500">Q</span>
            <span className="text-white">uestion</span>
          </h4>

          <form onSubmit={handleSubmit}>
            {/* its the drop down code  */}
            {/* // Replace your existing dropdown with this */}
            <div className="mb-4">
              <label
                className="block text-gray-300 text-sm font-medium mb-1"
                htmlFor="course-dropdown"
              >
                Course
              </label>
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="w-full px-3 py-2 bg-gray-800 text-white rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 flex justify-between items-center cursor-pointer"
                  disabled={fetchingCourses}
                  aria-expanded={isDropdownOpen}
                  aria-haspopup="listbox"
                >
                  <span className="truncate">
                    {courseId
                      ? courses.find(
                          (c) =>
                            c.id === parseInt(courseId) || c.id === courseId
                        )?.name || "Select a course"
                      : "Select a course"}
                  </span>
                  <FaChevronDown
                    className={`transition-transform ${
                      isDropdownOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isDropdownOpen && (
                  <div className="absolute w-full mt-1 bg-gray-800 border border-gray-700 rounded-md shadow-lg z-20 max-h-48 overflow-y-auto">
                    <button
                      type="button"
                      className="w-full text-left px-3 py-2 hover:bg-gray-700"
                      onClick={() => {
                        setCourseId("");
                        setIsDropdownOpen(false);
                      }}
                    >
                      Select a course
                    </button>
                    {courses.map((course) => (
                      <button
                        key={course.id}
                        type="button"
                        className={`w-full text-left px-3 py-2 hover:bg-gray-700 ${
                          parseInt(courseId) === course.id ||
                          courseId === course.id
                            ? "bg-gray-600"
                            : ""
                        }`}
                        onClick={() => {
                          setCourseId(course.id);
                          setIsDropdownOpen(false);
                        }}
                      >
                        {course.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mb-4">
              <label
                className="block text-gray-300 text-sm font-medium mb-1"
                htmlFor="title"
              >
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => handleTextInput(e.target.value, setTitle)}
                className="w-full px-3 py-2 bg-gray-800 text-white rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="Enter your question title"
                maxLength={25}
              />
              <div className="flex justify-end mt-1">
                <span className="text-xs text-gray-400">{title.length}/25</span>
              </div>
            </div>

            <div className="mb-4">
              <label
                className="block text-gray-300 text-sm font-medium mb-1"
                htmlFor="description"
              >
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) =>
                  handleTextInput(e.target.value, setDescription)
                }
                className="w-full px-3 py-2 resize-none bg-gray-800 text-white rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                rows={8}
                placeholder="Describe your question in detail"
                maxLength={1000}
              />
              <div className="flex justify-end mt-1">
                <span
                  className={`text-xs ${
                    description.length > 900 ? "text-red-400" : "text-gray-400"
                  }`}
                >
                  {description.length}/1000
                </span>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading || fetchingCourses}
              className={`cursor-pointer w-full flex justify-center items-center space-x-2 py-2 px-4 rounded-md 
            ${
              loading || fetchingCourses
                ? "bg-gray-600 cursor-not-allowed"
                : "bg-purple-600 hover:bg-purple-700"
            }
            text-white transition-colors duration-200`}
            >
              <FaPaperPlane />
              <span>{loading ? "Posting..." : "Post Question"}</span>
            </button>
          </form>
        </>
      ) : (
        <div className="px-6 pt-6 w-full bg-gray-800 rounded-lg h-[70%] flex justify-center items-center">
          <p className="text-xl text-white font-semibold">
            You are not authorized to post a question
          </p>
        </div>
      )}
    </div>
  );
};

LeftColumn.propTypes = {
  onAddQuery: PropTypes.func.isRequired,
};

export default LeftColumn;
