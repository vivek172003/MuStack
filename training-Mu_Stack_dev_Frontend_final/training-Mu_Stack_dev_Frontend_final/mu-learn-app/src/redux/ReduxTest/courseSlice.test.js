import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { configureStore } from "@reduxjs/toolkit";
import courseReducer, {
  setCourses,
  setTopics,
  setAdminCourses,
  setCourseDetails,
  setSelectedCourse,
  setSelectedTopic,
  setSelectedSubtopic,
  setActiveComponent,
  setEnrollmentStatus,
  resetCourseView,
  clearSubtopicUpdateStatus,
  clearCourses,
  resetAllTopics,
  resetCourseDetails,
  resetCourses,
  clearTopicDetailsCache,
  removeFromCourseDetails,
  removeFromCachedTopicDetails,
  fetchCourses,
  fetchAdminCourses,
  fetchTopics,
  fetchCourseDetails,
  fetchTopicDetails,
  updateSubtopicCompletionStatus,
} from "../../redux/courseSlice";
import axios from "axios";

// Mock axios
vi.mock("axios", () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
  },
}));

// Mock sessionStorage
const mockSessionStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  clear: vi.fn(),
};

Object.defineProperty(window, "sessionStorage", {
  value: mockSessionStorage,
});

// Mock environment variables to match .env
vi.mock("@env", () => ({
  VITE_API_COURSES: "http://localhost:3000/courses",
  VITE_API_TOPICS: "http://localhost:3000/topics",
  VITE_API_COURSE_DETAILS: "http://localhost:3000/course_details",
  VITE_API_SUBTOPIC_DETAILS: "http://localhost:3000/subtopic_details",
  VITE_API_SUBTOPIC_COMPLETED: "http://localhost:3000/subtopic/mark-completed",
}));

// Mock data for testing
const mockCourses = [
  { courseID: 1, courseName: "Course 1", isEnrolled: false },
  { courseID: 2, courseName: "Course 2", isEnrolled: true },
];

const mockAdminCourses = [
  { courseID: 1, courseName: "Course 1", isActive: true },
  { courseID: 2, courseName: "Course 2", isActive: false },
];

const mockTopics = [
  { topicID: 1, topicName: "Topic 1" },
  { topicID: 2, topicName: "Topic 2" },
];

const mockCourseDetails = {
  courseID: 1,
  courseName: "Course 1",
  description: "Test description",
  topics: [
    { topicID: 1, topicName: "Topic 1" },
    { topicID: 2, topicName: "Topic 2" },
  ],
  isEnrolled: false,
};

const mockTopicDetails = {
  topicID: 1,
  topicName: "Topic 1",
  subtopics: [
    { subtopicID: 1, subtopicName: "Subtopic 1", isCompleted: false },
    { subtopicID: 2, subtopicName: "Subtopic 2", isCompleted: true },
  ],
};

// Setup test store
const createTestStore = (preloadedState = {}) => {
  return configureStore({
    reducer: {
      courses: courseReducer,
      auth: {
        user: {
          sessionID: "test-session-id",
        },
      },
    },
    preloadedState,
  });
};

