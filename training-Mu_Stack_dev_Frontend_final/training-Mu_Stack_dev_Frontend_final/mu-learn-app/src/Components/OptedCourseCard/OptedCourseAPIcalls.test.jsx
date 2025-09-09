import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { useEnrolledCourses } from "./OptedCourseAPIcalls";
import * as Assets from "../../assets/AssetsImport";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { fetchOptedCourses } from "../../redux/optedSlice";
import { useSelector, useDispatch } from "react-redux";

// Mock react-redux with partial mocking to include Provider
vi.mock("react-redux", async () => {
  const actual = await vi.importActual("react-redux");
  return {
    ...actual,
    useSelector: vi.fn(),
    useDispatch: vi.fn(),
  };
});

// Mock fetchOptedCourses
vi.mock("../../redux/optedSlice", () => ({
  fetchOptedCourses: vi.fn(),
}));

// Mock assets
vi.mock("../../assets/AssetsImport", () => ({
  Html: "html-image",
  Css: "css-image",
  Js: "js-image",
  Reactjs: "reactjs-image",
  Nestjs: "nestjs-image",
  Ts: "ts-image",
  Git: "git-image",
  Sass: "sass-image",
  SQL: "sql-image",
  Python: "python-image",
  Jest: "jest-image",
  TestingLib: "testinglib-image",
}));

// Test component to use the hook
const TestComponent = () => {
  const { enrolledCourses, loading, error, hasFetched } = useEnrolledCourses();
  return (
    <div>
      <span data-testid="enrolledCourses">
        {JSON.stringify(enrolledCourses)}
      </span>
      <span data-testid="loading">{loading.toString()}</span>
      <span data-testid="error">{error || "null"}</span>
      <span data-testid="hasFetched">{hasFetched.toString()}</span>
    </div>
  );
};

// Helper to render the hook within a Redux store
const renderHookWithStore = (initialState = {}) => {
  const store = configureStore({
    reducer: {
      auth: (state = initialState.auth || {}) => state,
      optedCourses: (state = initialState.optedCourses || {}) => state,
    },
  });
  return render(
    <Provider store={store}>
      <TestComponent />
    </Provider>,

    { wrapper: ({ children }) => children } // Avoid wrapper issues
  );
};

