import React, { useState, useEffect } from "react";
import PropTypes from "prop-types";
import Loader from "../../Loader/Loader";
import { Link } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { fetchAdminCourses } from "../../../redux/courseSlice";

import {
  Html,
  Css,
  Js,
  Reactjs,
  Nestjs,
  Ts,
  Git,
  Sass,
  SQL,
  Python,
  Jest,
  TestingLib,
  FaStar,
  IoAdd,
  ChevronRight,
  MdEdit,
  MdLock,
  MdLockOpen,
} from "../../../assets/AssetsImport";
import { toast } from "react-toastify";

const courseImages = {
  Html: Html,
  Css: Css,
  JavaScript: Js,
  TypeScript: Ts,
  "React Js": Reactjs,
  "Nest Js": Nestjs,
  Git: Git,
  Sass: Sass,
  Python: Python,
  PostgresSQL: SQL,
  Jest: Jest,
  "Testing Library": TestingLib,
};

// Moved out of the parent component to prevent redefinition on each render
const ConfirmModal = ({ isOpen, title, message, onConfirm, onCancel }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center backdrop-blur-md bg-opacity-50 z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-sm">
        <h2 className="text-lg font-bold text-gray-800">{title}</h2>
        <p className="text-gray-600 mt-2">{message}</p>

        <div className="flex justify-end mt-6 gap-2">
          <button
            onClick={onCancel}
            className="bg-gray-200 hover:bg-gray-300 text-gray-800 py-1 px-4 rounded"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="bg-red-500 hover:bg-red-600 text-white py-1 px-4 rounded"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};

// PropTypes validation for ConfirmModal
ConfirmModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  title: PropTypes.string.isRequired,
  message: PropTypes.string.isRequired,
  onConfirm: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

