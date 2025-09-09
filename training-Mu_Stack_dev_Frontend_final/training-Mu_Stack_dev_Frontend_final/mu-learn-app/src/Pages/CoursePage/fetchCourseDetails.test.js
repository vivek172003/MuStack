import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";
import { fetchCourseDetails } from "./CoursePageAPIcalls"; // Update with correct path

// Mock axios
vi.mock("axios");

// Mock import.meta.env
vi.mock("import.meta.env", () => ({
  VITE_API_COURSES: "http://localhost:3000/courses",
}));

describe("fetchCourseDetails", () => {
  const sessionId = "test-session-id";
  const mockResponseData = {
    responseBody: [
      {
        courseID: "1",
        courseName: "JavaScript",
        courseDescription: "Learn JavaScript fundamentals",
      },
    ],
  };

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("successfully fetches course details", async () => {
    // Configure axios mock
    axios.get.mockResolvedValueOnce({
      data: mockResponseData,
    });

    // Call the function
    const result = await fetchCourseDetails(sessionId);

    // Verify axios was called with correct parameters
    expect(axios.get).toHaveBeenCalledWith("http://localhost:3000/courses", {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionId}`,
      },
    });

    // Verify the response
    expect(result).toEqual(mockResponseData.responseBody);
  });

  it("throws an error when API call fails", async () => {
    // Configure axios mock to reject
    const errorMessage = "Network Error";
    axios.get.mockRejectedValueOnce(new Error(errorMessage));

    // Spy on console.error
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    // Check if the function throws error
    await expect(fetchCourseDetails(sessionId)).rejects.toThrow();

    // Verify error was logged
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      "Error fetching courses:",
      expect.any(Error)
    );

    // Restore console.error
    consoleErrorSpy.mockRestore();
  });

  it("passes through any error from the API", async () => {
    // Create a specific error to test error propagation
    const apiError = new Error("API server error");
    apiError.response = {
      status: 500,
      data: { message: "Internal server error" },
    };

    // Configure axios mock to reject with the specific error
    axios.get.mockRejectedValueOnce(apiError);

    // Spy on console.error
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    // Expect the function to throw the same error
    await expect(fetchCourseDetails(sessionId)).rejects.toEqual(apiError);

    // Verify error was logged with the specific error
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      "Error fetching courses:",
      apiError
    );

    // Restore console.error
    consoleErrorSpy.mockRestore();
  });

  it("handles empty response data correctly", async () => {
    // Configure axios mock with empty response body
    axios.get.mockResolvedValueOnce({
      data: { responseBody: [] },
    });

    // Call the function
    const result = await fetchCourseDetails(sessionId);

    // Verify the response is empty array
    expect(result).toEqual([]);
  });

  it("handles undefined session ID", async () => {
    // Call with undefined session ID
    const undefinedSessionId = undefined;

    // Configure axios mock
    axios.get.mockResolvedValueOnce({
      data: mockResponseData,
    });

    // Call the function
    await fetchCourseDetails(undefinedSessionId);

    // Verify axios was called with correct parameters (undefined becomes "Bearer undefined")
    expect(axios.get).toHaveBeenCalledWith("http://localhost:3000/courses", {
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer undefined",
      },
    });
  });
});
