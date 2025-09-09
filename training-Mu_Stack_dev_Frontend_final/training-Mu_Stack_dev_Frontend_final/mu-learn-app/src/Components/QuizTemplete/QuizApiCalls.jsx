import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_FINAL_QUIZ;

export const fetchQuizData = async (courseID, sessionID) => {
  if (!courseID || !sessionID) {
    throw new Error("Missing courseID or sessionID");
  }

  try {
    const response = await axios.get(`${BASE_URL}`, {
      params: { courseID },
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionID}`,
      },
    });

    console.log("Quiz data fetched:", response.data);
    return response.data;
  } catch (error) {
    console.error("Error fetching quiz:", error);
    throw error.response?.data?.message || error;
  }
};

export const submitQuizData = async (sessionID, courseID, answers) => {
  if (!sessionID || !courseID || !Array.isArray(answers)) {
    throw new Error("Missing sessionID, courseID, or invalid answers format");
  }

  const payload = {
    courseID,
    attemptSnapshot: answers.map((answer) => ({
      questionID: answer.questionID,
      selectedOptionID: answer.selectedOptionID,
    })),
  };

  console.log("Submission payload:", JSON.stringify(payload));

  try {
    const response = await axios.post(`${BASE_URL}`, payload, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionID}`,
      },
      withCredentials: true,
    });

    const data = response.data;
    console.log("Quiz submitted successfully:", data);

    if (data.responseBody?.marksObtained) {
      sessionStorage.setItem("finalScore", data.responseBody.marksObtained);
    }

    return data;
  } catch (error) {
    console.error("Error submitting quiz:", error);
    const errMsg =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      "An error occurred while submitting the quiz";

    throw new Error(errMsg);
  }
};

export default {
  fetchQuizData,
  submitQuizData,
};
