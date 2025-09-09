import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import DeleteModal from "./DeleteModal";
import { validateForumTextDescription } from "../../../inputvalidation";

// Mock the input validation function
vi.mock("../../../inputvalidation", () => ({
  validateForumTextDescription: vi.fn((text, minLength, maxLength) => {
    if (minLength !== undefined && text.trim().length < minLength) {
      return { valid: false, message: `Comment must be at least ${minLength} characters` };
    }
    if (maxLength !== undefined && text.length > maxLength) {
      return { valid: false, message: `Comment must be at most ${maxLength} characters` };
    }
    if (!text.trim()) {
      return { valid: false, message: "Comment is required" };
    }
    return { valid: true };
  }),
}));

describe("DeleteModal", () => {
  const mockOnClose = vi.fn();
  const mockOnConfirm = vi.fn();
  const mockEmployee = { isActive: true, employeeName: "John Doe" };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders correctly for deactivation", () => {
    render(
      <DeleteModal
        selectedEmployee={mockEmployee}
        onClose={mockOnClose}
        onConfirm={mockOnConfirm}
      />
    );
    expect(screen.getByText("Deactivate Employee")).toBeInTheDocument();
    expect(
      screen.getByText("Are you sure you want to deactivate John Doe?")
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Reason for deactivation (required)")
    ).toBeInTheDocument();
    expect(screen.getByText("Cancel")).toBeInTheDocument();
    expect(screen.getByText("Deactivate")).toBeInTheDocument();
  });

  it("renders correctly for activation", () => {
    render(
      <DeleteModal
        selectedEmployee={{ ...mockEmployee, isActive: false }}
        onClose={mockOnClose}
        onConfirm={mockOnConfirm}
      />
    );
    expect(screen.getByText("Activate Employee")).toBeInTheDocument();
    expect(
      screen.getByText("Are you sure you want to activate John Doe?")
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText("Reason for deactivation (required)")
    ).not.toBeInTheDocument();
    expect(screen.getByText("Cancel")).toBeInTheDocument();
    expect(screen.getByText("Activate")).toBeInTheDocument();
  });

  it("calls onClose when the Cancel button is clicked", () => {
    render(
      <DeleteModal
        selectedEmployee={mockEmployee}
        onClose={mockOnClose}
        onConfirm={mockOnConfirm}
      />
    );
    fireEvent.click(screen.getByText("Cancel"));
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  describe("Deactivation flow", () => {
    it("shows comment error if deactivated without a comment", () => {
      render(
        <DeleteModal
          selectedEmployee={mockEmployee}
          onClose={mockOnClose}
          onConfirm={mockOnConfirm}
        />
      );
      fireEvent.click(screen.getByText("Deactivate"));
      expect(validateForumTextDescription).toHaveBeenCalledWith("", 5, 25);
      expect(screen.getByText("Comment is required for deactivation")).toBeInTheDocument();
      expect(mockOnConfirm).not.toHaveBeenCalled();
    });

    it("shows comment error if comment is too short", () => {
      render(
        <DeleteModal
          selectedEmployee={mockEmployee}
          onClose={mockOnClose}
          onConfirm={mockOnConfirm}
        />
      );
      const textarea = screen.getByLabelText("Reason for deactivation (required)");
      fireEvent.change(textarea, { target: { value: "Too short" } });
      fireEvent.click(screen.getByText("Deactivate"));
      expect(validateForumTextDescription).toHaveBeenCalledWith("Too short", 5, 25);
      expect(screen.getByText("Comment must be at least 5 characters")).toBeInTheDocument();
      expect(mockOnConfirm).not.toHaveBeenCalled();
    });

    it("shows comment error if comment is too long", () => {
      render(
        <DeleteModal
          selectedEmployee={mockEmployee}
          onClose={mockOnClose}
          onConfirm={mockOnConfirm}
        />
      );
      const longComment = "This is a very long comment that exceeds the maximum length allowed.";
      const textarea = screen.getByLabelText("Reason for deactivation (required)");
      fireEvent.change(textarea, { target: { value: longComment } });
      fireEvent.click(screen.getByText("Deactivate"));
      expect(validateForumTextDescription).toHaveBeenCalledWith(longComment, 5, 25);
      expect(screen.getByText("Comment must be at most 25 characters")).toBeInTheDocument();
      expect(mockOnConfirm).not.toHaveBeenCalled();
    });

    it("calls onConfirm with the comment when deactivated with a valid comment", () => {
      render(
        <DeleteModal
          selectedEmployee={mockEmployee}
          onClose={mockOnClose}
          onConfirm={mockOnConfirm}
        />
      );
      const textarea = screen.getByLabelText("Reason for deactivation (required)");
      fireEvent.change(textarea, { target: { value: "Valid reason" } });
      fireEvent.click(screen.getByText("Deactivate"));
      expect(validateForumTextDescription).toHaveBeenCalledWith("Valid reason", 5, 25);
      expect(mockOnConfirm).toHaveBeenCalledWith("Valid reason");
    });

    it("disables the Deactivate button when comment is invalid or empty", () => {
      render(
        <DeleteModal
          selectedEmployee={mockEmployee}
          onClose={mockOnClose}
          onConfirm={mockOnConfirm}
        />
      );
      const deactivateButton = screen.getByText("Deactivate");

      // Initially disabled due to empty comment
      expect(deactivateButton).toBeDisabled();

      // Still disabled with short comment
      const textareaShort = screen.getByLabelText("Reason for deactivation (required)");
      fireEvent.change(textareaShort, { target: { value: "Too" } });
      expect(deactivateButton).toBeDisabled();

      // Enabled with a valid comment
      fireEvent.change(textareaShort, { target: { value: "Valid reason" } });
      expect(deactivateButton).toBeEnabled();

      // Disabled again with a long comment
      const textareaLong = screen.getByLabelText("Reason for deactivation (required)");
      fireEvent.change(textareaLong, { target: { value: "This is a very long comment" } });
      expect(deactivateButton).toBeDisabled();
    });

    it("updates comment error on input change for deactivation", () => {
      render(
        <DeleteModal
          selectedEmployee={mockEmployee}
          onClose={mockOnClose}
          onConfirm={mockOnConfirm}
        />
      );
      const textarea = screen.getByLabelText("Reason for deactivation (required)");

      fireEvent.change(textarea, { target: { value: "T" } });
      expect(screen.getByText("Comment must be at least 5 characters")).toBeInTheDocument();

      fireEvent.change(textarea, { target: { value: "Valid reason" } });
      expect(screen.queryByText("Comment must be at least 5 characters")).not.toBeInTheDocument();
      expect(screen.queryByText("Comment must be at most 25 characters")).not.toBeInTheDocument();

      const longComment = "This is a very long comment that exceeds the maximum length.";
      fireEvent.change(textarea, { target: { value: longComment } });
      expect(screen.getByText("Comment must be at most 25 characters")).toBeInTheDocument();
    });

    it("handles leading and multiple spaces in comment for deactivation", () => {
      render(
        <DeleteModal
          selectedEmployee={mockEmployee}
          onClose={mockOnClose}
          onConfirm={mockOnConfirm}
        />
      );
      const textarea = screen.getByLabelText("Reason for deactivation (required)");

      fireEvent.change(textarea, { target: { value: "  Leading space" } });
      fireEvent.click(screen.getByText("Deactivate"));
      expect(validateForumTextDescription).toHaveBeenCalledWith(" Leading space", 5, 25);

      fireEvent.change(textarea, { target: { value: "Multiple   spaces" } });
      fireEvent.click(screen.getByText("Deactivate"));
      expect(validateForumTextDescription).toHaveBeenCalledWith("Multiple   spaces", 5, 25);

      fireEvent.change(textarea, { target: { value: " Valid   comment " } });
      fireEvent.click(screen.getByText("Deactivate"));
      expect(mockOnConfirm).toHaveBeenCalledWith(" Valid   comment ");
    });
  });

  describe("Activation flow", () => {
    it("calls onConfirm without a comment when activating", () => {
      render(
        <DeleteModal
          selectedEmployee={{ ...mockEmployee, isActive: false }}
          onClose={mockOnClose}
          onConfirm={mockOnConfirm}
        />
      );
      fireEvent.click(screen.getByText("Activate"));
      expect(mockOnConfirm).toHaveBeenCalledWith("");
      expect(validateForumTextDescription).not.toHaveBeenCalled();
    });

    it("does not show comment input for activation", () => {
      render(
        <DeleteModal
          selectedEmployee={{ ...mockEmployee, isActive: false }}
          onClose={mockOnClose}
          onConfirm={mockOnConfirm}
        />
      );
      expect(
        screen.queryByLabelText("Reason for deactivation (required)")
      ).not.toBeInTheDocument();
    });
  });
});