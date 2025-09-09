import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import EmployeeFilters from "./EmployeeFilters";

describe("EmployeeFilters", () => {
  const mockOnRoleChange = vi.fn();
  const mockOnStatusChange = vi.fn();
  const mockAvailableRoles = [
    { roleID: 1, roleName: "Manager" },
    { roleID: 2, roleName: "Developer" },
    { roleID: 3, roleName: "Tester" },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the component with labels and select boxes", () => {
    render(
      <EmployeeFilters
        availableRoles={mockAvailableRoles}
        onRoleChange={mockOnRoleChange}
        onStatusChange={mockOnStatusChange}
        roleFilter=""
        statusFilter=""
      />
    );
    expect(screen.getByLabelText("Filter by Role")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Filter by Role" })).toBeInTheDocument();
    expect(screen.getByLabelText("Filter by Status")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Filter by Status" })).toBeInTheDocument();
  });

  it("populates the role filter dropdown with 'All Roles' and available roles", () => {
    render(
      <EmployeeFilters
        availableRoles={mockAvailableRoles}
        onRoleChange={mockOnRoleChange}
        onStatusChange={mockOnStatusChange}
        roleFilter=""
        statusFilter=""
      />
    );
    const roleSelect = screen.getByRole("combobox", { name: "Filter by Role" });
    expect(roleSelect.children.length).toBe(mockAvailableRoles.length + 1);
    expect(roleSelect.children[0].value).toBe("");
    expect(roleSelect.children[0].textContent).toBe("All Roles");
    expect(roleSelect.children[1].value).toBe("1");
    expect(roleSelect.children[1].textContent).toBe("Manager");
    expect(roleSelect.children[2].value).toBe("2");
    expect(roleSelect.children[2].textContent).toBe("Developer");
    expect(roleSelect.children[3].value).toBe("3");
    expect(roleSelect.children[3].textContent).toBe("Tester");
  });

  it("handles empty or null roleName in availableRoles", () => {
    const rolesWithEmptyName = [
      { roleID: 1, roleName: "Manager" },
      { roleID: 2, roleName: "" },
      { roleID: 3, roleName: "Tester" },
      { roleID: 4, roleName: null },
    ];
    render(
      <EmployeeFilters
        availableRoles={rolesWithEmptyName}
        onRoleChange={mockOnRoleChange}
        onStatusChange={mockOnStatusChange}
        roleFilter=""
        statusFilter=""
      />
    );
    const roleSelect = screen.getByRole("combobox", { name: "Filter by Role" });
    expect(roleSelect.children.length).toBe(3); // "All Roles", "Manager", "Tester"
    expect(screen.queryByText("")).toBeNull();
    expect(screen.queryByText(null)).toBeNull();
  });

  it("displays 'Loading roles...' when availableRoles is an empty array", () => {
    render(
      <EmployeeFilters
        availableRoles={[]}
        onRoleChange={mockOnRoleChange}
        onStatusChange={mockOnStatusChange}
        roleFilter=""
        statusFilter=""
      />
    );
    const roleSelect = screen.getByRole("combobox", { name: "Filter by Role" });
    expect(roleSelect.children.length).toBe(1);
    expect(roleSelect.children[0].disabled).toBe(true);
    expect(roleSelect.children[0].textContent).toBe("Loading roles...");
  });

  it("displays 'Loading roles...' when availableRoles is not an array", () => {
    render(
      <EmployeeFilters
        availableRoles={null}
        onRoleChange={mockOnRoleChange}
        onStatusChange={mockOnStatusChange}
        roleFilter=""
        statusFilter=""
      />
    );
    const roleSelect = screen.getByRole("combobox", { name: "Filter by Role" });
    expect(roleSelect.children.length).toBe(1);
    expect(roleSelect.children[0].disabled).toBe(true);
    expect(roleSelect.children[0].textContent).toBe("Loading roles...");
  });

  it("calls onRoleChange when the role filter value changes", () => {
    render(
      <EmployeeFilters
        availableRoles={mockAvailableRoles}
        onRoleChange={mockOnRoleChange}
        onStatusChange={mockOnStatusChange}
        roleFilter=""
        statusFilter=""
      />
    );
    const roleSelect = screen.getByRole("combobox", { name: "Filter by Role" });
    fireEvent.change(roleSelect, { target: { value: "2" } });
    expect(mockOnRoleChange).toHaveBeenCalledWith("2");
  });

  it("sets the value of the role filter dropdown based on the roleFilter prop", () => {
    render(
      <EmployeeFilters
        availableRoles={mockAvailableRoles}
        onRoleChange={mockOnRoleChange}
        onStatusChange={mockOnStatusChange}
        roleFilter="1"
        statusFilter=""
      />
    );
    const roleSelect = screen.getByRole("combobox", { name: "Filter by Role" });
    expect(roleSelect.value).toBe("1");
  });

  it("populates the status filter dropdown with 'All Statuses', 'Active', and 'Inactive'", () => {
    render(
      <EmployeeFilters
        availableRoles={mockAvailableRoles}
        onRoleChange={mockOnRoleChange}
        onStatusChange={mockOnStatusChange}
        roleFilter=""
        statusFilter=""
      />
    );
    const statusSelect = screen.getByRole("combobox", { name: "Filter by Status" });
    expect(statusSelect.children.length).toBe(3);
    expect(statusSelect.children[0].value).toBe("");
    expect(statusSelect.children[0].textContent).toBe("All Statuses");
    expect(statusSelect.children[1].value).toBe("active");
    expect(statusSelect.children[1].textContent).toBe("Active");
    expect(statusSelect.children[2].value).toBe("inactive");
    expect(statusSelect.children[2].textContent).toBe("Inactive");
  });

  it("calls onStatusChange when the status filter value changes", () => {
    render(
      <EmployeeFilters
        availableRoles={mockAvailableRoles}
        onRoleChange={mockOnRoleChange}
        onStatusChange={mockOnStatusChange}
        roleFilter=""
        statusFilter=""
      />
    );
    const statusSelect = screen.getByRole("combobox", { name: "Filter by Status" });
    fireEvent.change(statusSelect, { target: { value: "inactive" } });
    expect(mockOnStatusChange).toHaveBeenCalledWith("inactive");
  });

  it("sets the value of the status filter dropdown based on the statusFilter prop", () => {
    render(
      <EmployeeFilters
        availableRoles={mockAvailableRoles}
        onRoleChange={mockOnRoleChange}
        onStatusChange={mockOnStatusChange}
        roleFilter=""
        statusFilter="active"
      />
    );
    const statusSelect = screen.getByRole("combobox", { name: "Filter by Status" });
    expect(statusSelect.value).toBe("active");
  });

  it("renders with correct initial values for both filters", () => {
    render(
      <EmployeeFilters
        availableRoles={mockAvailableRoles}
        onRoleChange={mockOnRoleChange}
        onStatusChange={mockOnStatusChange}
        roleFilter="2"
        statusFilter="inactive"
      />
    );
    const roleSelect = screen.getByRole("combobox", { name: "Filter by Role" });
    expect(roleSelect.value).toBe("2");
    const statusSelect = screen.getByRole("combobox", { name: "Filter by Status" });
    expect(statusSelect.value).toBe("inactive");
  });
});