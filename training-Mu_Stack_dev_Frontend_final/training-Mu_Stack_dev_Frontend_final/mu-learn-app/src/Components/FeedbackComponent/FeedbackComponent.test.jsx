import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import userEvent from "@testing-library/user-event";
import FeedbackComponent from "./FeedbackComponent";
import { submitFeedback } from "./FeedbackAPIcalls";
import { validateFeedback } from "../../inputvalidation";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";

// Mock the imports
vi.mock("react-redux", () => ({
  useSelector: vi.fn(),
}));

vi.mock("react-router-dom", () => ({
  useLocation: vi.fn(),
}));

vi.mock("./FeedbackAPIcalls", () => ({
  submitFeedback: vi.fn(),
}));

vi.mock("../../inputvalidation", () => ({
  validateFeedback: vi.fn(),
}));

vi.mock("../../assets/AssetsImport", () => ({
  MessageCircle: () => <div data-testid="message-circle-icon">MessageCircle</div>,
  X: () => <div data-testid="x-icon">X</div>,
  Star: ({ fill, stroke }) => (
    <div data-testid="star-icon" data-fill={fill} data-stroke={stroke}>
      Star
    </div>
  ),
  Send: () => <div data-testid="send-icon">Send</div>,
  Loader2: () => <div data-testid="loader-icon">Loader</div>,
  CheckCircle: () => <div data-testid="check-circle-icon">CheckCircle</div>,
}));

