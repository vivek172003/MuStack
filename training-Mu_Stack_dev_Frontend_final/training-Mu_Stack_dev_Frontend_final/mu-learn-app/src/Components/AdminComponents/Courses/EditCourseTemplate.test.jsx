import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useSelector, useDispatch } from "react-redux";
import { toast } from "react-toastify";
import EditCoursePanel from "./EditCourseTemplate";
import {
  fetchCourseDetails,
  fetchTopicDetails,
  fetchTopics,
  removeFromCachedTopicDetails,
  removeFromCourseDetails,
  setAdminCourses,
  setCourses,
} from "../../../redux/courseSlice";

// Mock dependencies
vi.mock("react-redux", () => ({
  useSelector: vi.fn(),
  useDispatch: vi.fn(() => vi.fn()),
}));

vi.mock("react-toastify", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
  ToastContainer: () => <div>ToastContainer</div>,
}));

vi.mock("../../Loader/Loader", () => ({
  default: () => <div>Loading...</div>,
}));

vi.mock("./ConfirmationModal", () => ({
  default: ({ isOpen, message, onConfirm, onCancel }) =>
    isOpen ? (
      <div data-testid="confirmation-modal">
        <p>{message}</p>
        <button onClick={onConfirm}>Confirm</button>
        <button onClick={onCancel}>Cancel</button>
      </div>
    ) : null,
}));

vi.mock("./CourseFormFields", () => ({
  default: ({ formData, setFormData, errors, touched, setTouched }) => (
    <div>
      <input
        data-testid="course-title"
        value={formData.courseTitle}
        onChange={(e) =>
          setFormData({ ...formData, courseTitle: e.target.value })
        }
        onBlur={() => setTouched({ ...touched, courseTitle: true })}
      />
      <input
        data-testid="course-description"
        value={formData.courseDescription}
        onChange={(e) =>
          setFormData({ ...formData, courseDescription: e.target.value })
        }
        onBlur={() => setTouched({ ...touched, courseDescription: true })}
      />
      <input
        data-testid="duration"
        type="number"
        value={formData.duration || ""}
        onChange={(e) =>
          setFormData({ ...formData, duration: e.target.value })
        }
        onBlur={() => setTouched({ ...touched, duration: true })}
      />
      <select
        data-testid="duration-metric"
        value={formData.durationMetric || ""}
        onChange={(e) =>
          setFormData({ ...formData, durationMetric: e.target.value })
        }
        onBlur={() => setTouched({ ...touched, durationMetric: true })}
      >
        <option value="">Select</option>
        <option value="hours">Hours</option>
        <option value="days">Days</option>
      </select>
      {errors.courseTitle && touched.courseTitle && (
        <p data-testid="error-course-title">{errors.courseTitle}</p>
      )}
    </div>
  ),
}));

vi.mock("./CourseIntroSection", () => ({
  default: ({ overview, setOverview, errors }) => (
    <div>
      <input
        data-testid="overview-0"
        value={overview[0]}
        onChange={(e) => setOverview([e.target.value])}
      />
      {errors.overview && <p data-testid="error-overview">{errors.overview}</p>}
    </div>
  ),
}));

vi.mock("./TopicSection", () => ({
  default: ({ topics, setTopics, allTopics, errors, touched, setTouched }) => (
    <div>
      <select
        data-testid="topics"
        onChange={(e) => {
          const selectedTopic = allTopics.find(
            (t) => t.topicID === parseInt(e.target.value)
          );
          if (selectedTopic) {
            setTopics([
              ...topics,
              {
                topicID: selectedTopic.topicID,
                topicName: selectedTopic.topicName,
                isActive: true,
                subtopics: [],
              },
            ]);
          }
          setTouched({ ...touched, topics: true });
        }}
      >
        <option value="">Select Topic</option>
        {allTopics.map((topic) => (
          <option key={topic.topicID} value={topic.topicID}>
            {topic.topicName}
          </option>
        ))}
      </select>
      {errors.topics && touched.topics && (
        <p data-testid="error-topics">{errors.topics}</p>
      )}
    </div>
  ),
}));

vi.mock("./validation", () => ({
  validateForm: vi.fn(),
}));

