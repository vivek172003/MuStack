import axios from "axios";

const IntroTemplateAPIcalls = {
  fetchCourseData: async (courseID, sessionID) => {
    if (!courseID || !sessionID)
      return { success: false, error: "Missing courseID or sessionID" };

    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_COURSE_DETAILS}`,
        {
          params: { courseID },
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );

      return {
        success: true,
        courseData: response.data.responseBody,
      };
    } catch (error) {
      console.error("Error fetching course data:", error);
      return {
        success: false,
        error:
          error.response?.data?.message ||
          error.message ||
          "An error occurred while fetching course data",
      };
    }
  },

  enrollInCourse: async (courseID, sessionID) => {
    if (!courseID || !sessionID)
      return { success: false, error: "Missing courseID or sessionID" };

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_OPTED_COURSE}`,
        {
          courseID: parseInt(courseID, 10),
        },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );

      const message = response.data.message?.toLowerCase();
      if (message?.includes("enrolled") || response.status === 200) {
        return {
          success: true,
          courseID: courseID,
          data: response.data.responseBody || response.data,
        };
      } else {
        return {
          success: false,
          error: response.data.message || "Enrollment failed",
        };
      }
    } catch (error) {
      console.error("Error enrolling in course:", error);
      return {
        success: false,
        error:
          error.response?.data?.message ||
          error.message ||
          "An error occurred while enrolling in the course",
      };
    }
  },
};

export default IntroTemplateAPIcalls;
