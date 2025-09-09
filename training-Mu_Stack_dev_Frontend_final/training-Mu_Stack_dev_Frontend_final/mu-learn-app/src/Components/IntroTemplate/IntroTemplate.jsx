import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { addOptedCourse } from "../../redux/optedSlice";
import {
  setSelectedCourse,
  setEnrollmentStatus,
  fetchCourseDetails,
} from "../../redux/courseSlice";
import { addNotification } from "../../redux/notificationSlice";
import { useLocation } from "react-router-dom";
import Loader from "../Loader/Loader";
import introTemplateService from "./IntroTemplateAPIcalls";


const IntroTemplate = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const courseID = searchParams.get("Course_id");

  const dispatch = useDispatch();
  const selectedCourse = useSelector((state) => state.courses.selectedCourse);
  const isEnrolled = useSelector((state) => state.courses.isEnrolled);
  const user = useSelector((state) => state.auth.user);
  const [loading, setLoading] = useState(true);
  const loggedInUserString = sessionStorage.getItem("loggedInUser");
  const loggedInUser = loggedInUserString
    ? JSON.parse(loggedInUserString)
    : null;

  const userFunctionIDs =
    loggedInUser?.functions?.map((func) => func.functionID) || [];

  const shouldShowPanel11 = userFunctionIDs.includes(19);
  const CourseDetailsView = userFunctionIDs.includes(37);

  useEffect(() => {
    const loadCourseData = async () => {
      if (!courseID || !user) {
        setLoading(false);
        return;
      }

      try {
        const accessToken = user.sessionID;
        const result = await dispatch(
          fetchCourseDetails({ accessToken, courseID })
        ).unwrap();

        if (result) {
          dispatch(setSelectedCourse(result));

          // Check if already enrolled from API response
          if (result.isEnrolled) {
            const status1 = true;
            dispatch(setEnrollmentStatus({ courseID, status1 }));
          }
        }
      } catch (error) {
        console.error("Error in loadCourseData:", error);
      } finally {
        setLoading(false);
      }
    };

    loadCourseData();
  }, [dispatch, courseID, user]);

  const handleEnrollment = async () => {
    if (!courseID || !user) return;

    // Update UI state immediately to show enrollment
    const status1 = true;
    dispatch(setEnrollmentStatus({ courseID, status1 }));

    try {
      const result = await introTemplateService.enrollInCourse(
        courseID,
        user.sessionID
      );
      console.log("Opted Course Succdess3fullY: ",result)

      if (result.success) {
        // Update the selectedCourse object to match the enrollment status
        if (selectedCourse) {
          dispatch(
            setSelectedCourse({
              ...selectedCourse,
              isEnrolled: true,
            })
          );
        }

        // Add the newly enrolled course directly to Redux store
        // No need to make another API call
        dispatch(
          addOptedCourse({
            id: result.courseID || courseID,
            name: selectedCourse.courseName,
            description: selectedCourse.courseDescription || "",
            totalSubtopics: parseInt(result.data?.subtopicsTotal) || 0,
            completedCount: parseInt(result.data?.subtopicsCovered) || 0,
            progress: parseInt(result.data?.courseProgress) || 0,
            path: `/course/coursepage?Course_id=${result.courseID || courseID}`,
          })
        );

        dispatch(addNotification({
          notificationId : result.data.notificationId,
          notificationText: `Hi ${user?.employeeName} you are enrolled into the new course ${selectedCourse.courseName}`,
          redirectedTo: `/course/coursepage?Course_id=${result.courseID || courseID}`,
          createdDate: new Date(),
          isSeenDate: null,
        }))
      } else {
        // Revert the state if enrollment fails
        const status1 = false;
        dispatch(setEnrollmentStatus({ courseID, status1 }));
        console.error("Enrollment failed:", result.error);
      }
    } catch (error) {
      const status1 = false;
      dispatch(setEnrollmentStatus({ courseID, status1 }));
      console.error("Enrollment error:", error);
    }
  };

  return (
    <div>
      {loading ? (
        <Loader />
      ) : selectedCourse && CourseDetailsView ? (
        <>
          <div className="pb-4">
            <h1 className="text-4xl font-bold">
              Intro to{" "}
              <span className="text-purple-600">
                {selectedCourse.courseName}
              </span>
            </h1>
          </div>

          <div className="pb-4">
            <h2 className="text-2xl">{`Duration: ${selectedCourse.courseDuration.duration} ${selectedCourse.courseDuration.metrics}`}</h2>
          </div>

          <div className="my-6 p-4 bg-gray-800 rounded-lg shadow-md">
            <div className="flex flex-col md:flex-row items-center justify-between">
              <div className="mb-4 md:mb-0">
                <h3 className="text-xl font-semibold">
                  {isEnrolled ? (
                    <span className="text-green-500">
                      ✓ You are enrolled in this course
                    </span>
                  ) : (
                    <span className="text-yellow-500">
                      You are not enrolled in this course
                    </span>
                  )}
                </h3>
                <p className="text-gray-400 mt-1">
                  {isEnrolled
                    ? "You have full access to all course materials and features."
                    : "Enroll to unlock all course materials and track your progress."}
                </p>
              </div>
              {!isEnrolled && shouldShowPanel11 && (
                <button
                  onClick={handleEnrollment}
                  className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-md transition-colors"
                >
                  Enroll in Course
                </button>
              )}
            </div>
          </div>

          <div className="space-y-6">
            {selectedCourse.courseOverview &&
            selectedCourse.courseOverview.length > 0 ? (
              selectedCourse.courseOverview.map((section) => (
                <div
                  key={section.id}
                  className="p-4 border border-gray-300 rounded-lg shadow-md"
                >
                  <h3 className="text-xl font-semibold text-purple-700">
                    {section.heading}
                  </h3>
                  <ul className="list-disc list-inside mt-2 text-gray-100">
                    {section.content.map((point, index) => (
                      <li key={`${section.id}-point-${index}`}>{point}</li>
                    ))}
                  </ul>
                </div>
              ))
            ) : (
              <p>No course content available.</p>
            )}
          </div>
        </>
      ) : (
        // <p className="text-red-500">Error: Course details not found.</p>
           <div className="w-full h-100 flex flex-col items-center justify-center p-6 bg-gray-800 rounded-lg">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              className="text-red-500 text-6xl mb-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
            <h2 className="text-2xl font-bold text-white mb-4">
              Unauthorized Access
            </h2>
            <p className="text-gray-300 text-center max-w-md mb-6">
              You are not authorized to view the details of this course. Please
              contact the administrator for access.
            </p>
          </div>
      )}
    </div>
  );
};

export default IntroTemplate;
