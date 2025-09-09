import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import EditRoleModal from "./EditRoleModal";
import { toast } from "react-toastify";

vi.mock("react-toastify", () => ({
  toast: {
    error: vi.fn(),
    info: vi.fn(),
  },
}));

describe("EditRoleModal", () => {
  const mockOnClose = vi.fn();
  const mockOnConfirm = vi.fn();
  const mockOnRoleChange = vi.fn();
  const mockEmployee = { employeeName: "Jane Doe", roleName: "Admin" };
  const mockRoles = [
    { roleID: 1, roleName: "Manager" },
    { roleID: 2, roleName: "Developer" },
    { roleID: 3, roleName: "Tester" },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders correctly with employee name and current role", () => {
    render(
      <EditRoleModal
        selectedEmployee={mockEmployee}
        roles={mockRoles}
        onClose={mockOnClose}
        onConfirm={mockOnConfirm}
        onRoleChange={mockOnRoleChange}
      />
    );
    expect(screen.getByText("Change Role for Jane Doe")).toBeInTheDocument();
    expect(screen.getByText("Current role:")).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(screen.getByText("Select a new role:")).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toBeInTheDocument();
    expect(screen.getByText("Cancel")).toBeInTheDocument();
    expect(screen.getByText("Change Role")).toBeInTheDocument();
  });

  it("renders 'None' as current role if roleName is not provided", () => {
    render(
      <EditRoleModal
        selectedEmployee={{ ...mockEmployee, roleName: undefined }}
        roles={mockRoles}
        onClose={mockOnClose}
        onConfirm={mockOnConfirm}
        onRoleChange={mockOnRoleChange}
      />
    );
    expect(screen.getByText("Current role:")).toBeInTheDocument();
    expect(screen.getByText("None")).toBeInTheDocument();
  });

  it("populates the select box with available roles", () => {
    render(
      <EditRoleModal
        selectedEmployee={mockEmployee}
        roles={mockRoles}
        onClose={mockOnClose}
        onConfirm={mockOnConfirm}
        onRoleChange={mockOnRoleChange}
      />
    );
    const selectElement = screen.getByRole("combobox");
    expect(selectElement.children.length).toBe(mockRoles.length + 1); // +1 for the default "Select Role" option
    expect(screen.getByText("Select Role")).toBeInTheDocument();
    expect(screen.getByText("Manager")).toBeInTheDocument();
    expect(screen.getByText("Developer")).toBeInTheDocument();
    expect(screen.getByText("Tester")).toBeInTheDocument();
  });

  it("calls onClose when the Cancel button is clicked", () => {
    render(
      <EditRoleModal
        selectedEmployee={mockEmployee}
        roles={mockRoles}
        onClose={mockOnClose}
        onConfirm={mockOnConfirm}
        onRoleChange={mockOnRoleChange}
      />
    );
    fireEvent.click(screen.getByText("Cancel"));
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("displays an error toast if trying to submit without selecting a role", () => {
    render(
      <EditRoleModal
        selectedEmployee={{ ...mockEmployee, newRoleID: undefined }}
        roles={mockRoles}
        onClose={mockOnClose}
        onConfirm={mockOnConfirm}
        onRoleChange={mockOnRoleChange}
      />
    );
    fireEvent.click(screen.getByText("Change Role"));
    expect(toast.error).toHaveBeenCalledWith("Please select a role before confirming.");
    expect(mockOnConfirm).not.toHaveBeenCalled();
    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it("calls onConfirm and onClose when a role is selected and Change Role is clicked", () => {
    render(
      <EditRoleModal
        selectedEmployee={{ ...mockEmployee, newRoleID: undefined }}
        roles={mockRoles}
        onClose={mockOnClose}
        onConfirm={mockOnConfirm}
        onRoleChange={mockOnRoleChange}
      />
    );
    const selectElement = screen.getByRole("combobox");
    fireEvent.change(selectElement, { target: { value: "1" } });
    fireEvent.click(screen.getByText("Change Role"));
    expect(toast.error).not.toHaveBeenCalled();
    expect(mockOnConfirm).toHaveBeenCalledTimes(1);
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("calls onRoleChange when a new role is selected in the dropdown", () => {
    render(
      <EditRoleModal
        selectedEmployee={mockEmployee}
        roles={mockRoles}
        onClose={mockOnClose}
        onConfirm={mockOnConfirm}
        onRoleChange={mockOnRoleChange}
      />
    );
    const selectElement = screen.getByRole("combobox");
    fireEvent.change(selectElement, { target: { value: "2" } });
    expect(mockOnRoleChange).toHaveBeenCalledWith("2");
  });

  it("displays an info toast with the selected role name when a role is selected", () => {
    render(
      <EditRoleModal
        selectedEmployee={mockEmployee}
        roles={mockRoles}
        onClose={mockOnClose}
        onConfirm={mockOnConfirm}
        onRoleChange={mockOnRoleChange}
      />
    );
    const selectElement = screen.getByRole("combobox");
    fireEvent.change(selectElement, { target: { value: "3" } });
    expect(toast.info).toHaveBeenCalledWith("Selected role: Tester");
  });

  it("does not display info toast if 'Select Role' is chosen", () => {
    render(
      <EditRoleModal
        selectedEmployee={mockEmployee}
        roles={mockRoles}
        onClose={mockOnClose}
        onConfirm={mockOnConfirm}
        onRoleChange={mockOnRoleChange}
      />
    );
    const selectElement = screen.getByRole("combobox");
    fireEvent.change(selectElement, { target: { value: "" } });
    expect(toast.info).not.toHaveBeenCalled();
  });
});