import axios from "axios";

export const fetchCourseDetails = async (sessionId) => {
  try {
    const response = await axios.get(import.meta.env.VITE_API_COURSES, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionId}`,
      },
    });

    return response.data.responseBody;
  } catch (error) {
    console.error("Error fetching courses:", error);
    throw error;
  }
};
