import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import EmployeeSearchBar from "./EmployeeSearchBar";

describe("EmployeeSearchBar", () => {
  const mockSetFilteredEmployees = vi.fn();
  const mockClearSearch = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the component with search input, select, and buttons", () => {
    render(
      <EmployeeSearchBar
        setFilteredEmployees={mockSetFilteredEmployees}
        clearSearch={mockClearSearch}
      />
    );
    expect(screen.getByLabelText("Search By")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Search By" })).toBeInTheDocument();
    expect(screen.getByLabelText("Search Employees")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search...")).toBeInTheDocument();
    expect(screen.getByRole("button", { "aria-label": "Search" })).toBeInTheDocument();
    expect(screen.getByRole("button", { "aria-label": "Clear Search" })).toBeInTheDocument();
  });

  it("sets the initial search term to an empty string", () => {
    render(
      <EmployeeSearchBar
        setFilteredEmployees={mockSetFilteredEmployees}
        clearSearch={mockClearSearch}
      />
    );
    const searchInput = screen.getByPlaceholderText("Search...");
    expect(searchInput.value).toBe("");
  });

  it("sets the initial search type to 'name'", () => {
    render(
      <EmployeeSearchBar
        setFilteredEmployees={mockSetFilteredEmployees}
        clearSearch={mockClearSearch}
      />
    );
    const searchTypeSelect = screen.getByRole("combobox", { name: "Search By" });
    expect(searchTypeSelect.value).toBe("name");
  });

  it("updates the search term state when the input value changes", () => {
    render(
      <EmployeeSearchBar
        setFilteredEmployees={mockSetFilteredEmployees}
        clearSearch={mockClearSearch}
      />
    );
    const searchInput = screen.getByPlaceholderText("Search...");
    fireEvent.change(searchInput, { target: { value: "test" } });
    expect(searchInput.value).toBe("test");
  });

  it("updates the search type state when the select value changes", () => {
    render(
      <EmployeeSearchBar
        setFilteredEmployees={mockSetFilteredEmployees}
        clearSearch={mockClearSearch}
      />
    );
    const searchTypeSelect = screen.getByRole("combobox", { name: "Search By" });
    fireEvent.change(searchTypeSelect, { target: { value: "employeeID" } });
    expect(searchTypeSelect.value).toBe("employeeID");
  });

  it("calls setFilteredEmployees with the search term and type when the search button is clicked and the term is not empty", () => {
    render(
      <EmployeeSearchBar
        setFilteredEmployees={mockSetFilteredEmployees}
        clearSearch={mockClearSearch}
      />
    );
    const searchInput = screen.getByPlaceholderText("Search...");
    fireEvent.change(searchInput, { target: { value: "john" } });
    const searchButton = screen.getByRole("button", { "aria-label": "Search" });
    fireEvent.click(searchButton);
    expect(mockSetFilteredEmployees).toHaveBeenCalledWith({ term: "john", type: "name" });
  });

  it("does not call setFilteredEmployees when the search button is clicked and the search term is empty", () => {
    render(
      <EmployeeSearchBar
        setFilteredEmployees={mockSetFilteredEmployees}
        clearSearch={mockClearSearch}
      />
    );
    const searchButton = screen.getByRole("button", { "aria-label": "Search" });
    fireEvent.click(searchButton);
    expect(mockSetFilteredEmployees).not.toHaveBeenCalled();
  });

  it("calls setFilteredEmployees with the search term and currently selected type when the search button is clicked", () => {
    render(
      <EmployeeSearchBar
        setFilteredEmployees={mockSetFilteredEmployees}
        clearSearch={mockClearSearch}
      />
    );
    const searchInput = screen.getByPlaceholderText("Search...");
    fireEvent.change(searchInput, { target: { value: "123" } });
    const searchTypeSelect = screen.getByRole("combobox", { name: "Search By" });
    fireEvent.change(searchTypeSelect, { target: { value: "employeeID" } });
    const searchButton = screen.getByRole("button", { "aria-label": "Search" });
    fireEvent.click(searchButton);
    expect(mockSetFilteredEmployees).toHaveBeenCalledWith({ term: "123", type: "employeeID" });
  });

  it("calls setFilteredEmployees when Enter key is pressed in the input field and the term is not empty", () => {
    render(
      <EmployeeSearchBar
        setFilteredEmployees={mockSetFilteredEmployees}
        clearSearch={mockClearSearch}
      />
    );
    const searchInput = screen.getByPlaceholderText("Search...");
    fireEvent.change(searchInput, { target: { value: "jane" } });
    fireEvent.keyDown(searchInput, { key: "Enter" });
    expect(mockSetFilteredEmployees).toHaveBeenCalledWith({ term: "jane", type: "name" });
  });

  it("does not call setFilteredEmployees when Enter key is pressed and the search term is empty", () => {
    render(
      <EmployeeSearchBar
        setFilteredEmployees={mockSetFilteredEmployees}
        clearSearch={mockClearSearch}
      />
    );
    const searchInput = screen.getByPlaceholderText("Search...");
    fireEvent.keyDown(searchInput, { key: "Enter" });
    expect(mockSetFilteredEmployees).not.toHaveBeenCalled();
  });

  it("calls clearSearch and resets the search term when the clear button is clicked", () => {
    render(
      <EmployeeSearchBar
        setFilteredEmployees={mockSetFilteredEmployees}
        clearSearch={mockClearSearch}
      />
    );
    const searchInput = screen.getByPlaceholderText("Search...");
    fireEvent.change(searchInput, { target: { value: "old term" } });
    const clearButton = screen.getByRole("button", { "aria-label": "Clear Search" });
    fireEvent.click(clearButton);
    expect(mockClearSearch).toHaveBeenCalledTimes(1);
    expect(searchInput.value).toBe("");
  });

  it("renders the search type select with the correct options", () => {
    render(
      <EmployeeSearchBar
        setFilteredEmployees={mockSetFilteredEmployees}
        clearSearch={mockClearSearch}
      />
    );
    const searchTypeSelect = screen.getByRole("combobox", { name: "Search By" });
    expect(searchTypeSelect.children.length).toBe(4);
    expect(searchTypeSelect.children[0].value).toBe("name");
    expect(searchTypeSelect.children[0].textContent).toBe("Name");
    expect(searchTypeSelect.children[1].value).toBe("employeeID");
    expect(searchTypeSelect.children[1].textContent).toBe("Employee ID");
    expect(searchTypeSelect.children[2].value).toBe("email");
    expect(searchTypeSelect.children[2].textContent).toBe("Email");
    expect(searchTypeSelect.children[3].value).toBe("role");
    expect(searchTypeSelect.children[3].textContent).toBe("Role");
  });
});