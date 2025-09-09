import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import { Provider } from "react-redux";
import configureStore from "redux-mock-store";
import LikeButton from "./Like";
import * as reactRedux from "react-redux";

// Mock the redux imports
vi.mock("react-redux", async () => {
  const actual = await vi.importActual("react-redux");
  return {
    ...actual,
    useSelector: vi.fn(),
  };
});

// Mock the icon import
vi.mock("../../../assets/AssetsImport", () => ({
  FaThumbsUp: vi.fn(() => <div data-testid="thumbs-up-icon" />),
}));

// Mock store setup
const mockStore = configureStore([]);

describe("LikeButton", () => {
  const defaultProps = {
    replyId: "123",
    isLiked: false,
    likeCount: 5,
    onLikeStatusChange: vi.fn(),
  };

  // Create redux state factory
  const createMockState = (overrides = {}) => {
    const defaultState = {
      auth: {
        user: { userID: "user123" },
      },
      forum: {
        loading: {
          likes: {},
        },
      },
    };

    return { ...defaultState, ...overrides };
  };

  // Setup mocks
  let mockState;
  let store;
  let useSelector;

  beforeEach(() => {
    mockState = createMockState();
    store = mockStore(mockState);
    useSelector = vi.spyOn(reactRedux, "useSelector");
    useSelector.mockImplementation((selector) => selector(mockState));
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  const renderWithRedux = (component) => {
    return render(<Provider store={store}>{component}</Provider>);
  };

  it("renders with default props", () => {
    renderWithRedux(<LikeButton {...defaultProps} />);

    const button = screen.getByRole("button");
    const likeCount = screen.getByText("5");

    expect(button).toBeInTheDocument();
    expect(likeCount).toBeInTheDocument();
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button).not.toBeDisabled();
  });

  it("renders with liked state", () => {
    renderWithRedux(<LikeButton {...defaultProps} isLiked={true} />);

    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveClass("text-blue-400");
  });

  it("calls onLikeStatusChange when clicked", () => {
    renderWithRedux(<LikeButton {...defaultProps} />);

    const button = screen.getByRole("button");
    fireEvent.click(button);

    expect(defaultProps.onLikeStatusChange).toHaveBeenCalledWith(
      "123",
      true,
      6
    );
  });

  it("decrements like count when unliking", () => {
    renderWithRedux(<LikeButton {...defaultProps} isLiked={true} />);

    const button = screen.getByRole("button");
    fireEvent.click(button);

    expect(defaultProps.onLikeStatusChange).toHaveBeenCalledWith(
      "123",
      false,
      4
    );
  });

  it("does not call onLikeStatusChange when isUpdating is true", () => {
    mockState = createMockState({
      forum: {
        loading: {
          likes: { 123: true },
        },
      },
    });
    useSelector.mockImplementation((selector) => selector(mockState));

    renderWithRedux(<LikeButton {...defaultProps} />);

    const button = screen.getByRole("button");
    fireEvent.click(button);

    expect(defaultProps.onLikeStatusChange).not.toHaveBeenCalled();
    expect(button).toHaveClass("opacity-50");
    expect(button).toHaveClass("cursor-wait");
  });

  it("renders with different sizes", () => {
    const { rerender } = renderWithRedux(
      <LikeButton {...defaultProps} size="lg" />
    );

    let button = screen.getByRole("button");
    expect(button).toHaveClass("text-lg");

    rerender(
      <Provider store={store}>
        <LikeButton {...defaultProps} size="md" />
      </Provider>
    );
    button = screen.getByRole("button");
    expect(button).toHaveClass("text-md");

    rerender(
      <Provider store={store}>
        <LikeButton {...defaultProps} size="sm" />
      </Provider>
    );
    button = screen.getByRole("button");
    expect(button).toHaveClass("text-sm");
  });

  it("uses default size when no size is provided", () => {
    const propsCopy = { ...defaultProps };
    delete propsCopy.size;

    renderWithRedux(<LikeButton {...propsCopy} />);

    const button = screen.getByRole("button");
    expect(button).toHaveClass("text-sm");
  });

  it("prevents default event when clicked", () => {
    renderWithRedux(<LikeButton {...defaultProps} />);

    const button = screen.getByRole("button");

    const preventDefaultMock = vi.fn();
    const stopPropagationMock = vi.fn();

    const event = new MouseEvent("click", { bubbles: true });
    Object.assign(event, {
      preventDefault: preventDefaultMock,
      stopPropagation: stopPropagationMock,
    });

    button.dispatchEvent(event);

    expect(preventDefaultMock).toHaveBeenCalled();
    expect(stopPropagationMock).toHaveBeenCalled();
  });
  it("handles like toggle without event object", () => {
    renderWithRedux(<LikeButton {...defaultProps} />);

    const button = screen.getByRole("button");
    fireEvent.click(button);

    expect(defaultProps.onLikeStatusChange).toHaveBeenCalledWith(
      "123",
      true,
      6
    );
  });

  it("disables the button when user is not logged in", () => {
    mockState = createMockState({
      auth: { user: null },
    });
    useSelector.mockImplementation((selector) => selector(mockState));

    renderWithRedux(<LikeButton {...defaultProps} />);

    const button = screen.getByRole("button");
    expect(button).toBeDisabled();

    fireEvent.click(button);
    expect(defaultProps.onLikeStatusChange).not.toHaveBeenCalled();
  });

  it("handles when user object exists but has no userID", () => {
    mockState = createMockState({
      auth: { user: {} },
    });
    useSelector.mockImplementation((selector) => selector(mockState));

    renderWithRedux(<LikeButton {...defaultProps} />);

    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
  });

  it("handles when user has id instead of userID", () => {
    mockState = createMockState({
      auth: { user: { id: "user456" } },
    });
    useSelector.mockImplementation((selector) => selector(mockState));

    renderWithRedux(<LikeButton {...defaultProps} />);

    const button = screen.getByRole("button");
    fireEvent.click(button);

    expect(defaultProps.onLikeStatusChange).toHaveBeenCalled();
    expect(button).not.toBeDisabled();
  });

  it("renders with zero likes", () => {
    renderWithRedux(<LikeButton {...defaultProps} likeCount={0} />);

    const likeCount = screen.getByText("0");
    expect(likeCount).toBeInTheDocument();
  });

  it("does not call onLikeStatusChange when null", () => {
    renderWithRedux(<LikeButton {...defaultProps} onLikeStatusChange={null} />);

    const button = screen.getByRole("button");
    fireEvent.click(button);

    // The test should pass if no errors are thrown
    expect(true).toBe(true);
  });

  it("adds animate-pulse class when isUpdating is true", () => {
    mockState = createMockState({
      forum: {
        loading: {
          likes: { 123: true },
        },
      },
    });
    useSelector.mockImplementation((selector) => selector(mockState));

    renderWithRedux(<LikeButton {...defaultProps} />);

    const wrapper = screen.getByTestId("like-button-wrapper"); // assuming you give a test ID
    expect(wrapper).toHaveClass("animate-pulse");
  });
});
