import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import configureStore from "redux-mock-store";
import CoursePage from "./CoursePage";
import { resetCourseView, fetchCourses } from "../../redux/courseSlice";
import React from "react";

// Mock the necessary dependencies
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  };
});

vi.mock("../../redux/courseSlice", () => ({
  resetCourseView: vi.fn(),
  fetchCourses: vi.fn(),
}));

vi.mock("../../Components", () => ({
  Loader: () => <div data-testid="loader">Loading...</div>,
}));

vi.mock("../../assets/AssetsImport.js", () => ({
  Html: "html-image.png",
  Css: "css-image.png",
  Js: "js-image.png",
  Reactjs: "react-image.png",
  Nestjs: "nestjs-image.png",
  Ts: "ts-image.png",
  Git: "git-image.png",
  Sass: "sass-image.png",
  SQL: "sql-image.png",
  Python: "python-image.png",
  Jest: "jest-image.png",
  TestingLib: "testinglib-image.png",
  FaStar: () => <span data-testid="star-icon">★</span>,
  Search: () => <span data-testid="search-icon">🔍</span>,
  ChevronRight: () => <span data-testid="chevron-icon">›</span>,
}));

const mockStore = configureStore();

describe("CoursePage Component", () => {
  let store;
  const mockCourses = [
    {
      courseID: "1",
      courseName: "JavaScript",
      courseDescription: "Learn JavaScript basics",
      isEnrolled: true,
      avgCourseRating: "4.5",
      createdBy: "Instructor 1",
      createdDate: "2023-01-01",
      courseDuration: "8 weeks",
      ratingScale: 5,
    },
    {
      courseID: "2",
      courseName: "React Js",
      courseDescription: "Advanced React concepts",
      isEnrolled: false,
      avgCourseRating: "4.2",
      createdBy: "Instructor 2",
      createdDate: "2023-02-01",
      courseDuration: "6 weeks",
      ratingScale: 5,
    },
    {
      courseID: "3",
      courseName: "TypeScript",
      courseDescription: "TypeScript for beginners",
      isEnrolled: false,
      avgCourseRating: "0.0",
      createdBy: "Instructor 3",
      createdDate: "2023-03-01",
      courseDuration: "4 weeks",
      ratingScale: 5,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    store = mockStore({
      auth: {
        user: {
          sessionID: "test-session-id",
        },
      },
      course: {
        courses: [],
        loading: false,
        error: null,
      },
    });

    fetchCourses.mockReturnValue(() => Promise.resolve(mockCourses));
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("should render CoursePage component with title", async () => {
    render(
      <Provider store={store}>
        <MemoryRouter>
          <CoursePage />
        </MemoryRouter>
      </Provider>
    );
    expect(screen.getByText("COURSES")).toBeInTheDocument();
  });

  it("should display loader when loading", () => {
    store = mockStore({
      auth: {
        user: {
          sessionID: "test-session-id",
        },
      },
      course: {
        courses: [],
        loading: true,
        error: null,
      },
    });

    render(
      <Provider store={store}>
        <MemoryRouter>
          <CoursePage />
        </MemoryRouter>
      </Provider>
    );

    expect(screen.getByTestId("loader")).toBeInTheDocument();
  });

  it("should fetch and display courses after loading", async () => {
    store.dispatch = vi.fn().mockImplementation(() => {
      return Promise.resolve(mockCourses);
    });

    render(
      <Provider store={store}>
        <MemoryRouter>
          <CoursePage />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(fetchCourses).toHaveBeenCalledWith("test-session-id");
    });
  });

  it("should display course cards with correct information", async () => {
    fetchCourses.mockImplementation(() => () => Promise.resolve(mockCourses));
    store.dispatch = vi.fn().mockReturnValue({
      unwrap: () => Promise.resolve(mockCourses),
    });

    store = mockStore({
      auth: {
        user: {
          sessionID: "test-session-id",
        },
      },
      course: {
        courses: mockCourses,
        loading: false,
        error: null,
      },
    });

    const { container } = render(
      <Provider store={store}>
        <MemoryRouter>
          <CoursePage />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      const docText = container.textContent;
      expect(docText).toContain("JavaScript");
      expect(docText).toContain("React Js");
      expect(docText).toContain("TypeScript");
      expect(docText).toContain("Learn JavaScript basics");
      expect(docText).toContain("Advanced React concepts");
      expect(docText).toContain("TypeScript for beginners");
    });

    const docText = container.textContent;
    expect(docText).toContain("Enrolled");
    expect(docText).toContain("4.5");
    expect(docText).toContain("4.2");
    expect(docText).toContain("No ratings");
  });

  it("should filter courses when searching", async () => {
    store = mockStore({
      auth: {
        user: {
          sessionID: "test-session-id",
        },
      },
      course: {
        courses: mockCourses,
        loading: false,
        error: null,
      },
    });

    const { container } = render(
      <Provider store={store}>
        <MemoryRouter>
          <CoursePage />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      const docText = container.textContent;
      expect(docText).toContain("JavaScript");
      expect(docText).toContain("React Js");
      expect(docText).toContain("TypeScript");
    });

    const inputs = container.querySelectorAll("input");
    let searchInput;

    for (const input of inputs) {
      if (
        input.getAttribute("type") === "search" ||
        input.getAttribute("placeholder")?.toLowerCase().includes("search")
      ) {
        searchInput = input;
        break;
      }
    }

    if (!searchInput && inputs.length > 0) {
      searchInput = inputs[0];
    }

    expect(searchInput).toBeTruthy();

    fireEvent.change(searchInput, { target: { value: "React" } });

    await waitFor(() => {
      const updatedText = container.textContent;
      expect(updatedText).toContain("React Js");
      expect(updatedText).not.toContain("JavaScript");
      expect(updatedText).not.toContain("TypeScript");
    });

    fireEvent.change(searchInput, { target: { value: "NONEXISTENT" } });

    await waitFor(() => {
      const updatedText = container.textContent;
      expect(updatedText).not.toContain("React Js");
      expect(updatedText).not.toContain("JavaScript");
      expect(updatedText).not.toContain("TypeScript");
      expect(updatedText).toContain("No courses found matching NONEXISTENT");
    });
  });

  it("should dispatch resetCourseView when clicking on a course", async () => {
    store = mockStore({
      auth: {
        user: {
          sessionID: "test-session-id",
        },
      },
      course: {
        courses: mockCourses,
        loading: false,
        error: null,
      },
    });

    const { container } = render(
      <Provider store={store}>
        <MemoryRouter>
          <CoursePage />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      const docText = container.textContent;
      expect(docText).toContain("JavaScript");
    });

    const allClickables = container.querySelectorAll("button, a, [role='button']");
    const exploreButton = Array.from(allClickables).find(
      (el) =>
        el.textContent.toLowerCase().includes("explore") &&
        !el.textContent.toLowerCase().includes("search")
    );

    expect(exploreButton).toBeTruthy();
    fireEvent.click(exploreButton);
    expect(resetCourseView).toHaveBeenCalled();
  });

  it("should handle error when fetching courses fails", async () => {
    const originalConsoleError = console.error;
    console.error = vi.fn();

    store.dispatch = vi.fn().mockReturnValue({
      unwrap: () => Promise.reject(new Error("Failed to fetch courses")),
    });

    render(
      <Provider store={store}>
        <MemoryRouter>
          <CoursePage />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(console.error).toHaveBeenCalledWith(
        "Error loading courses:",
        expect.any(Error)
      );
    });

    console.error = originalConsoleError;
  });

  it("should display placeholder image for courses without matching image", async () => {
    const coursesWithExtra = [
      ...mockCourses,
      {
        courseID: "4",
        courseName: "NonExistentCourseName",
        courseDescription: "Course with no matching image",
        isEnrolled: false,
        avgCourseRating: "3.5",
        createdBy: "Instructor 4",
        createdDate: "2023-04-01",
        courseDuration: "5 weeks",
        ratingScale: 5,
      },
    ];

    store = mockStore({
      auth: {
        user: {
          sessionID: "test-session-id",
        },
      },
      course: {
        courses: coursesWithExtra,
        loading: false,
        error: null,
      },
    });

    const { container } = render(
      <Provider store={store}>
        <MemoryRouter>
          <CoursePage />
        </MemoryRouter>
      </Provider>
    );

    await waitFor(() => {
      expect(container.textContent).toContain("NonExistentCourseName");
      expect(container.textContent).toContain("Course with no matching image");
    });

    // Optionally you can test if an <img> uses a placeholder source like "default.png"
    const images = container.querySelectorAll("img");
    const hasPlaceholderImage = Array.from(images).some((img) =>
      img.getAttribute("src")?.includes("default")
    );
    expect(hasPlaceholderImage).toBe(true);
  });
});