describe("EditCoursePanel Component", () => {
  const mockDispatch = vi.fn();
  const mockUser = { sessionID: "123" };
  const mockAdminCourses = [
    { courseID: "1", courseName: "Course 1", courseDescription: "Desc 1" },
  ];
  const mockTopics = [
    { topicID: 1, topicName: "Topic 1" },
    { topicID: 2, topicName: "Topic 2" },
  ];
  const mockCourseDetails = {
    courseID: "1",
    courseName: "Course 1",
    courseDescription: "Description",
    isActive: true,
    courseDuration: { duration: 10, metrics: "hours" },
    courseOverview: [
      { heading: "Course Overview", content: ["Overview point"] },
      { heading: "Why to Learn This Course?", content: ["Benefit point"] },
      { heading: "What You Will Learn", content: ["Learning point"] },
    ],
    topics: [{ topicID: 1, topicName: "Topic 1" }],
  };
  const mockTopicDetails = {
    topicID: 1,
    topicName: "Topic 1",
    isActive: true,
    comments: "Comments",
    subtopics: [
      {
        subtopicID: 1,
        subtopicName: "Subtopic 1",
        isActive: true,
        subtopicContent: [
          { heading: "Subtopic Content", content: ["Point"], codeSnippet: [] },
        ],
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    useDispatch.mockReturnValue(mockDispatch);
    useSelector.mockImplementation((selector) =>
      selector({
        courses: { adminCourses: mockAdminCourses },
        auth: { user: mockUser },
      })
    );
    mockDispatch.mockImplementation((action) => {
      if (action.type === fetchTopics.fulfilled.type) {
        return { unwrap: () => Promise.resolve(mockTopics) };
      }
      if (action.type === fetchCourseDetails.fulfilled.type) {
        return { unwrap: () => Promise.resolve(mockCourseDetails) };
      }
      if (action.type === fetchTopicDetails.fulfilled.type) {
        return { unwrap: () => Promise.resolve({ data: mockTopicDetails }) };
      }
      return Promise.resolve();
    });
    global.fetch = vi.fn();
  });

  const renderComponent = (props = {}) => {
    render(
      <EditCoursePanel
        openPanel="edit-course"
        selectedCourse={{ id: "1", name: "Course 1", description: "Desc 1" }}
        {...props}
      />
    );
    return screen.findByText("Edit Course"); // Wait for form to render
  };

  it("renders loading state initially", async () => {
    render(
      <EditCoursePanel openPanel="edit-course" selectedCourse={{ id: "1" }} />
    );
    expect(screen.getByText("Loading...")).toBeInTheDocument();
    await screen.findByText("Edit Course");
  });

  it("renders form and hides panel correctly", async () => {
    await renderComponent();
    expect(screen.getByTestId("course-title")).toBeInTheDocument();
    expect(screen.getByTestId("course-description")).toBeInTheDocument();
    expect(screen.getByTestId("duration")).toBeInTheDocument();
    expect(screen.getByTestId("overview-0")).toBeInTheDocument();
    expect(screen.getByTestId("topics")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /submit/i })).toBeInTheDocument();

    render(
      <EditCoursePanel openPanel="other-panel" selectedCourse={{ id: "1" }} />
    );
    expect(screen.queryByText("Edit Course")).not.toBeInTheDocument();
  });

  it("fetches data on mount", async () => {
    await renderComponent();
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: fetchTopics.pending.type,
        meta: { arg: "123" },
      })
    );
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: fetchCourseDetails.pending.type,
        meta: { arg: { accessToken: "123", courseID: "1" } },
      })
    );
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: fetchTopicDetails.pending.type,
        meta: { arg: { topicId: 1 } },
      })
    );
  });

  it("handles fetch topics error", async () => {
    mockDispatch.mockImplementationOnce(() =>
      Promise.reject(new Error("Failed to fetch topics"))
    );
    await renderComponent();
    expect(toast.error).toHaveBeenCalledWith(
      expect.stringContaining("Error loading topics:"),
      expect.anything()
    );
  });

  it("updates form fields and overview", async () => {
    await renderComponent();
    const inputs = {
      "course-title": "New Title",
      "course-description": "New Desc",
      duration: "20",
      "duration-metric": "days",
      "overview-0": "New Overview",
    };
    for (const [testId, value] of Object.entries(inputs)) {
      const input = screen.getByTestId(testId);
      fireEvent.change(input, { target: { value } });
      if (testId === "duration") {
        expect(input).toHaveValue(20);
      } else {
        expect(input).toHaveValue(value);
      }
    }
  });

  it("adds topic and validates form", async () => {
    const mockValidateForm = require("./validation").validateForm;
    mockValidateForm.mockReturnValue(false);
    await renderComponent();
    const topicSelect = screen.getByTestId("topics");
    fireEvent.change(topicSelect, { target: { value: "2" } });
    expect(topicSelect).toHaveValue("2");

    fireEvent.submit(screen.getByRole("button", { name: /submit/i }));
    expect(mockValidateForm).toHaveBeenCalled();
  });

  it("submits new course successfully", async () => {
    const mockValidateForm = require("./validation").validateForm;
    mockValidateForm.mockReturnValue(true);
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        responseBody: {
          courseID: "2",
          courseName: "New Course",
          courseDescription: "New Desc",
          courseDuration: { duration: 20, metrics: "hours" },
          isActive: true,
          createdBy: "user1",
          createdDate: "2023-10-03",
        },
      }),
    });

    await renderComponent({ selectedCourse: { id: "", name: "", description: "" } });
    fireEvent.change(screen.getByTestId("course-title"), {
      target: { value: "New Course" },
    });
    fireEvent.change(screen.getByTestId("course-description"), {
      target: { value: "New Desc" },
    });
    fireEvent.change(screen.getByTestId("duration"), { target: { value: "20" } });
    fireEvent.change(screen.getByTestId("duration-metric"), {
      target: { value: "hours" },
    });
    fireEvent.change(screen.getByTestId("overview-0"), {
      target: { value: "Overview point" },
    });
    fireEvent.change(screen.getByTestId("topics"), { target: { value: "1" } });
    fireEvent.submit(screen.getByRole("button", { name: /submit/i }));

    expect(global.fetch).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith(
      "Course is successfully Created!",
      expect.any(Object)
    );
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: setAdminCourses.type,
        payload: expect.arrayContaining([
          expect.objectContaining({ courseID: "2" }),
        ]),
      })
    );
    expect(screen.getByTestId("course-title")).toHaveValue("");
  });

  it("submits existing course and handles no changes", async () => {
    const mockValidateForm = require("./validation").validateForm;
    mockValidateForm.mockReturnValue(true);
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        responseBody: {
          courseID: "1",
          courseName: "Updated Course",
          courseDescription: "Updated Desc",
          courseDuration: { duration: 15, metrics: "hours" },
          isActive: true,
        },
      }),
    });

    await renderComponent();
    fireEvent.change(screen.getByTestId("course-title"), {
      target: { value: "Updated Course" },
    });
    fireEvent.submit(screen.getByRole("button", { name: /submit/i }));

    expect(toast.success).toHaveBeenCalledWith(
      "Course is successfully Updated!",
      expect.any(Object)
    );
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: removeFromCourseDetails.type,
        payload: 1,
      })
    );

    // Test no changes
    mockValidateForm.mockReturnValue(true);
    await renderComponent();
    fireEvent.submit(screen.getByRole("button", { name: /submit/i }));
    expect(toast.warning).toHaveBeenCalledWith(
      "There is nothing to change!!",
      expect.any(Object)
    );
  });

  it("handles API error and confirmation modal", async () => {
    const mockValidateForm = require("./validation").validateForm;
    mockValidateForm.mockReturnValue(true);
    global.fetch.mockRejectedValue(new Error("API Error"));

    await renderComponent({ selectedCourse: { id: "" } });
    fireEvent.change(screen.getByTestId("course-title"), {
      target: { value: "New Course" },
    });
    fireEvent.submit(screen.getByRole("button", { name: /submit/i }));

    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining("Failed to create course:"),
      expect.any(String)
    );

    // Simulate modal trigger
    render(
      <EditCoursePanel openPanel="edit-course" selectedCourse={{ id: "1" }} />
    );
    const modal = await screen.findByTestId("confirmation-modal", {
      timeout: 1000,
    });
    fireEvent.click(screen.getByText("Cancel"));
    expect(modal).not.toBeInTheDocument();
  });
});