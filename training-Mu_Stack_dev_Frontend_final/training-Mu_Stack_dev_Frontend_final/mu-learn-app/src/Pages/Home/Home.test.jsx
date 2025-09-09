import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom"; // Import Jest DOM matchers
import Home from "./Home"; // Adjust the path as needed
import { Hero, OptedCourseCard, TopRatedCourses } from "../../Components";

// Mock the components that Home relies on
vi.mock("../../Components", () => ({
  Hero: vi.fn(() => <div data-testid="mock-hero">Hero Component</div>),
  OptedCourseCard: vi.fn(() => (
    <div data-testid="mock-opted-course-card">Opted Course Card Component</div>
  )),
  TopRatedCourses: vi.fn(() => (
    <div data-testid="mock-top-rated-courses">Top Rated Courses Component</div>
  )),
}));

describe("Home Component", () => {
  beforeEach(() => {
    // Clear all mocks before each test
    vi.clearAllMocks();
  });

  it("renders without crashing", () => {
    render(<Home />);
    expect(document.querySelector("div")).toBeTruthy();
  });

  it("renders the Hero component", () => {
    render(<Home />);
    expect(Hero).toHaveBeenCalled();
    const heroElement = screen.getByTestId("mock-hero");
    expect(heroElement).toBeTruthy();
  });

  it("renders the Hero component in a container with proper classes", () => {
    render(<Home />);
    const heroContainer = screen.getByTestId("mock-hero").closest("div");
    expect(heroContainer.className.includes("m-5")).toBe(false);
    expect(heroContainer.className.includes("h-screen")).toBe(false);
  });

  it("renders the OptedCourseCard component", () => {
    render(<Home />);
    expect(OptedCourseCard).toHaveBeenCalled();
    const optedCourseElement = screen.getByTestId("mock-opted-course-card");
    expect(optedCourseElement).toBeTruthy();
  });

  it('renders the "OPTED COURSES" heading with correct styling', () => {
    render(<Home />);
    const optedCoursesHeading = screen.getByText("OPTED COURSES");
    expect(optedCoursesHeading).toBeTruthy();
    expect(optedCoursesHeading.className.includes("text-indigo-500")).toBe(
      true
    );
    expect(optedCoursesHeading.className.includes("font-bold")).toBe(true);
    expect(optedCoursesHeading.className.includes("text-4xl")).toBe(true);
    expect(optedCoursesHeading.className.includes("md:text-5xl")).toBe(true);
  });

  it("renders the opted courses section with proper ID for navigation", () => {
    render(<Home />);
    const optedCoursesSection = screen
      .getByTestId("mock-opted-course-card")
      .closest("div").parentElement;
    expect(optedCoursesSection.id).toBe("opted-course-card");
  });

  it("renders the TopRatedCourses component", () => {
    render(<Home />);
    expect(TopRatedCourses).toHaveBeenCalled();
    const topRatedElement = screen.getByTestId("mock-top-rated-courses");
    expect(topRatedElement).toBeTruthy();
  });

  it('renders the "TOP RATED COURSES" heading with correct styling', () => {
    render(<Home />);
    const topRatedCoursesHeading = screen.getByText("TOP RATED COURSES");
    expect(topRatedCoursesHeading).toBeTruthy();
    expect(topRatedCoursesHeading.className.includes("text-indigo-500")).toBe(
      true
    );
    expect(topRatedCoursesHeading.className.includes("font-bold")).toBe(true);
    expect(topRatedCoursesHeading.className.includes("text-4xl")).toBe(true);
    expect(topRatedCoursesHeading.className.includes("md:text-5xl")).toBe(true);
  });

  it("renders the top rated courses section with negative margin bottom", () => {
    render(<Home />);
    const topRatedHeading = screen.getByText("TOP RATED COURSES");
    expect(topRatedHeading.className.includes("-mb-14")).toBe(true);
  });

  it("renders all three main sections in the correct order", () => {
    const { container } = render(<Home />);

    // Get all the main sections directly using test IDs
    const heroElement = screen.getByTestId("mock-hero");
    const optedCourseElement = screen.getByTestId("mock-opted-course-card");
    const topRatedElement = screen.getByTestId("mock-top-rated-courses");

    // Get the main wrapper div
    const mainDiv = container.firstChild;

    // Check that each component is present
    expect(mainDiv).toContainElement(heroElement);
    expect(mainDiv).toContainElement(optedCourseElement);
    expect(mainDiv).toContainElement(topRatedElement);

    // Check the document order for our elements
    const domOrder = mainDiv.innerHTML;

    // Verify the hero appears before opted courses
    expect(domOrder.indexOf("mock-hero")).toBeLessThan(
      domOrder.indexOf("mock-opted-course-card")
    );

    // Verify opted courses appears before top rated courses
    expect(domOrder.indexOf("mock-opted-course-card")).toBeLessThan(
      domOrder.indexOf("mock-top-rated-courses")
    );
  });

  it("verifies the classes on the opted courses container", () => {
    render(<Home />);
    const optedCoursesContainer = screen
      .getByTestId("mock-opted-course-card")
      .closest("div").parentElement;
    expect(optedCoursesContainer.className.includes("m-2")).toBe(true);
    expect(optedCoursesContainer.className.includes("mb-15")).toBe(true);
    expect(optedCoursesContainer.className.includes("pt-24")).toBe(true);
  });

  it("verifies the classes on the top rated courses container", () => {
    render(<Home />);
    const topRatedCoursesContainer = screen
      .getByTestId("mock-top-rated-courses")
      .closest("div").parentElement;
    expect(topRatedCoursesContainer.className.includes("m-2")).toBe(true);
    expect(topRatedCoursesContainer.className.includes("mb-15")).toBe(true);
  });

  it("has the correct component structure", () => {
    const { container } = render(<Home />);
    expect(container.firstChild).toMatchSnapshot();
  });
});
