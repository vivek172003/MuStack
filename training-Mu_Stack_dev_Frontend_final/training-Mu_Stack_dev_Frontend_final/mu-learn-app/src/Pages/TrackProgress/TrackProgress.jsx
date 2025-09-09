import React, { useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Loader from "../../Components/Loader/Loader";
import QuizSnapshotTemplate from "../../Components/QuizSnapshotTemplate/QuizSnapshotTemplate";
import { FaTimes } from "../../assets/AssetsImport";
import { useEnrolledCourses } from "../../Components/OptedCourseCard/OptedCourseAPIcalls";

const TrackProgress = () => {
  const user = useSelector((state) => state.auth.user);
  const userFunctionIDs = user?.functions?.map((func) => func.functionID) || [];
  const hasTrackProgressAccess = userFunctionIDs.includes(70);
  
  // Always call the hook at the top level, then conditionally use its results
  const {
    enrolledCourses: fetchedCourses,
    loading: fetchLoading,
    error: fetchError,
  } = useEnrolledCourses();
  
  // Use the results conditionally
  const enrolledCourses = hasTrackProgressAccess ? fetchedCourses : [];
  const loading = hasTrackProgressAccess ? fetchLoading : false;
  const error = hasTrackProgressAccess ? fetchError : null;

  const [quizDetailsModal, setQuizDetailsModal] = useState({
    isOpen: false,
    courseId: null,
  });

  const openQuizDetailsModal = (courseId) => {
    setQuizDetailsModal({ isOpen: true, courseId });
  };

  const closeQuizDetailsModal = () => {
    setQuizDetailsModal({ isOpen: false, courseId: null });
  };

  // Extracted nested ternary operations into variables
  let contentToShow;
  
  if (!hasTrackProgressAccess) {
    contentToShow = (
      <p className="text-center text-white-500">
        You are not authorized to view the enrolled courses.
      </p>
    );
  } else if (loading) {
    contentToShow = (
      <div className="flex justify-center items-center py-10">
        <Loader />
      </div>
    );
  } else if (error) {
    contentToShow = <p className="text-red-500 text-center">{error}</p>;
  } else {
    contentToShow = (
      <div className="grid lg:grid-cols-4 md:grid-cols-3 sm:grid-cols-2 grid-cols-1 gap-6 p-6 ">
        {enrolledCourses.length ? (
          enrolledCourses.map((course) => (
            <div
              key={course.id}
              className="bg-white rounded-lg shadow hover:shadow-xl transition overflow-hidden"
            >
              <div className="p-4">
                <div className="flex mb-3">
                  <div className="w-16 h-16 p-1 border bg-gray-50 rounded-md mr-3">
                    <img
                      src={course.image}
                      alt={course.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-md font-bold text-gray-800">
                      {course.name}
                    </h2>
                    <p className="text-sm text-black">{course.description}</p>
                  </div>
                </div>
                <div className="mt-4 mb-3">
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>Course progress</span>
                    <span className="font-medium">{course.progress}%</span>
                  </div>
                  <div className="bg-gray-200 h-2 rounded-full">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{ width: `${course.progress}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between mt-1 text-xs">
                    <span className="text-gray-600">
                      {course.completedCount}/{course.totalSubtopics} topics
                    </span>
                    <span
                      className={`font-medium ${
                        course.progress < 100
                          ? "text-blue-600"
                          : "text-green-600"
                      }`}
                    >
                      {course.progress < 100 ? "In progress" : "Complete"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="px-4 pb-4 pt-2 grid grid-cols-1 gap-2">
                <Link
                  to={course.path}
                  className="bg-blue-600 text-white text-center py-2 px-4 rounded-md hover:bg-blue-700 transition-colors font-medium text-sm cursor-pointer"
                >
                  Continue Learning →
                </Link>
                <button
                  onClick={() => openQuizDetailsModal(course.id)}
                  className="bg-yellow-300/50 text-yellow-700 py-2 rounded-md hover:bg-yellow-400/50 text-sm cursor-pointer"
                >
                  Quiz Attempts
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
            <div className="text-gray-400 mb-4">
              <svg
                className="w-16 h-16"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
            </div>
            <p className="text-gray-500 text-lg">
              No enrolled courses yet. Enroll in a course to start learning!
            </p>
            <Link
              to="/course"
              className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Browse Courses
            </Link>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-20">
      <h1 className="text-3xl font-bold text-purple-700 text-center mb-8">
        Your Learning Progress
      </h1>
      {contentToShow}
      {quizDetailsModal.isOpen && (
        <div className="fixed inset-0 bg-blur bg-opacity-50 z-50 flex items-center justify-center p-4 backdrop-blur-md">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-800">
                {
                  enrolledCourses.find(
                    (c) => c.id === quizDetailsModal.courseId
                  )?.name
                }{" "}
                Quiz History
              </h2>
              <button
                onClick={closeQuizDetailsModal}
                className="text-gray-500 hover:text-gray-700"
              >
                <FaTimes />
              </button>
            </div>
            <QuizSnapshotTemplate courseId={quizDetailsModal.courseId} />
          </div>
        </div>
      )}
    </div>
  );
};

export default TrackProgress;