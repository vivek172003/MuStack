import axios from "axios";

const FEEDBACK_API_URL = `${import.meta.env.VITE_API_COURSE_FEEDBACK}`;

export const submitFeedback = async (feedbackData, sessionID) => {
  try {
    const response = await axios.post(FEEDBACK_API_URL, feedbackData, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionID}`,
      },
    });

    console.log("Feedback API response:", response.data);
    return { success: true, data: response.data };
  } catch (error) {
    console.error("Error submitting feedback:", error);
    return {
      success: false,
      error: "Failed to submit feedback. Please try again later.",
    };
  }
};