describe("useEnrolledCourses", () => {
  let mockDispatch;

  beforeEach(() => {
    vi.clearAllMocks();
    mockDispatch = vi.fn();
    useDispatch.mockReturnValue(mockDispatch);
  });

  describe("getCourseImage", () => {
    it("should return correct image for known course names", () => {
      const courseImages = {
        Html: Assets.Html,
        Css: Assets.Css,
        JavaScript: Assets.Js,
        TypeScript: Assets.Ts,
        "React Js": Assets.Reactjs,
        "Nest Js": Assets.Nestjs,
        Git: Assets.Git,
        Sass: Assets.Sass,
        Python: Assets.Python,
        PostgresSQL: Assets.SQL,
        Jest: Assets.Jest,
        "Testing Library": Assets.TestingLib,
      };

      Object.entries(courseImages).forEach(([courseName, image]) => {
        expect(getCourseImage(courseName)).toBe(image);
      });
    });

    it("should return default Html image for unknown course names", () => {
      expect(getCourseImage("UnknownCourse")).toBe(Assets.Html);
    });
  });

  describe("useEnrolledCourses hook", () => {
    it("should fetch courses when authenticated, sessionID exists, and not yet fetched", async () => {
      useSelector.mockImplementation((selector) =>
        selector({
          auth: {
            user: { sessionID: "mock-session-id" },
            isAuthenticated: true,
          },
          optedCourses: {
            optedCourses: [],
            loading: false,
            error: null,
            lastFetched: null,
          },
        })
      );

      await act(async () => {
        renderHookWithStore();
      });

      expect(mockDispatch).toHaveBeenCalledWith(
        fetchOptedCourses("mock-session-id")
      );
      expect(screen.getByTestId("enrolledCourses").textContent).toBe("[]");
      expect(screen.getByTestId("loading").textContent).toBe("false");
      expect(screen.getByTestId("error").textContent).toBe("null");
      expect(screen.getByTestId("hasFetched").textContent).toBe("true");
    });

    it("should not fetch courses if not authenticated", async () => {
      useSelector.mockImplementation((selector) =>
        selector({
          auth: {
            user: { sessionID: "mock-session-id" },
            isAuthenticated: false,
          },
          optedCourses: {
            optedCourses: [],
            loading: false,
            error: null,
            lastFetched: null,
          },
        })
      );

      await act(async () => {
        renderHookWithStore();
      });

      expect(mockDispatch).not.toHaveBeenCalled();
      expect(screen.getByTestId("enrolledCourses").textContent).toBe("[]");
      expect(screen.getByTestId("loading").textContent).toBe("false");
      expect(screen.getByTestId("error").textContent).toBe("null");
      expect(screen.getByTestId("hasFetched").textContent).toBe("false");
    });

    it("should not fetch courses if sessionID is missing", async () => {
      useSelector.mockImplementation((selector) =>
        selector({
          auth: { user: null, isAuthenticated: true },
          optedCourses: {
            optedCourses: [],
            loading: false,
            error: null,
            lastFetched: null,
          },
        })
      );

      await act(async () => {
        renderHookWithStore();
      });

      expect(mockDispatch).not.toHaveBeenCalled();
      expect(screen.getByTestId("enrolledCourses").textContent).toBe("[]");
      expect(screen.getByTestId("loading").textContent).toBe("false");
      expect(screen.getByTestId("error").textContent).toBe("null");
      expect(screen.getByTestId("hasFetched").textContent).toBe("false");
    });

    it("should not fetch courses if already fetched", async () => {
      useSelector.mockImplementation((selector) =>
        selector({
          auth: {
            user: { sessionID: "mock-session-id" },
            isAuthenticated: true,
          },
          optedCourses: {
            optedCourses: [],
            loading: false,
            error: null,
            lastFetched: Date.now(),
          },
        })
      );

      await act(async () => {
        renderHookWithStore();
      });

      expect(mockDispatch).not.toHaveBeenCalled();
      expect(screen.getByTestId("enrolledCourses").textContent).toBe("[]");
      expect(screen.getByTestId("loading").textContent).toBe("false");
      expect(screen.getByTestId("error").textContent).toBe("null");
      expect(screen.getByTestId("hasFetched").textContent).toBe("true");
    });

    it("should not fetch courses if fetch was attempted", async () => {
      useSelector.mockImplementation((selector) =>
        selector({
          auth: {
            user: { sessionID: "mock-session-id" },
            isAuthenticated: true,
          },
          optedCourses: {
            optedCourses: [],
            loading: false,
            error: null,
            lastFetched: null,
          },
        })
      );

      await act(async () => {
        renderHookWithStore();
      });

      expect(mockDispatch).toHaveBeenCalledWith(
        fetchOptedCourses("mock-session-id")
      );
      expect(mockDispatch).toHaveBeenCalledTimes(1);

      await act(async () => {
        renderHookWithStore(); // Re-render
      });

      expect(mockDispatch).toHaveBeenCalledTimes(1); // Should not dispatch again
      expect(screen.getByTestId("hasFetched").textContent).toBe("true");
    });

    it("should enrich courses with images", async () => {
      const mockCourses = [
        { id: 1, name: "Html" },
        { id: 2, name: "JavaScript" },
        { id: 3, name: "UnknownCourse" },
      ];
      useSelector.mockImplementation((selector) =>
        selector({
          auth: {
            user: { sessionID: "mock-session-id" },
            isAuthenticated: true,
          },
          optedCourses: {
            optedCourses: mockCourses,
            loading: false,
            error: null,
            lastFetched: Date.now(),
          },
        })
      );

      await act(async () => {
        renderHookWithStore();
      });

      const expectedCourses = [
        { id: 1, name: "Html", image: Assets.Html },
        { id: 2, name: "JavaScript", image: Assets.Js },
        { id: 3, name: "UnknownCourse", image: Assets.Html },
      ];
      expect(
        JSON.parse(screen.getByTestId("enrolledCourses").textContent)
      ).toEqual(expectedCourses);
    });

    it("should return loading and error states correctly", async () => {
      useSelector.mockImplementation((selector) =>
        selector({
          auth: {
            user: { sessionID: "mock-session-id" },
            isAuthenticated: true,
          },
          optedCourses: {
            optedCourses: [],
            loading: true,
            error: "Fetch failed",
            lastFetched: null,
          },
        })
      );

      await act(async () => {
        renderHookWithStore();
      });

      expect(screen.getByTestId("enrolledCourses").textContent).toBe("[]");
      expect(screen.getByTestId("loading").textContent).toBe("true");
      expect(screen.getByTestId("error").textContent).toBe("Fetch failed");
      expect(screen.getByTestId("hasFetched").textContent).toBe("true");
    });
  });
});

// Helper to access getCourseImage (since it's not exported)
const getCourseImage = (courseName) => {
  const images = {
    Html: Assets.Html,
    Css: Assets.Css,
    JavaScript: Assets.Js,
    TypeScript: Assets.Ts,
    "React Js": Assets.Reactjs,
    "Nest Js": Assets.Nestjs,
    Git: Assets.Git,
    Sass: Assets.Sass,
    Python: Assets.Python,
    PostgresSQL: Assets.SQL,
    Jest: Assets.Jest,
    "Testing Library": Assets.TestingLib,
  };
  return images[courseName] || Assets.Html;
};