describe("Course Slice", () => {
  let store;

  beforeEach(() => {
    store = createTestStore();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("Reducers", () => {
    it("should handle setCourses", () => {
      store.dispatch(setCourses(mockCourses));
      expect(store.getState().courses.courses).toEqual(mockCourses);
    });

    it("should handle setAdminCourses", () => {
      store.dispatch(setAdminCourses(mockAdminCourses));
      expect(store.getState().courses.adminCourses).toEqual(mockAdminCourses);
    });

    it("should handle setTopics", () => {
      store.dispatch(setTopics(mockTopics));
      expect(store.getState().courses.topics).toEqual(mockTopics);
    });

    it("should handle setCourseDetails", () => {
      store.dispatch(setCourseDetails([mockCourseDetails]));
      expect(store.getState().courses.courseDetails).toEqual([
        mockCourseDetails,
      ]);
    });

    it("should handle resetAllTopics", () => {
      store.dispatch(setTopics(mockTopics));
      store.dispatch(resetAllTopics());
      expect(store.getState().courses.topics).toEqual([]);
      expect(store.getState().courses.loading).toBe(false);
      expect(store.getState().courses.error).toBeNull();
    });

    it("should handle resetCourses", () => {
      store.dispatch(setCourses(mockCourses));
      store.dispatch(resetCourses());
      expect(store.getState().courses.courses).toEqual([]);
      expect(store.getState().courses.loading).toBe(false);
      expect(store.getState().courses.error).toBeNull();
    });

    it("should handle resetCourseDetails", () => {
      store.dispatch(setCourseDetails([mockCourseDetails]));
      store.dispatch(resetCourseDetails());
      expect(store.getState().courses.courseDetails).toEqual([]);
      expect(store.getState().courses.loading).toBe(false);
      expect(store.getState().courses.error).toBeNull();
    });

    it("should handle removeFromCourseDetails", () => {
      store.dispatch(
        setCourseDetails([
          { courseID: 1, courseName: "Course 1" },
          { courseID: 2, courseName: "Course 2" },
        ])
      );
      store.dispatch(removeFromCourseDetails(1));
      expect(store.getState().courses.courseDetails).toEqual([
        { courseID: 2, courseName: "Course 2" },
      ]);
    });

    it("should handle removeFromCachedTopicDetails", () => {
      const storeWithCache = createTestStore({
        courses: {
          cachedTopicDetails: {
            1: mockTopicDetails,
            2: { ...mockTopicDetails, topicID: 2 },
          },
        },
      });

      storeWithCache.dispatch(removeFromCachedTopicDetails("1"));
      const state = storeWithCache.getState().courses;
      expect(state.cachedTopicDetails["1"]).toBeUndefined();
      expect(state.cachedTopicDetails["2"]).toBeDefined();
    });

    it("should handle clearTopicDetailsCache for specific course", () => {
      const storeWithCache = createTestStore({
        courses: {
          cachedTopicDetails: {
            "1-1": mockTopicDetails,
            "2-1": { ...mockTopicDetails, topicID: 2 },
          },
        },
      });

      storeWithCache.dispatch(clearTopicDetailsCache(1));
      const state = storeWithCache.getState().courses;
      expect(state.cachedTopicDetails["1-1"]).toBeUndefined();
      expect(state.cachedTopicDetails["2-1"]).toBeDefined();
    });

    it("should handle resetCourseView", () => {
      store.dispatch(setSelectedTopic({ topicID: 1 }));
      store.dispatch(setSelectedSubtopic({ subtopicID: 1 }));
      store.dispatch(setActiveComponent("SubtopicTemplate"));

      store.dispatch(resetCourseView());

      const state = store.getState().courses;
      expect(state.selectedTopic).toBeNull();
      expect(state.selectedSubtopic).toBeNull();
      expect(state.activeComponent).toBe("IntroTemplate");
      expect(state.topicDetails).toBeNull();
    });

    it("should handle setSelectedCourse", () => {
      const course = { courseID: 1, courseName: "Course 1", isEnrolled: true };
      store.dispatch(setSelectedCourse(course));

      const state = store.getState().courses;
      expect(state.selectedCourse).toEqual(course);
      expect(state.isEnrolled).toBe(true);
      expect(state.selectedTopic).toBeNull();
      expect(state.selectedSubtopic).toBeNull();
      expect(state.activeComponent).toBe("IntroTemplate");
    });

    it("should handle setSelectedTopic with object", () => {
      const topic = { topicID: 1, topicName: "Topic 1" };
      store.dispatch(setSelectedTopic(topic));

      expect(store.getState().courses.selectedTopic).toEqual(topic);
      expect(store.getState().courses.selectedSubtopic).toBeNull();
    });

    it("should handle setSelectedTopic with cached topic details", () => {
      const storeWithCache = createTestStore({
        courses: {
          cachedTopicDetails: {
            1: mockTopicDetails,
          },
        },
      });

      storeWithCache.dispatch(setSelectedTopic({ topicID: 1 }));

      const state = storeWithCache.getState().courses;
      expect(state.selectedTopic).toEqual({ topicID: 1 });
      expect(state.topicDetails).toEqual(mockTopicDetails);
    });

    it("should handle setSelectedSubtopic", () => {
      const subtopic = {
        subtopicID: 1,
        subtopicName: "Subtopic 1",
        isEnrolled: true,
      };
      store.dispatch(setSelectedSubtopic(subtopic));

      const state = store.getState().courses;
      expect(state.selectedSubtopic).toEqual(subtopic);
      expect(state.isEnrolled).toBe(true);
      expect(state.activeComponent).toBe("SubtopicTemplate");
    });

    it("should handle setSelectedSubtopic with null", () => {
      store.dispatch(setSelectedSubtopic(null));
      expect(store.getState().courses.selectedSubtopic).toBeNull();
    });

    it("should handle setActiveComponent", () => {
      store.dispatch(setActiveComponent("TestComponent"));
      expect(store.getState().courses.activeComponent).toBe("TestComponent");
    });

    it("should handle setEnrollmentStatus", () => {
      store.dispatch(
        setCourses([{ courseID: 1, courseName: "Course 1", isEnrolled: false }])
      );
      store.dispatch(
        setCourseDetails([
          { courseID: 1, courseName: "Course 1", isEnrolled: false },
        ])
      );

      store.dispatch(
        setEnrollmentStatus({
          courseID: 1,
          status1: true,
        })
      );

      const state = store.getState().courses;
      expect(state.courses[0].isEnrolled).toBe(true);
      expect(state.courseDetails[0].isEnrolled).toBe(true);
      expect(state.isEnrolled).toBe(true);
    });

    it("should handle clearSubtopicUpdateStatus", () => {
      const storeWithStatus = createTestStore({
        courses: {
          subtopicUpdateSuccess: true,
          subtopicUpdateError: "Some error",
        },
      });

      storeWithStatus.dispatch(clearSubtopicUpdateStatus());

      const state = storeWithStatus.getState().courses;
      expect(state.subtopicUpdateSuccess).toBe(false);
      expect(state.subtopicUpdateError).toBeNull();
    });

    it("should handle clearCourses", () => {
      store.dispatch(setCourses(mockCourses));
      store.dispatch(clearCourses());

      const state = store.getState().courses;
      expect(state.courses).toEqual([]);
      expect(state.error).toBeNull();
    });
  });

  describe("Async Thunks", () => {
    it("should handle fetchCourses success - new courses", async () => {
      axios.get.mockResolvedValueOnce({
        data: { responseBody: mockCourses },
      });

      await store.dispatch(fetchCourses("test-session-id"));

      expect(axios.get).toHaveBeenCalledWith(
        "http://localhost:3000/courses?activeCourses=true",
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer test-session-id",
          },
        }
      );

      const state = store.getState().courses;
      expect(state.courses).toEqual(mockCourses);
      expect(state.loading).toBe(false);
      expect(state.error).toBeNull();
    });

    it("should handle fetchCourses - cached courses", async () => {
      const storeWithCourses = createTestStore({
        courses: {
          courses: mockCourses,
        },
      });

      await storeWithCourses.dispatch(fetchCourses("test-session-id"));

      expect(axios.get).not.toHaveBeenCalled();

      const state = storeWithCourses.getState().courses;
      expect(state.courses).toEqual(mockCourses);
    });

    it("should handle fetchAdminCourses success - new courses", async () => {
      axios.get.mockResolvedValueOnce({
        data: { responseBody: mockAdminCourses },
      });

      await store.dispatch(fetchAdminCourses("test-session-id"));

      expect(axios.get).toHaveBeenCalledWith("http://localhost:3000/courses", {
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer test-session-id",
        },
      });

      const state = store.getState().courses;
      expect(state.adminCourses).toEqual(mockAdminCourses);
      expect(state.loading).toBe(false);
      expect(state.error).toBeNull();
    });

    it("should handle fetchAdminCourses - cached courses", async () => {
      const storeWithAdminCourses = createTestStore({
        courses: {
          adminCourses: mockAdminCourses,
        },
      });

      await storeWithAdminCourses.dispatch(
        fetchAdminCourses("test-session-id")
      );

      expect(axios.get).not.toHaveBeenCalled();

      const state = storeWithAdminCourses.getState().courses;
      expect(state.adminCourses).toEqual(mockAdminCourses);
    });

    it("should handle fetchTopics success - new topics", async () => {
      axios.get.mockResolvedValueOnce({
        data: mockTopics,
      });

      await store.dispatch(fetchTopics("test-session-id"));

      expect(axios.get).toHaveBeenCalledWith("http://localhost:3000/topics", {
        headers: {
          Authorization: "Bearer test-session-id",
        },
      });

      const state = store.getState().courses;
      expect(state.topics).toEqual(mockTopics);
      expect(state.loading).toBe(false);
      expect(state.error).toBeNull();
    });

    it("should handle fetchTopics - cached topics", async () => {
      const storeWithTopics = createTestStore({
        courses: {
          topics: mockTopics,
        },
      });

      await storeWithTopics.dispatch(fetchTopics("test-session-id"));

      expect(axios.get).not.toHaveBeenCalled();

      const state = storeWithTopics.getState().courses;
      expect(state.topics).toEqual(mockTopics);
    });

    it("should handle fetchTopics failure", async () => {
      const errorMessage = "Network Error";
      axios.get.mockRejectedValueOnce(new Error(errorMessage));

      await store.dispatch(fetchTopics("test-session-id"));

      const state = store.getState().courses;
      expect(state.topics).toEqual([]);
      expect(state.loading).toBe(false);
      expect(state.error).toBe(errorMessage);
    });

    it("should handle fetchCourseDetails success - new course", async () => {
      axios.get.mockResolvedValueOnce({
        data: { responseBody: mockCourseDetails },
      });

      await store.dispatch(
        fetchCourseDetails({
          accessToken: "test-session-id",
          courseID: 1,
        })
      );

      expect(axios.get).toHaveBeenCalledWith(
        "http://localhost:3000/course_details",
        {
          params: { courseID: 1 },
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer test-session-id",
          },
        }
      );

      const state = store.getState().courses;
      expect(state.courseDetails).toEqual([mockCourseDetails]);
      expect(state.loading).toBe(false);
      expect(state.error).toBeNull();
    });

    it("should handle fetchCourseDetails - cached course", async () => {
      const storeWithCourseDetails = createTestStore({
        courses: {
          courseDetails: [mockCourseDetails],
        },
      });

      await storeWithCourseDetails.dispatch(
        fetchCourseDetails({
          accessToken: "test-session-id",
          courseID: 1,
        })
      );

      expect(axios.get).not.toHaveBeenCalled();

      const state = storeWithCourseDetails.getState().courses;
      expect(state.courseDetails).toEqual([mockCourseDetails]);
    });
  });

  describe("Complex Scenarios and Edge Cases", () => {
    it("should handle course selection and topic navigation flow", () => {
      const course = {
        courseID: 1,
        courseName: "Test Course",
        isEnrolled: true,
      };
      const topic = { topicID: 1, topicName: "Test Topic" };
      const subtopic = { subtopicID: 1, subtopicName: "Test Subtopic" };

      store.dispatch(setSelectedCourse(course));
      expect(store.getState().courses.selectedCourse).toEqual(course);
      expect(store.getState().courses.activeComponent).toBe("IntroTemplate");

      store.dispatch(setSelectedTopic(topic));
      expect(store.getState().courses.selectedTopic).toEqual(topic);
      expect(store.getState().courses.selectedSubtopic).toBeNull();

      store.dispatch(setSelectedSubtopic(subtopic));
      expect(store.getState().courses.selectedSubtopic).toEqual(subtopic);
      expect(store.getState().courses.activeComponent).toBe("SubtopicTemplate");

      store.dispatch(resetCourseView());
      expect(store.getState().courses.selectedTopic).toBeNull();
      expect(store.getState().courses.selectedSubtopic).toBeNull();
      expect(store.getState().courses.activeComponent).toBe("IntroTemplate");
    });

    it("should handle setSelectedTopic with cached topic details and string ID", () => {
      const storeWithCache = createTestStore({
        courses: {
          cachedTopicDetails: {
            1: mockTopicDetails,
          },
        },
      });

      storeWithCache.dispatch(setSelectedTopic("1"));

      const state = storeWithCache.getState().courses;
      expect(state.selectedTopic).toEqual({ topicID: "1" });
      expect(state.topicDetails).toEqual(mockTopicDetails);
    });
  });
});