describe("FeedbackComponent", () => {
  const mockSessionID = "mock-session-id";
  const mockUser = {
    userID: "user123",
    firstName: "Test",
    lastName: "User",
    email: "test@example.com",
    functions: [{ functionID: 28, name: "Feedback" }],
  };

  beforeEach(() => {
    // Mock sessionStorage
    const mockSessionStorage = {
      getItem: vi.fn().mockReturnValue(JSON.stringify(mockUser)),
      setItem: vi.fn(),
      clear: vi.fn(),
    };
    Object.defineProperty(window, "sessionStorage", {
      value: mockSessionStorage,
      writable: true,
    });

    // Mock URL search params
    useLocation.mockReturnValue({
      search: "?Course_id=12345",
    });

    // Mock Redux selector
    useSelector.mockReturnValue(mockSessionID);

    // Reset all mocks
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("renders the feedback button when user has access", () => {
    render(<FeedbackComponent />);
    expect(screen.getByText("Share Feedback")).toBeInTheDocument();
  });

  it("does not render the feedback button when user lacks access", () => {
    const userWithoutAccess = {
      ...mockUser,
      functions: [{ functionID: 27, name: "Something Else" }],
    };
    window.sessionStorage.getItem.mockReturnValueOnce(JSON.stringify(userWithoutAccess));
    
    render(<FeedbackComponent />);
    expect(screen.queryByText("Share Feedback")).not.toBeInTheDocument();
  });

  it("opens the feedback modal when button is clicked", async () => {
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    await user.click(screen.getByText("Share Feedback"));
    
    expect(screen.getByText("Share Your Feedback")).toBeInTheDocument();
    expect(screen.getByLabelText("Rate Your Experience")).toBeInTheDocument();
  });

  it("closes the modal when the X button is clicked", async () => {
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal first
    await user.click(screen.getByText("Share Feedback"));
    expect(screen.getByText("Share Your Feedback")).toBeInTheDocument();
    
    // Close the modal
    await user.click(screen.getByLabelText("Close feedback form"));
    
    expect(screen.queryByText("Share Your Feedback")).not.toBeInTheDocument();
  });

  it("closes the modal when clicking outside", async () => {
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal first
    await user.click(screen.getByText("Share Feedback"));
    
    // Click on the outer dialog (backdrop)
    const backdrop = screen.getByRole("dialog", { name: /feedback/i });
    await user.click(backdrop);
    
    await waitFor(() => {
      expect(screen.queryByText("Share Your Feedback")).not.toBeInTheDocument();
    });
  });

  it("updates the rating when stars are clicked", async () => {
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Click the third star
    const stars = screen.getAllByTestId("star-icon");
    await user.click(stars[2]); // 3rd star (index 2)
    
    expect(screen.getByText("Good (3/5)")).toBeInTheDocument();
  });

  it("shows hover state for ratings", async () => {
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Hover over the fourth star
    const stars = screen.getAllByTestId("star-icon");
    fireEvent.mouseEnter(stars[3]); // 4th star (index 3)
    
    expect(screen.getByText("Very Good (4/5)")).toBeInTheDocument();
    
    // Move mouse away
    fireEvent.mouseLeave(stars[3]);
    
    expect(screen.getByText("Select a rating")).toBeInTheDocument();
  });

  it("updates feedback text when typing", async () => {
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Type in the textarea
    const textarea = screen.getByPlaceholderText("Tell us what you liked and what we could improve...");
    await user.type(textarea, "This is my feedback");
    
    expect(textarea.value).toBe("This is my feedback");
  });

  it("trims leading whitespace from feedback", async () => {
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Type in the textarea with leading spaces
    const textarea = screen.getByPlaceholderText("Tell us what you liked and what we could improve...");
    await user.type(textarea, "   Leading spaces should be trimmed");
    
    expect(textarea.value).toBe("Leading spaces should be trimmed");
  });

  it("replaces multiple spaces with a single space", async () => {
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Type in the textarea with multiple spaces
    const textarea = screen.getByPlaceholderText("Tell us what you liked and what we could improve...");
    
    // Need to clear the input first to simulate direct setting of value with multiple spaces
    await user.clear(textarea);
    fireEvent.change(textarea, { target: { value: "Multiple    spaces     here" } });
    
    expect(textarea.value).toBe("Multiple spaces here");
  });

  it("shows error when submitting without a rating", async () => {
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Type feedback but don't select rating
    const textarea = screen.getByPlaceholderText("Tell us what you liked and what we could improve...");
    await user.type(textarea, "This is my feedback");
    
    // Submit the form
    await user.click(screen.getByText("Submit Feedback"));
    
    await waitFor(() => {
      expect(screen.getByText(/Please provide a rating before submitting/i)).toBeInTheDocument();
    });
  });

  it("shows error when submitting empty feedback text", async () => {
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Select rating but leave feedback empty
    const stars = screen.getAllByTestId("star-icon");
    await user.click(stars[4]); // 5th star
    
    // Submit the form
    await user.click(screen.getByText("Submit Feedback"));
    
    await waitFor(() => {
      expect(screen.getByText(/Feedback text cannot be empty/i)).toBeInTheDocument();
    });
  });

  it("validates feedback using the validation utility", async () => {
    validateFeedback.mockReturnValue({ valid: false, message: "Too many special characters" });
    
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Select rating
    const stars = screen.getAllByTestId("star-icon");
    await user.click(stars[4]); // 5th star
    
    // Enter feedback
    const textarea = screen.getByPlaceholderText("Tell us what you liked and what we could improve...");
    await user.type(textarea, "@#$%^&*!@#");
    
    // Submit the form
    await user.click(screen.getByText("Submit Feedback"));
    
    await waitFor(() => {
      expect(screen.getByText(/Feedback: Too many special characters/i)).toBeInTheDocument();
    });
    expect(validateFeedback).toHaveBeenCalledWith("@#$%^&*!@#");
  });

  it("shows warning when user is not logged in", async () => {
    // Mock empty session storage to simulate logged out state
    window.sessionStorage.getItem.mockReturnValueOnce(null);
    
    render(<FeedbackComponent />);
    
    // Open the modal
    await userEvent.click(screen.getByText("Share Feedback"));
    
    await waitFor(() => {
      expect(screen.getByText(/You need to be logged in to submit feedback/i)).toBeInTheDocument();
    });
  });

  it("submits feedback successfully", async () => {
    validateFeedback.mockReturnValue({ valid: true });
    submitFeedback.mockImplementation(() => new Promise((resolve) => {
      setTimeout(() => resolve({ success: true }), 100); // Simulate delay
    }));
    
    const user = userEvent.setup();
    render(<FeedbackComponent courseId="12345" />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Select rating
    const stars = screen.getAllByTestId("star-icon");
    await user.click(stars[3]); // 4th star
    
    // Enter feedback
    const textarea = screen.getByPlaceholderText("Tell us what you liked and what we could improve...");
    await user.type(textarea, "This course was really helpful.");
    
    // Submit the form
    await user.click(screen.getByText("Submit Feedback"));
    
    // Should show loading state
    await waitFor(() => {
      expect(screen.getByText(/Submitting.../i)).toBeInTheDocument();
    });
    
    // Wait for success message
    await waitFor(() => {
      expect(screen.getByText("Thank you for your feedback!")).toBeInTheDocument();
    });
    
    // Check that the feedback was submitted with correct data
    expect(submitFeedback).toHaveBeenCalledWith(
      {
        courseID: 12345,
        ratings: 4,
        feedback: "This course was really helpful."
      },
      mockSessionID
    );
    
    // Modal should close after success
    await waitFor(() => {
      expect(screen.queryByText("Thank you for your feedback!")).not.toBeInTheDocument();
    }, { timeout: 4000 });
  });

  it("shows error on API failure", async () => {
    validateFeedback.mockReturnValue({ valid: true });
    submitFeedback.mockResolvedValue({ success: false, error: "Server error" });
    
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Select rating
    const stars = screen.getAllByTestId("star-icon");
    await user.click(stars[2]); // 3rd star
    
    // Enter feedback
    const textarea = screen.getByPlaceholderText("Tell us what you liked and what we could improve...");
    await user.type(textarea, "Good course overall.");
    
    // Submit the form
    await user.click(screen.getByText("Submit Feedback"));
    
    // Wait for error message
    await waitFor(() => {
      expect(screen.getByText("Server error")).toBeInTheDocument();
    });
  });

  it("shows network error on API exception", async () => {
    validateFeedback.mockReturnValue({ valid: true });
    submitFeedback.mockRejectedValue(new Error("Network failed"));
    
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Select rating
    const stars = screen.getAllByTestId("star-icon");
    await user.click(stars[2]); // 3rd star
    
    // Enter feedback
    const textarea = screen.getByPlaceholderText("Tell us what you liked and what we could improve...");
    await user.type(textarea, "Good course overall.");
    
    // Submit the form
    await user.click(screen.getByText("Submit Feedback"));
    
    // Wait for error message
    await waitFor(() => {
      expect(screen.getByText(/Network error. Please check your connection and try again./i)).toBeInTheDocument();
    });
  });

  it("uses courseId from props if provided", async () => {
    validateFeedback.mockReturnValue({ valid: true });
    submitFeedback.mockResolvedValue({ success: true });
    
    const user = userEvent.setup();
    render(<FeedbackComponent courseId="67890" />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Select rating and enter feedback
    const stars = screen.getAllByTestId("star-icon");
    await user.click(stars[4]);
    
    const textarea = screen.getByPlaceholderText("Tell us what you liked and what we could improve...");
    await user.type(textarea, "Excellent course!");
    
    // Submit the form
    await user.click(screen.getByText("Submit Feedback"));
    
    // Should use the prop courseId instead of URL param
    await waitFor(() => {
      expect(submitFeedback).toHaveBeenCalledWith(
        expect.objectContaining({ courseID: 67890 }),
        mockSessionID
      );
    });
  });

  it("falls back to URL courseId if prop is not provided", async () => {
    validateFeedback.mockReturnValue({ valid: true });
    submitFeedback.mockResolvedValue({ success: true });
    
    const user = userEvent.setup();
    render(<FeedbackComponent />); // No courseId prop
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Select rating and enter feedback
    const stars = screen.getAllByTestId("star-icon");
    await user.click(stars[4]);
    
    const textarea = screen.getByPlaceholderText("Tell us what you liked and what we could improve...");
    await user.type(textarea, "Excellent course!");
    
    // Submit the form
    await user.click(screen.getByText("Submit Feedback"));
    
    // Should use URL param courseId
    await waitFor(() => {
      expect(submitFeedback).toHaveBeenCalledWith(
        expect.objectContaining({ courseID: 12345 }),
        mockSessionID
      );
    });
  });

  it("clears error when user starts typing after validation error", async () => {
    validateFeedback.mockReturnValue({ valid: false, message: "Invalid input" });
    
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Select rating
    const stars = screen.getAllByTestId("star-icon");
    await user.click(stars[2]);
    
    // Enter invalid feedback
    const textarea = screen.getByPlaceholderText("Tell us what you liked and what we could improve...");
    await user.type(textarea, "Bad @#$%");
    
    // Submit and get error
    await user.click(screen.getByText("Submit Feedback"));
    await waitFor(() => {
      expect(screen.getByText(/Feedback: Invalid input/i)).toBeInTheDocument();
    });
    
    // Reset mock for next validation
    validateFeedback.mockReturnValue({ valid: true });
    
    // Start typing again
    await user.type(textarea, " more text");
    
    // Error should be cleared
    await waitFor(() => {
      expect(screen.queryByText(/Feedback: Invalid input/i)).not.toBeInTheDocument();
    });
  });

  it("handles escape key to close modal", async () => {
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    expect(screen.getByText("Share Your Feedback")).toBeInTheDocument();
    
    // Simulate escape key press
    fireEvent.keyDown(window, { key: "Escape" });
    
    await waitFor(() => {
      expect(screen.queryByText("Share Your Feedback")).not.toBeInTheDocument();
    });
  });

  it("shows character count correctly", async () => {
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Check initial character count
    expect(screen.getByText("0/1000 characters")).toBeInTheDocument();
    
    // Type some text
    const textarea = screen.getByPlaceholderText("Tell us what you liked and what we could improve...");
    await user.type(textarea, "This is a test feedback.");
    
    // Check updated character count
    await waitFor(() => {
      expect(screen.getByText("24/1000 characters")).toBeInTheDocument();
    });
  });

  it("disables submit button when feedback is empty", async () => {
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Select a rating but leave feedback empty
    const stars = screen.getAllByTestId("star-icon");
    await user.click(stars[4]);
    
    // Button should be disabled
    const submitButton = screen.getByText("Submit Feedback");
    expect(submitButton.closest("button")).toBeDisabled();
  });

  it("resets form when reopening the modal", async () => {
    const user = userEvent.setup();
    render(<FeedbackComponent />);
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Fill out form
    const stars = screen.getAllByTestId("star-icon");
    await user.click(stars[3]);
    
    const textarea = screen.getByPlaceholderText("Tell us what you liked and what we could improve...");
    await user.type(textarea, "Some feedback here");
    
    // Close the modal
    await user.click(screen.getByLabelText("Close feedback form"));
    
    // Reopen the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Check that form is reset
    const newTextarea = screen.getByPlaceholderText("Tell us what you liked and what we could improve...");
    expect(newTextarea.value).toBe("");
    expect(screen.getByText("Select a rating")).toBeInTheDocument();
  });

  it("shows error when courseId is missing", async () => {
    // Mock empty URL search params
    useLocation.mockReturnValue({ search: "" });
    
    validateFeedback.mockReturnValue({ valid: true });
    
    const user = userEvent.setup();
    render(<FeedbackComponent />); // No courseId prop and empty URL params
    
    // Open the modal
    await user.click(screen.getByText("Share Feedback"));
    
    // Select rating and enter feedback
    const stars = screen.getAllByTestId("star-icon");
    await user.click(stars[4]);
    
    const textarea = screen.getByPlaceholderText("Tell us what you liked and what we could improve...");
    await user.type(textarea, "Excellent course!");
    
    // Submit the form
    await user.click(screen.getByText("Submit Feedback"));
    
    // Should show error about missing courseId
    await waitFor(() => {
      expect(screen.getByText(/Course ID is missing. Cannot submit feedback./i)).toBeInTheDocument();
    });
  });
});