import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import axios from "axios";
import SubTopicTemplateAPIcalls from "./SubTopicTemplateAPIcalls";
import {
  fetchCompletedSubtopics,
  setCurrentSessionID,
  markSubtopicAsCompleted,
} from "../../redux/courseSlice";

// Mock axios
vi.mock("axios");

// Mock Redux actions
vi.mock("../../redux/courseSlice", () => ({
  fetchCompletedSubtopics: vi.fn(() => ({ type: "fetchCompletedSubtopics" })),
  setCurrentSessionID: vi.fn(() => ({ type: "setCurrentSessionID" })),
  markSubtopicAsCompleted: vi.fn(() => ({
    unwrap: vi.fn(() => Promise.resolve()),
  })),
}));

describe("SubTopicTemplateAPIcalls", () => {
  let apiInstance;

  beforeEach(() => {
    apiInstance = SubTopicTemplateAPIcalls; // Use the default exported instance directly
    apiInstance.API_BASE_URL = "http://mock-api/mark-subtopic-completed";

    // Mock sessionStorage
    const mockSessionStorage = {
      getItem: vi.fn().mockReturnValue("mock-session-id"),
      setItem: vi.fn(),
      clear: vi.fn(),
    };
    Object.defineProperty(window, "sessionStorage", {
      value: mockSessionStorage,
      writable: true,
    });

    // Reset mocks
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe("getSessionID", () => {
    it("returns provided sessionID if present", () => {
      const sessionID = "provided-session-id";
      expect(apiInstance.getSessionID(sessionID)).toBe(sessionID);
    });

    it("returns sessionID from sessionStorage if no sessionID provided", () => {
      expect(apiInstance.getSessionID()).toBe("mock-session-id");
    });

    it("returns undefined if sessionStorage is empty and no sessionID provided", () => {
      window.sessionStorage.getItem.mockReturnValueOnce(null);
      expect(apiInstance.getSessionID()).toBe(null);
    });
  });

  describe("markSubtopicCompletedDirectAPI", () => {
    it("successfully marks subtopic as completed with valid response", async () => {
      const sessionID = "test-session-id";
      const subtopicId = "123";
      const userName = "Test User";
      const mockResponse = {
        status: 201,
        data: { statusMessage: "Created" },
      };
      axios.post.mockResolvedValue(mockResponse);

      const result = await apiInstance.markSubtopicCompletedDirectAPI(
        sessionID,
        subtopicId,
        userName
      );

      expect(axios.post).toHaveBeenCalledWith(
        apiInstance.API_BASE_URL,
        {
          subtopicId: 123,
          isCompleted: true,
          comments: "Completed by Test User",
        },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );
      expect(result).toEqual({ success: true, error: null });
    });

    it("handles API failure with error message", async () => {
      const sessionID = "test-session-id";
      const subtopicId = "123";
      const userName = "Test User";
      const mockResponse = {
        status: 400,
        data: { responseBody: { message: "Invalid subtopic ID" } },
      };
      axios.post.mockResolvedValue(mockResponse);

      const result = await apiInstance.markSubtopicCompletedDirectAPI(
        sessionID,
        subtopicId,
        userName
      );

      expect(result).toEqual({
        success: false,
        error: "Invalid subtopic ID",
      });
    });

    it("handles network error", async () => {
      const sessionID = "test-session-id";
      const subtopicId = "123";
      const userName = "Test User";
      axios.post.mockRejectedValue(new Error("Network error"));

      const result = await apiInstance.markSubtopicCompletedDirectAPI(
        sessionID,
        subtopicId,
        userName
      );

      expect(result).toEqual({
        success: false,
        error: "API call failed: Network error",
      });
    });

    it("uses default user name if not provided", async () => {
      const sessionID = "test-session-id";
      const subtopicId = "123";
      const mockResponse = {
        status: 201,
        data: { statusMessage: "Created" },
      };
      axios.post.mockResolvedValue(mockResponse);

      await apiInstance.markSubtopicCompletedDirectAPI(sessionID, subtopicId);

      expect(axios.post).toHaveBeenCalledWith(
        apiInstance.API_BASE_URL,
        {
          subtopicId: 123,
          isCompleted: true,
          comments: "Completed by user",
        },
        expect.any(Object)
      );
    });
  });

  describe("checkIfSubtopicExistsInCompletions", () => {
    it("returns true if subtopic exists in user completions", async () => {
      const sessionID = "test-session-id";
      const subtopicId = "123";
      const mockResponse = {
        status: 200,
        data: {
          responseBody: {
            data: [{ subTopicId: 123 }, { subTopicId: 456 }],
          },
        },
      };
      axios.get.mockResolvedValue(mockResponse);

      const exists = await apiInstance.checkIfSubtopicExistsInCompletions(
        sessionID,
        subtopicId
      );

      expect(axios.get).toHaveBeenCalledWith(
        `${apiInstance.API_BASE_URL.replace("/user-subtopic-mapping", "")}/user-subtopic-mapping/user`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionID}`,
          },
        }
      );
      expect(exists).toBe(true);
    });

    it("returns false if subtopic does not exist", async () => {
      const sessionID = "test-session-id";
      const subtopicId = "123";
      const mockResponse = {
        status: 200,
        data: {
          responseBody: {
            data: [{ subTopicId: 456 }],
          },
        },
      };
      axios.get.mockResolvedValue(mockResponse);

      const exists = await apiInstance.checkIfSubtopicExistsInCompletions(
        sessionID,
        subtopicId
      );

      expect(exists).toBe(false);
    });

    it("returns false on API error", async () => {
      const sessionID = "test-session-id";
      const subtopicId = "123";
      axios.get.mockRejectedValue(new Error("Network error"));

      const exists = await apiInstance.checkIfSubtopicExistsInCompletions(
        sessionID,
        subtopicId
      );

      expect(exists).toBe(false);
    });

    it("returns false if response is invalid", async () => {
      const sessionID = "test-session-id";
      const subtopicId = "123";
      const mockResponse = {
        status: 200,
        data: {},
      };
      axios.get.mockResolvedValue(mockResponse);

      const exists = await apiInstance.checkIfSubtopicExistsInCompletions(
        sessionID,
        subtopicId
      );

      expect(exists).toBe(false);
    });
  });

  describe("markSubtopicAsCompleted", () => {
    it("returns early if subtopic already exists", async () => {
      const dispatch = vi.fn();
      const sessionID = "test-session-id";
      const subtopicId = "123";
      const userName = "Test User";
      axios.get.mockResolvedValue({
        status: 200,
        data: {
          responseBody: {
            data: [{ subTopicId: 123 }],
          },
        },
      });

      const result = await apiInstance.markSubtopicAsCompleted(dispatch, {
        sessionID,
        subtopicId,
        userName,
      });

      expect(result).toEqual({ success: true, error: null, exists: true });
      expect(axios.post).not.toHaveBeenCalled();
      expect(markSubtopicAsCompleted).not.toHaveBeenCalled();
      expect(fetchCompletedSubtopics).toHaveBeenCalledWith({
        sessionID: "mock-session-id",
      });
    });

    it("marks subtopic via direct API if it doesn't exist", async () => {
      const dispatch = vi.fn();
      const sessionID = "test-session-id";
      const subtopicId = "123";
      const userName = "Test User";
      axios.get.mockResolvedValue({
        status: 200,
        data: {
          responseBody: {
            data: [{ subTopicId: 456 }],
          },
        },
      });
      axios.post.mockResolvedValue({
        status: 201,
        data: { statusMessage: "Created" },
      });

      const result = await apiInstance.markSubtopicAsCompleted(dispatch, {
        sessionID,
        subtopicId,
        userName,
      });

      expect(result).toEqual({ success: true, error: null, exists: false });
      expect(axios.post).toHaveBeenCalled();
      expect(markSubtopicAsCompleted).not.toHaveBeenCalled();
      expect(fetchCompletedSubtopics).toHaveBeenCalled();
    });

    it("falls back to Redux if direct API fails", async () => {
      const dispatch = vi.fn();
      const sessionID = "test-session-id";
      const subtopicId = "123";
      const userName = "Test User";
      axios.get.mockResolvedValue({
        status: 200,
        data: {
          responseBody: {
            data: [{ subTopicId: 456 }],
          },
        },
      });
      axios.post.mockResolvedValue({
        status: 400,
        data: { responseBody: { message: "Invalid subtopic" } },
      });

      const result = await apiInstance.markSubtopicAsCompleted(dispatch, {
        sessionID,
        subtopicId,
        userName,
      });

      expect(result).toEqual({ success: true, error: null, exists: false });
      expect(axios.post).toHaveBeenCalled();
      expect(markSubtopicAsCompleted).toHaveBeenCalledWith({
        sessionID: "mock-session-id",
        subtopicId,
        userName,
      });
      expect(fetchCompletedSubtopics).toHaveBeenCalled();
    });

    it("handles errors during marking subtopic", async () => {
      const dispatch = vi.fn();
      const sessionID = "test-session-id";
      const subtopicId = "123";
      const userName = "Test User";
      axios.get.mockRejectedValue(new Error("Network error"));

      const result = await apiInstance.markSubtopicAsCompleted(dispatch, {
        sessionID,
        subtopicId,
        userName,
      });

      expect(result).toEqual({
        success: false,
        error: "Network error",
        exists: false,
      });
      expect(axios.post).not.toHaveBeenCalled();
      expect(markSubtopicAsCompleted).not.toHaveBeenCalled();
      expect(fetchCompletedSubtopics).not.toHaveBeenCalled();
    });
  });

  describe("getUserCompletedSubtopics", () => {
    it("returns completed subtopics for valid sessionID", () => {
      const userCompletions = {
        "test-session-id": ["subtopic1", "subtopic2"],
      };
      const result = apiInstance.getUserCompletedSubtopics(
        userCompletions,
        "test-session-id"
      );
      expect(result).toEqual(["subtopic1", "subtopic2"]);
    });

    it("returns empty array if sessionID is missing", () => {
      const userCompletions = {
        "test-session-id": ["subtopic1", "subtopic2"],
      };
      const result = apiInstance.getUserCompletedSubtopics(userCompletions, null);
      expect(result).toEqual([]);
    });

    it("returns empty array if no completions for sessionID", () => {
      const userCompletions = {
        "other-session-id": ["subtopic1"],
      };
      const result = apiInstance.getUserCompletedSubtopics(
        userCompletions,
        "test-session-id"
      );
      expect(result).toEqual([]);
    });

    it("returns empty array if userCompletions is empty", () => {
      const result = apiInstance.getUserCompletedSubtopics(
        {},
        "test-session-id"
      );
      expect(result).toEqual([]);
    });
  });

  describe("initializeUserData", () => {
    it("dispatches actions for valid sessionID", () => {
      const dispatch = vi.fn();
      const sessionID = "test-session-id";
      apiInstance.initializeUserData(dispatch, sessionID);

      expect(dispatch).toHaveBeenCalledWith(setCurrentSessionID(sessionID));
      expect(dispatch).toHaveBeenCalledWith(
        fetchCompletedSubtopics({ sessionID })
      );
    });

    it("does not dispatch actions if sessionID is missing", () => {
      const dispatch = vi.fn();
      apiInstance.initializeUserData(dispatch, null);

      expect(dispatch).not.toHaveBeenCalled();
    });
  });
});