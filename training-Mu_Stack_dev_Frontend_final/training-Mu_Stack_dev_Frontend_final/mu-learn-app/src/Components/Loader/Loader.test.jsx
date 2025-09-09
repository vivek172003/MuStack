import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import Loader from "./Loader";
import "@testing-library/jest-dom/vitest";

// Mock the react-spinners module
vi.mock("react-spinners", () => {
  return {
    DotLoader: vi.fn((props) => (
      <div data-testid="mock-dot-loader" data-color={props.color}>
        Mock DotLoader
      </div>
    )),
  };
});

describe("Loader component", () => {
  // Clean up after each test to prevent multiple instances
  afterEach(() => {
    cleanup();
  });

  it("renders without crashing", () => {
    render(<Loader />);
    expect(screen.getByTestId("mock-dot-loader")).toBeInTheDocument();
  });

  it("renders a full-screen container with correct classes", () => {
    const { container } = render(<Loader />);
    const loaderContainer = container.firstChild;

    expect(loaderContainer).toHaveClass("relative");
    expect(loaderContainer).toHaveClass("w-full");
    expect(loaderContainer).toHaveClass("h-screen");
    expect(loaderContainer).toHaveClass("flex");
    expect(loaderContainer).toHaveClass("justify-center");
    expect(loaderContainer).toHaveClass("items-center");
  });

  it("passes the correct color prop to DotLoader", () => {
    render(<Loader />);
    // Use getAllByTestId and get the first element to avoid the multiple elements error
    const dotLoader = screen.getAllByTestId("mock-dot-loader")[0];

    expect(dotLoader).toHaveAttribute("data-color", "#8e00a3");
  });
});
