import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import EmployeeTable from "./EmployeeTable";
import { MdEdit, MdAddCircle, TbCancel } from "../../../assets/AssetsImport"; // Mocked import

// Mock the assets import
vi.mock("../../../assets/AssetsImport", () => ({
  MdEdit: () => <svg data-testid="edit-icon" />,
  MdAddCircle: () => <svg data-testid="add-icon" />,
  TbCancel: () => <svg data-testid="cancel-icon" />,
}));

describe("EmployeeTable", () => {
  const mockOpenEditModal = vi.fn();
  const mockOpenDeleteModal = vi.fn();
  const mockEmployees = [
    {
      userID: 1,
      employeeID: "EMP001",
      employeeName: "John Doe",
      email: "john.doe@example.com",
      roleName: "Admin",
      isActive: true,
    },
    {
      userID: 2,
      employeeID: "EMP002",
      employeeName: "Jane Smith",
      email: "jane.smith@example.com",
      roleName: "Developer",
      isActive: false,
    },
  ];

  it("renders the table headers correctly", () => {
    render(
      <EmployeeTable
        filteredEmployees={mockEmployees}
        openEditModal={mockOpenEditModal}
        openDeleteModal={mockOpenDeleteModal}
      />
    );
    expect(screen.getByText("User ID")).toBeInTheDocument();
    expect(screen.getByText("Employee ID")).toBeInTheDocument();
    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.getByText("Email")).toBeInTheDocument();
    expect(screen.getByText("Role")).toBeInTheDocument();
    expect(screen.getByText("Status")).toBeInTheDocument();
    expect(screen.getByText("Actions")).toBeInTheDocument();
  });

  it("renders employee data rows correctly", () => {
    render(
      <EmployeeTable
        filteredEmployees={mockEmployees}
        openEditModal={mockOpenEditModal}
        openDeleteModal={mockOpenDeleteModal}
      />
    );
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("EMP001")).toBeInTheDocument();
    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("john.doe@example.com")).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();

    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("EMP002")).toBeInTheDocument();
    expect(screen.getByText("Jane Smith")).toBeInTheDocument();
    expect(screen.getByText("jane.smith@example.com")).toBeInTheDocument();
    expect(screen.getByText("Developer")).toBeInTheDocument();
    expect(screen.getByText("Inactive")).toBeInTheDocument();
  });

  it("renders 'Unknown' if roleName is not provided", () => {
    const employeesWithoutRole = [{ ...mockEmployees[0], roleName: null }];
    render(
      <EmployeeTable
        filteredEmployees={employeesWithoutRole}
        openEditModal={mockOpenEditModal}
        openDeleteModal={mockOpenDeleteModal}
      />
    );
    expect(screen.getByText("Unknown")).toBeInTheDocument();
  });

  it("applies correct styling to role based on roleName", () => {
    render(
      <EmployeeTable
        filteredEmployees={mockEmployees}
        openEditModal={mockOpenEditModal}
        openDeleteModal={mockOpenDeleteModal}
      />
    );
    const adminRoleSpan = screen.getByText("Admin").closest("span");
    expect(adminRoleSpan).toHaveClass("bg-white");
    expect(adminRoleSpan).toHaveClass("font-bold");
    expect(adminRoleSpan).toHaveClass("text-black");

    const developerRoleSpan = screen.getByText("Developer").closest("span");
    expect(developerRoleSpan).toHaveClass("bg-blue-500");
    expect(developerRoleSpan).toHaveClass("text-white");
    expect(developerRoleSpan).toHaveClass("font-bold");
  });

  it("applies correct styling to status based on isActive", () => {
    render(
      <EmployeeTable
        filteredEmployees={mockEmployees}
        openEditModal={mockOpenEditModal}
        openDeleteModal={mockOpenDeleteModal}
      />
    );
    const activeStatusSpan = screen.getByText("Active").closest("span");
    expect(activeStatusSpan).toHaveClass("bg-green-900");
    expect(activeStatusSpan).toHaveClass("text-green-200");
    expect(activeStatusSpan).toHaveClass("border-green-500");

    const inactiveStatusSpan = screen.getByText("Inactive").closest("span");
    expect(inactiveStatusSpan).toHaveClass("bg-red-900");
    expect(inactiveStatusSpan).toHaveClass("text-red-200");
    expect(inactiveStatusSpan).toHaveClass("border-red-500");
  });

  it("renders 'No data available' if filteredEmployees array is empty", () => {
    render(
      <EmployeeTable
        filteredEmployees={[]}
        openEditModal={mockOpenEditModal}
        openDeleteModal={mockOpenDeleteModal}
      />
    );
    expect(screen.getByText("No data available")).toBeInTheDocument();
  });

  it("calls openEditModal with the correct employee object when the edit button is clicked", () => {
    render(
      <EmployeeTable
        filteredEmployees={mockEmployees}
        openEditModal={mockOpenEditModal}
        openDeleteModal={mockOpenDeleteModal}
      />
    );
    const editButton = screen.getAllByRole("button", { "aria-label": /edit/i })[0];
    fireEvent.click(editButton);
    expect(mockOpenEditModal).toHaveBeenCalledWith(mockEmployees[0]);
  });

  it("calls openDeleteModal with the correct employee object when the deactivate button is clicked for an active employee", () => {
    render(
      <EmployeeTable
        filteredEmployees={mockEmployees}
        openEditModal={mockOpenEditModal}
        openDeleteModal={mockOpenDeleteModal}
      />
    );
    const deactivateButton = screen.getAllByRole("button", { "aria-label": /cancel/i })[0];
    fireEvent.click(deactivateButton);
    expect(mockOpenDeleteModal).toHaveBeenCalledWith(mockEmployees[0]);
  });

  it("calls openDeleteModal with the correct employee object when the activate button is clicked for an inactive employee", () => {
    render(
      <EmployeeTable
        filteredEmployees={mockEmployees}
        openEditModal={mockOpenEditModal}
        openDeleteModal={mockOpenDeleteModal}
      />
    );
    const activateButton = screen.getAllByRole("button", { "aria-label": /add/i })[0];
    fireEvent.click(activateButton);
    expect(mockOpenDeleteModal).toHaveBeenCalledWith(mockEmployees[1]);
  });

  it("renders the correct action icons based on employee status", () => {
    render(
      <EmployeeTable
        filteredEmployees={mockEmployees}
        openEditModal={mockOpenEditModal}
        openDeleteModal={mockOpenDeleteModal}
      />
    );
    expect(screen.getByTestId("edit-icon")).toBeInTheDocument();
    expect(screen.getByTestId("cancel-icon")).toBeInTheDocument(); // For the active employee

    const inactiveRow = screen.getByText("Jane Smith").closest("tr");
    expect(inactiveRow.querySelector('[data-testid="add-icon"]')).toBeInTheDocument();
  });

  it("renders the index correctly", () => {
    render(
      <EmployeeTable
        filteredEmployees={mockEmployees}
        openEditModal={mockOpenEditModal}
        openDeleteModal={mockOpenDeleteModal}
      />
    );
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });
});