import { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import PropTypes from "prop-types";
import { fetchTopRatedCourses } from "../../redux/topRatedSlice";

const useTopRatedCourses = (courseImages) => {
  const dispatch = useDispatch();
  const {
    courses,
    loading: isLoading,
    error,
  } = useSelector((state) => state.topRatedCourses);
  const user = useSelector((state) => state.auth.user);
  const sessionID = user?.sessionID;
  const [formattedCourses, setFormattedCourses] = useState([]);

  // Fetch data on initial load
  useEffect(() => {
    if (sessionID) {
      dispatch(fetchTopRatedCourses(sessionID));
    }
  }, [dispatch, sessionID]);

  // Format courses when filteredCourses changes
  useEffect(() => {
    if (courses.length > 0) {
      const formatted = courses.map((course) => ({
        id: course.courseID,
        name: course.courseName,
        enrolled: Boolean(course.isEnrolled), // Ensure boolean conversion
        image:
          courseImages[course.courseName] || "https://via.placeholder.com/150",
        path: `/course/coursepage?Course_id=${course.courseID}`,
        averageRating: parseFloat(course.avgCourseRating) || 0,
        courseData: course, // Keep the original data for potential use
      }));
      setFormattedCourses(formatted);
    } else {
      setFormattedCourses([]);
    }
  }, [courses, courseImages]);

  const refreshTopRatedData = () => {
    if (sessionID) {
      dispatch(fetchTopRatedCourses(sessionID));
    }
  };

  return {
    courses: formattedCourses,
    isLoading,
    error,
    refreshTopRatedData,
  };
};

useTopRatedCourses.propTypes = {
  courseImages: PropTypes.object,
};

export default useTopRatedCourses;