const AllCourses = ({ setOpenPanel, setSelectedCourse }) => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [selectedCourseStatus, setSelectedCourseStatus] = useState(null);

  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();

  useEffect(() => {
    setSelectedCourse("");
    const fetchCourse = async () => {
      setLoading(true);
      try {
        if (!user?.sessionID) {
          console.error("User session is missing");
          setLoading(false);
          return;
        }

        const coursesData = await dispatch(
          fetchAdminCourses(user.sessionID)
        ).unwrap();

        setCourses(
          coursesData.map((course) => ({
            wholecourse: course,
            id: course.courseID,
            name: course.courseName,
            description: course.courseDescription,
            ratings: course.avgCourseRating,
            isActive: course.isActive,
            image:
              courseImages[course.courseName] ||
              "https://via.placeholder.com/150",
            path: `/course/coursepage?Course_id=${course.courseID}`,
          }))
        );
      } catch (error) {
        console.error("Error fetching courses:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCourse();
  }, [user, setSelectedCourse, dispatch]);

  const loggedInUserString = sessionStorage.getItem("loggedInUser");
  const loggedInUser = loggedInUserString
    ? JSON.parse(loggedInUserString)
    : null;

  const userFunctionIDs =
    loggedInUser?.functions?.map((func) => func.functionID) || [];

  const shouldShowPanel = userFunctionIDs.includes(12);
  const shouldShowPanel1 = userFunctionIDs.includes(13);
  const shouldShowPanel2 = userFunctionIDs.includes(10);
  const shouldShowPanel3 = userFunctionIDs.includes(15);

  const openupdateCourse = (course) => {
    setSelectedCourse(course);
    setOpenPanel("edit-course");
  };

  const handleToggleClick = (id, isActive) => {
    setSelectedCourseId(id);
    setSelectedCourseStatus(isActive);
    setIsModalOpen(true);
  };

  const handleConfirmToggle = async () => {
    try {
      if (shouldShowPanel3) {
        const response = await fetch(
          `${import.meta.env.VITE_API_COURSES}?courseID=${selectedCourseId}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${user.sessionID}`,
            },
          }
        );

        if (!response.ok) {
          const errorData = await response.json();
          console.error("API Error:", errorData);
          return;
        }

        const responseData = await response.json();
        const updatedCourses = courses.map((course) =>
          course.id === selectedCourseId
            ? { ...course, isActive: !course.isActive }
            : course
        );
        setCourses(updatedCourses);
        toast.success(responseData.message, {
          position: "top-right",
          autoClose: 3000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        });
      } else {
        console.log("you are not authorized to perform this action");
        toast.error("You are not authorized to delete courses.", {
          position: "top-right",
          autoClose: 3000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        });
      }
    } catch (error) {
      console.error("Something went wrong:", error);
      toast.error("An unexpected error occurred.", {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
    }
    console.log("Confirmed toggle for course ID:", selectedCourseId);
    setIsModalOpen(false);
  };

  // Extract nested ternary to improve readability
  const renderContent = () => {
    if (loading) {
      return <Loader />;
    }

    if (!shouldShowPanel3) {
      return (
        <div className="flex justify-center items-center h-48">
          <p className="text-xl text-gray-600 font-semibold">
            You are not authorized to view this section.
          </p>
        </div>
      );
    }

    return (
      <div className="grid lg:grid-cols-3 md:grid-cols-3 sm:grid-cols-2 grid-cols-1 gap-6 justify-items-center p-4">
        {/* Add Course Button */}
        {shouldShowPanel2 && (
          <button
            className="relative bg-gray-100 hover:shadow-xl w-full max-w-[280px] rounded-lg transition-all duration-300 shadow-md border border-gray-100 p-3 flex items-center justify-center h-[180px]"
            onClick={() => setOpenPanel("edit-course")}
            aria-label="Add new course"
          >
            <div className="flex flex-col items-center">
              <IoAdd className="text-indigo-500 text-6xl mb-2" />
              <span className="text-indigo-700 font-medium">
                Add New Course
              </span>
            </div>
          </button>
        )}

        <ConfirmModal
          isOpen={isModalOpen}
          title={selectedCourseStatus ? "Deactivate Course" : "Activate Course"}
          message={`Are you sure you want to ${
            selectedCourseStatus ? "deactivate" : "activate"
          } this course?`}
          onConfirm={handleConfirmToggle}
          onCancel={() => setIsModalOpen(false)}
        />

        {courses.map((course) => (
          <div
            key={course.id}
            className="relative cursor-pointer bg-gray-100 rounded-lg shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 w-full max-w-[280px] h-full"
          >
            <div className="p-3">
              <Link to={course.path}>
                {/* Header with image in top left */}
                <div className="flex flex-col mb-3 overflow-hidden">
                  <div className="flex items-start relative">
                    <span
                      className={`absolute top-0 right-0 text-xs font-semibold mt-1 px-2 py-1 rounded-md ${
                        course.isActive
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {course.isActive ? "Active" : "Inactive"}
                    </span>
                    <div className="w-16 h-16 p-1 bg-gray-300 rounded-md overflow-hidden flex-shrink-0 mr-3 flex items-center justify-center">
                      <img
                        src={course.image}
                        alt={course.name}
                        className="w-full h-full object-contain"
                      />
                    </div>

                    <div className="flex-1 pr-2">
                      <h3 className="text-lg font-bold text-gray-800 line-clamp-2">
                        {course.name}
                      </h3>

                      <div className="flex items-center mt-1">
                        <FaStar className="text-yellow-400 mr-1 w-4 h-4" />
                        {parseFloat(course.ratings) > 0.0 ? (
                          <span className="text-gray-700 font-medium text-sm">
                            {parseFloat(course.ratings).toFixed(1)}
                          </span>
                        ) : (
                          <span className="text-gray-400 text-xs">
                            No ratings
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Course description */}
                <div className="mt-1 mb-12">
                  <p className="text-gray-600 text-sm line-clamp-2">
                    {course.description}
                  </p>
                </div>
              </Link>

              {/* Action buttons - fixed at bottom */}
              <div className="absolute bottom-0 left-0 w-full flex gap-1 p-2 bg-gray-50">
                <Link
                  to={course.path}
                  state={{ resetView: true }}
                  className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white text-sm py-2 px-3 rounded-md transition-all duration-300 hover:shadow-md flex items-center justify-center flex-1 font-medium"
                >
                  Explore <ChevronRight className="w-4 h-4 ml-1" />
                </Link>
                <div className="flex gap-1 flex-wrap">
                  {shouldShowPanel && (
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        openupdateCourse(course);
                      }}
                      className="bg-gradient-to-r from-amber-400 to-amber-500 text-white text-sm py-2 px-3 rounded-md transition-all duration-300 hover:shadow-md flex items-center justify-center flex-1 font-medium cursor-pointer"
                      aria-label="Edit course"
                    >
                      <MdEdit />
                    </button>
                  )}

                  {shouldShowPanel1 && (
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleToggleClick(course.id, course.isActive);
                      }}
                      className={`${
                        !course.isActive ? "bg-red-500" : "bg-green-500"
                      } text-white text-sm py-2 px-3 rounded-md transition-all duration-300 hover:shadow-md flex items-center justify-center flex-1 font-medium cursor-pointer`}
                      aria-label={`${
                        course.isActive ? "Deactivate" : "Activate"
                      } course`}
                    >
                      {!course.isActive ? (
                        <MdLock className="text-gray-700 text-xl" />
                      ) : (
                        <MdLockOpen className="text-gray-700 text-xl" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="mb-10 overflow-x-hidden">
      <h2 className="flex items-center justify-center text-indigo-500 font-semibold text-4xl md:text-5xl m-4">
        COURSES
      </h2>
      {renderContent()}
    </div>
  );
};

// PropTypes validation
AllCourses.propTypes = {
  setOpenPanel: PropTypes.func.isRequired,
  setSelectedCourse: PropTypes.func.isRequired,
};

export default AllCourses;
