import React, { useState, useEffect } from "react";
import { FaAngleDown } from "../../assets/AssetsImport";
import PropTypes from "prop-types";
import { useSelector, useDispatch } from "react-redux";
import { fetchCourses } from "../../redux/courseSlice";

const FilterNotesByCourse = ({ onCourseSelect }) => {
  const dispatch = useDispatch();
  const sessionID = useSelector((state) => state.auth.user?.sessionID);
  const selectedCourseFromStore = useSelector((state) => state.courses.selectedCourse);
  const [isOpen, setIsOpen] = useState(false);
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [loading, setLoading] = useState(false);

  // Load all courses initially
  useEffect(() => {
    const loadCourses = async () => {
      try {
        setLoading(true);
        const courseData = (await dispatch(fetchCourses(sessionID)).unwrap()) || [];
        setCourses(courseData);
        
        // Set initial course selection
        if (selectedCourseFromStore?.courseID) {
          // If there's a course in the store, use that
          const enrolledCourse = courseData.find(
            (course) => course.courseID === selectedCourseFromStore.courseID
          );
          if (enrolledCourse) {
            setSelectedCourse(enrolledCourse);
            onCourseSelect(enrolledCourse.courseID);
          }
        } else if (courseData.length > 0 && !selectedCourse) {
          // Fallback to first course if no enrolled course
          setSelectedCourse(courseData[0]);
          onCourseSelect(courseData[0]?.courseID);
        }
      } catch (error) {
        console.error("Error loading courses:", error);
        setCourses([]);
      } finally {
        setLoading(false);
      }
    };
    
    loadCourses();
  }, [dispatch, sessionID]); // Removed dependencies that cause re-selection

  // Handle when selectedCourseFromStore changes from outside this component
  useEffect(() => {
    if (selectedCourseFromStore?.courseID && courses.length > 0) {
      const storeSelectedCourse = courses.find(
        (course) => course.courseID === selectedCourseFromStore.courseID
      );
      
      if (storeSelectedCourse && (!selectedCourse || selectedCourse.courseID !== storeSelectedCourse.courseID)) {
        setSelectedCourse(storeSelectedCourse);
      }
    }
  }, [selectedCourseFromStore, courses]);

  // Handle course selection from dropdown
  const handleCourseSelect = (course) => {
    setSelectedCourse(course);
    setIsOpen(false);
    onCourseSelect(course.courseID);
  };

  // Determine button text
  let buttonText;
  if (loading) {
    buttonText = "Loading...";
  } else if (selectedCourse) {
    buttonText = selectedCourse.courseName;
  } else {
    buttonText = "Select Course";
  }

  return (
    <div className="flex items-center -mt-2">
      {/* Course Dropdown */}
      <div className="relative w-52">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="text-white bg-gray-900 gap-2 font-medium rounded-lg text-sm px-3 py-2 text-center flex items-center w-full justify-between transition-all duration-200"
          disabled={loading}
        >
          {buttonText}
          <FaAngleDown
            className={`transition-transform ${
              isOpen ? "rotate-180" : "rotate-0"
            }`}
          />
        </button>

        {isOpen && (
          <div className="absolute left-0 mt-2 z-10 divide-y divide-gray-100 rounded-lg shadow-lg w-full bg-gray-700">
            <ul className="py-1 text-sm text-gray-200 max-h-40 overflow-y-auto">
              {/* List all available courses */}
              {courses.map((course) => (
                <li key={course.courseID}>
                  <button
                    onClick={() => handleCourseSelect(course)}
                    className="block px-4 py-2 hover:bg-gray-600 hover:text-white w-full text-left cursor-pointer"
                    disabled={loading}
                  >
                    {course.courseName}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

FilterNotesByCourse.propTypes = {
  onCourseSelect: PropTypes.func.isRequired,
};

export default FilterNotesByCourse;