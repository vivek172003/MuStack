import axios from "axios";
import {
  fetchCompletedSubtopics,
  setCurrentSessionID,
  markSubtopicAsCompleted,
} from "../../redux/courseSlice";

export class SubTopicTemplateAPIcalls {
  constructor() {
    this.API_BASE_URL = import.meta.env.VITE_API_MARK_SUBTOPIC_COPMPLETED;
  }

  getSessionID(sessionID) {
    if (sessionID) return sessionID;
    return sessionStorage.getItem("sessionID");
  }

  async markSubtopicCompletedDirectAPI(sessionID, subtopicId, userName) {
    try {
      const payload = {
        subtopicId: parseInt(subtopicId, 10),
        isCompleted: true,
        comments: `Completed by ${userName || "user"}`,
      };

      console.log(
        "Sending completion request to API:",
        this.API_BASE_URL,
        payload
      );

      const response = await axios.post(this.API_BASE_URL, payload, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionID}`,
        },
      });

      console.log("API Response:", response.data);

      if (
        response.status === 201 &&
        response.data?.statusMessage === "Created"
      ) {
        return { success: true, error: null };
      } else {
        const errorMsg =
          response.data?.responseBody?.message ||
          `Failed to mark subtopic as completed (${response.status})`;
        return { success: false, error: errorMsg };
      }
    } catch (error) {
      console.error("Error in direct API call:", error);
      const errorMsg = `API call failed: ${error.message}`;
      return { success: false, error: errorMsg };
    }
  }

  async checkIfSubtopicExistsInCompletions(sessionID, subtopicId) {
    try {
      const checkURL = `${this.API_BASE_URL.replace(
        "/user-subtopic-mapping",
        ""
      )}/user-subtopic-mapping/user`;

      const response = await axios.get(checkURL, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionID}`,
        },
      });

      const data = response.data;

      if (response.status === 200 && data?.responseBody?.data) {
        return data.responseBody.data.some(
          (item) => item.subTopicId === parseInt(subtopicId, 10)
        );
      }
      return false;
    } catch (error) {
      console.error("Error checking existing subtopic mappings:", error);
      return false;
    }
  }

  async markSubtopicAsCompleted(dispatch, { sessionID, subtopicId, userName }) {
    try {
      const currentSessionID = this.getSessionID(sessionID);
      const exists = await this.checkIfSubtopicExistsInCompletions(
        currentSessionID,
        subtopicId
      );

      if (exists) {
        console.log(`Subtopic ${subtopicId} already exists in user's mappings`);
        return { success: true, error: null, exists: true };
      } else {
        const directResult = await this.markSubtopicCompletedDirectAPI(
          currentSessionID,
          subtopicId,
          userName
        );

        if (!directResult.success) {
          console.log(
            `Falling back to Redux method for subtopic ${subtopicId}`
          );
          await dispatch(
            markSubtopicAsCompleted({
              sessionID: currentSessionID,
              subtopicId,
              userName,
            })
          ).unwrap();

          console.log(
            `Successfully marked subtopic ${subtopicId} as completed via Redux`
          );
        }

        dispatch(fetchCompletedSubtopics({ sessionID: currentSessionID }));
        return { success: true, error: null, exists: false };
      }
    } catch (error) {
      console.error("Error marking subtopic as completed:", error);
      return { success: false, error: error.message, exists: false };
    }
  }

  getUserCompletedSubtopics(userCompletions, sessionID) {
    if (!sessionID || !userCompletions[sessionID]) {
      return [];
    }
    return userCompletions[sessionID];
  }

  initializeUserData(dispatch, sessionID) {
    if (sessionID) {
      dispatch(setCurrentSessionID(sessionID));
      dispatch(fetchCompletedSubtopics({ sessionID }));
    }
  }
}

export default new SubTopicTemplateAPIcalls();
