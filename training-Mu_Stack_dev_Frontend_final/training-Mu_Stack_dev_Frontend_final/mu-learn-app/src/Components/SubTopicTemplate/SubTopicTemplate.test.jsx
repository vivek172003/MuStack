import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { Provider } from "react-redux";
import configureStore from "redux-mock-store";
import SubtopicTemplate from "./SubTopicTemplate";
import {
  fetchTopicDetails,
  updateSubtopicCompletionStatus,
  clearSubtopicUpdateStatus,
} from "../../redux/courseSlice";

// Mock react-syntax-highlighter
vi.mock("react-syntax-highlighter", () => ({
  Prism: ({ children, language }) => (
    <pre data-testid="code-snippet" data-language={language}>
      {children}
    </pre>
  ),
}));

// Create mock store
const mockStore = configureStore([]);

describe("SubtopicTemplate", () => {
  let store;

  const initialState = {
    courses: {
      selectedSubtopic: null,
      selectedCourse: null,
      selectedTopic: null,
      isEnrolled: false,
      topicDetails: null,
      topicDetailsLoading: false,
      topicDetailsError: null,
      subtopicUpdateLoading: false,
      subtopicUpdateError: null,
      subtopicUpdateSuccess: false,
    },
  };

  beforeEach(() => {
    store = mockStore(initialState);

    // Mock sessionStorage
    const mockSessionStorage = {
      getItem: vi.fn().mockReturnValue(
        JSON.stringify({
          functions: [{ functionID: 35, name: "MarkAsCompleted" }],
        })
      ),
      setItem: vi.fn(),
      clear: vi.fn(),
    };
    Object.defineProperty(window, "sessionStorage", {
      value: mockSessionStorage,
      writable: true,
    });

    // Mock Redux actions
    vi.mock("../../redux/courseSlice", () => ({
      fetchTopicDetails: vi.fn(() => ({ unwrap: vi.fn(() => Promise.resolve()) })),
      updateSubtopicCompletionStatus: vi.fn(() => ({
        unwrap: vi.fn(() => Promise.resolve()),
      })),
      clearSubtopicUpdateStatus: vi.fn(() => ({ type: "clearSubtopicUpdateStatus" })),
    }));

    // Reset mocks
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("renders loading state", () => {
    store = mockStore({
      courses: { ...initialState.courses, topicDetailsLoading: true },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    expect(screen.getByText("Loading Subtopic Content...")).toBeInTheDocument();
    expect(screen.getByText("Please wait while we fetch the content.")).toBeInTheDocument();
  });

  it("renders error state", () => {
    store = mockStore({
      courses: {
        ...initialState.courses,
        topicDetailsError: "Failed to fetch content",
      },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    expect(screen.getByText("Error Loading Content")).toBeInTheDocument();
    expect(screen.getByText("Failed to fetch content")).toBeInTheDocument();
    expect(screen.getByText("Retry")).toBeInTheDocument();
  });

  it("retries fetching content on retry button click", () => {
    store = mockStore({
      courses: {
        ...initialState.courses,
        topicDetailsError: "Failed to fetch content",
        selectedCourse: { courseID: "1" },
        selectedTopic: { topicID: "2" },
      },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    fireEvent.click(screen.getByText("Retry"));
    expect(fetchTopicDetails).toHaveBeenCalledWith({
      courseId: "1",
      topicId: "2",
    });
  });

  it("renders no content state when no subtopic selected", () => {
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    expect(screen.getByText("No Content Available")).toBeInTheDocument();
    expect(screen.getByText("Please select a subtopic to view its content.")).toBeInTheDocument();
  });

  it("renders no content state when subtopic has no content", () => {
    store = mockStore({
      courses: {
        ...initialState.courses,
        selectedSubtopic: { subtopicID: "123" },
      },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    expect(screen.getByText("No Content Available")).toBeInTheDocument();
    expect(screen.getByText("This subtopic doesn't have any content yet.")).toBeInTheDocument();
    expect(screen.getByText("Selected Subtopic ID: 123")).toBeInTheDocument();
  });

  it("renders subtopic content with heading and list", () => {
    store = mockStore({
      courses: {
        ...initialState.courses,
        selectedSubtopic: {
          subtopicID: "123",
          subtopicContent: [
            {
              heading: "Introduction to React",
              content: ["Learn JSX", "Understand components"],
            },
          ],
        },
        selectedCourse: { courseID: "1", courseName: "React" },
        topicDetails: {
          responseBody: {
            subtopics: [
              { subtopicID: "123", isCompleted: false },
            ],
          },
        },
        isEnrolled: true,
      },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    expect(screen.getByText(/Introduction to React/i)).toBeInTheDocument();
    expect(screen.getByText("Learn JSX")).toBeInTheDocument();
    expect(screen.getByText("Understand components")).toBeInTheDocument();
    expect(screen.getByText("Topic Progress")).toBeInTheDocument();
    expect(screen.getByText("0%")).toBeInTheDocument();
  });

  it("highlights course name in heading", () => {
    store = mockStore({
      courses: {
        ...initialState.courses,
        selectedSubtopic: {
          subtopicID: "123",
          subtopicContent: [
            {
              heading: "Learn React Fundamentals",
              content: ["JSX syntax"],
            },
          ],
        },
        selectedCourse: { courseID: "1", courseName: "React" },
        topicDetails: { responseBody: { subtopics: [] } },
      },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    const courseName = screen.getByText("React");
    expect(courseName).toHaveClass("text-purple-600 font-bold");
  });

  it("renders code snippet", () => {
    store = mockStore({
      courses: {
        ...initialState.courses,
        selectedSubtopic: {
          subtopicID: "123",
          subtopicContent: [
            {
              heading: "Code Example",
              codeSnippet: ["const App = () => <div>Hello</div>;"],
              language: "javascript",
            },
          ],
        },
        topicDetails: { responseBody: { subtopics: [] } },
      },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    const codeSnippet = screen.getByTestId("code-snippet");
    expect(codeSnippet).toHaveTextContent("const App = () => <div>Hello</div>;");
    expect(codeSnippet).toHaveAttribute("data-language", "javascript");
  });

  it("handles mark complete button states", () => {
    store = mockStore({
      courses: {
        ...initialState.courses,
        selectedSubtopic: { subtopicID: "123" },
        selectedCourse: { courseID: "1" },
        selectedTopic: { topicID: "2" },
        isEnrolled: true,
        topicDetails: {
          responseBody: {
            subtopics: [{ subtopicID: "123", isCompleted: false }],
          },
        },
      },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    const button = screen.getByText("Mark Complete");
    expect(button).toHaveClass("bg-blue-500");
    expect(button).not.toBeDisabled();
  });

  it("disables button when subtopic is completed", () => {
    store = mockStore({
      courses: {
        ...initialState.courses,
        selectedSubtopic: { subtopicID: "123" },
        isEnrolled: true,
        topicDetails: {
          responseBody: {
            subtopics: [{ subtopicID: "123", isCompleted: true }],
          },
        },
      },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    const button = screen.getByText("Completed ✓");
    expect(button).toHaveClass("bg-green-500");
    expect(button).toBeDisabled();
  });

  it("disables button when not enrolled", () => {
    store = mockStore({
      courses: {
        ...initialState.courses,
        selectedSubtopic: { subtopicID: "123" },
        isEnrolled: false,
        topicDetails: {
          responseBody: {
            subtopics: [{ subtopicID: "123", isCompleted: false }],
          },
        },
      },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    const button = screen.getByText("Enroll to Mark Complete");
    expect(button).toHaveClass("bg-gray-400");
    expect(button).toBeDisabled();
    expect(screen.getByText("You need to enroll in this course to track your progress.")).toBeInTheDocument();
  });

  it("disables button during update", () => {
    store = mockStore({
      courses: {
        ...initialState.courses,
        selectedSubtopic: { subtopicID: "123" },
        isEnrolled: true,
        subtopicUpdateLoading: true,
        topicDetails: {
          responseBody: {
            subtopics: [{ subtopicID: "123", isCompleted: false }],
          },
        },
      },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    const button = screen.getByText("Processing...");
    expect(button).toHaveClass("bg-blue-400");
    expect(button).toBeDisabled();
  });

  it("marks subtopic as completed on button click", async () => {
    store = mockStore({
      courses: {
        ...initialState.courses,
        selectedSubtopic: { subtopicID: "123" },
        isEnrolled: true,
        topicDetails: {
          responseBody: {
            subtopics: [{ subtopicID: "123", isCompleted: false }],
          },
        },
      },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    fireEvent.click(screen.getByText("Mark Complete"));
    await waitFor(() => {
      expect(updateSubtopicCompletionStatus).toHaveBeenCalledWith({
        subtopicId: "123",
      });
      expect(clearSubtopicUpdateStatus).toHaveBeenCalled();
    });
  });

  it("shows error on update failure", () => {
    store = mockStore({
      courses: {
        ...initialState.courses,
        selectedSubtopic: { subtopicID: "123" },
        isEnrolled: true,
        subtopicUpdateError: "Failed to update subtopic",
        topicDetails: {
          responseBody: {
            subtopics: [{ subtopicID: "123", isCompleted: false }],
          },
        },
      },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    expect(screen.getByText("Failed to update subtopic")).toBeInTheDocument();
  });

  it("calculates progress correctly", () => {
    store = mockStore({
      courses: {
        ...initialState.courses,
        selectedSubtopic: { subtopicID: "123" },
        topicDetails: {
          responseBody: {
            subtopics: [
              { subtopicID: "123", isCompleted: true },
              { subtopicID: "124", isCompleted: false },
            ],
          },
        },
      },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText("1 of 2 subtopics completed")).toBeInTheDocument();
  });

  it("handles highlightHTMLTags with various inputs", () => {
    store = mockStore({
      courses: {
        ...initialState.courses,
        selectedSubtopic: {
          subtopicID: "123",
          subtopicContent: [
            {
              heading: "Test",
              content: [
                "<div>Hello</div>",
                '"quoted string"',
                "`backtick code`",
                "{curly braces}",
              ],
            },
          ],
        },
        topicDetails: { responseBody: { subtopics: [] } },
      },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    expect(screen.getByText("<div>")).toHaveClass("text-red-400");
    expect(screen.getByText('"quoted string"')).toHaveClass("text-blue-400");
    expect(screen.getByText("`backtick code`")).toHaveClass("text-green-400");
    expect(screen.getByText("{curly braces}")).toHaveClass("text-yellow-400");
  });

  it("handles long input in highlightHTMLTags", () => {
    const longString = "a".repeat(10001);
    store = mockStore({
      courses: {
        ...initialState.courses,
        selectedSubtopic: {
          subtopicID: "123",
          subtopicContent: [{ heading: "Test", content: [longString] }],
        },
        topicDetails: { responseBody: { subtopics: [] } },
      },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    expect(screen.getByText("Input too long")).toBeInTheDocument();
  });

  it("does not render button if no MarkAsCompleted access", () => {
    window.sessionStorage.getItem.mockReturnValueOnce(
      JSON.stringify({ functions: [{ functionID: 99, name: "Other" }] })
    );
    store = mockStore({
      courses: {
        ...initialState.courses,
        selectedSubtopic: { subtopicID: "123" },
        isEnrolled: true,
        topicDetails: {
          responseBody: {
            subtopics: [{ subtopicID: "123", isCompleted: false }],
          },
        },
      },
    });
    render(
      <Provider store={store}>
        <SubtopicTemplate />
      </Provider>
    );

    expect(screen.queryByText("Mark Complete")).not.toBeInTheDocument();
  });
});