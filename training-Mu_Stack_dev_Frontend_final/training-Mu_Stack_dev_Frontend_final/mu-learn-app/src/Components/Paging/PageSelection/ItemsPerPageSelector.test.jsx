import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import ItemsPerPageSelector from "./PageSelector";
import React from "react";

// Mock the icon component
vi.mock("../../../assets/AssetsImport", () => ({
  FaBars: () => <span data-testid="fa-bars-icon" />,
}));

describe("ItemsPerPageSelector", () => {
  let onChangeMock;

  beforeEach(() => {
    // Create a fresh mock function for each test
    onChangeMock = vi.fn();
  });

  it("renders correctly with default props", () => {
    const { getByText, getByTestId, getByRole } = render(
      <ItemsPerPageSelector itemsPerPage={10} onChange={onChangeMock} />
    );

    // Check if the label is rendered
    const labelElement = getByText("Items per page:");
    expect(labelElement).toBeDefined();

    // Check if the icon is rendered
    const iconElement = getByTestId("fa-bars-icon");
    expect(iconElement).toBeDefined();

    // Check if the select element is rendered with correct value
    const selectElement = getByRole("combobox");
    expect(selectElement).toBeDefined();
    expect(selectElement.value).toBe("10");

    // Check if all options are rendered
    const options = selectElement.querySelectorAll("option");
    expect(options.length).toBe(5); // 5 options: 5, 10, 15, 20, 50

    // Verify option values
    const optionValues = Array.from(options).map((option) => option.value);
    expect(optionValues).toEqual(["5", "10", "15", "20", "50"]);
  });

  it("calls onChange with the new value when a different option is selected", () => {
    const { getByRole } = render(
      <ItemsPerPageSelector itemsPerPage={10} onChange={onChangeMock} />
    );

    const selectElement = getByRole("combobox");

    // Change the value to 20
    fireEvent.change(selectElement, { target: { value: "20" } });

    // Check if onChange was called with the correct value
    expect(onChangeMock).toHaveBeenCalledTimes(1);
    expect(onChangeMock).toHaveBeenCalledWith(20);
  });

  it("calls onChange with the correct numeric value even when passed as string", () => {
    const { getByRole } = render(
      <ItemsPerPageSelector itemsPerPage={10} onChange={onChangeMock} />
    );

    const selectElement = getByRole("combobox");

    // Change the value to "15" (as a string)
    fireEvent.change(selectElement, { target: { value: "15" } });

    // Check if onChange was called with numeric 15
    expect(onChangeMock).toHaveBeenCalledWith(15);
  });

  it("does not call onChange when value is not a valid number", () => {
    const { getByRole } = render(
      <ItemsPerPageSelector itemsPerPage={10} onChange={onChangeMock} />
    );

    const selectElement = getByRole("combobox");

    // This shouldn't happen with select elements but testing handleChange logic
    // Mock a direct call that would pass invalid input
    fireEvent.change(selectElement, { target: { value: "invalid" } });

    // onChange should not be called
    expect(onChangeMock).not.toHaveBeenCalled();
  });

  it("does not call onChange when value is negative", () => {
    const { getByRole } = render(
      <ItemsPerPageSelector itemsPerPage={10} onChange={onChangeMock} />
    );

    const selectElement = getByRole("combobox");

    // Again testing the validation logic in handleChange
    fireEvent.change(selectElement, { target: { value: "-5" } });

    // onChange should not be called
    expect(onChangeMock).not.toHaveBeenCalled();
  });

  it("has the correct accessibility attributes", () => {
    const { getByRole, getByText } = render(
      <ItemsPerPageSelector itemsPerPage={10} onChange={onChangeMock} />
    );

    const selectElement = getByRole("combobox");
    expect(selectElement.getAttribute("aria-label")).toBe(
      "Number of items to display per page"
    );

    // Check label association
    const label = getByText("Items per page:").closest("label");
    expect(label.getAttribute("for")).toBe("itemsPerPage");
    expect(selectElement.getAttribute("id")).toBe("itemsPerPage");
  });

  it("applies the correct styling classes", () => {
    const { getByRole } = render(
      <ItemsPerPageSelector itemsPerPage={10} onChange={onChangeMock} />
    );

    const selectElement = getByRole("combobox");
    const classNames = selectElement.className.split(" ");

    expect(classNames.includes("bg-gray-700")).toBe(true);
    expect(classNames.includes("border-gray-600")).toBe(true);
    expect(classNames.includes("rounded")).toBe(true);
    expect(classNames.includes("focus:ring-purple-500")).toBe(true);
  });

  it("renders with a different itemsPerPage value", () => {
    const { getByRole } = render(
      <ItemsPerPageSelector itemsPerPage={50} onChange={onChangeMock} />
    );

    const selectElement = getByRole("combobox");
    expect(selectElement.value).toBe("50");
  });
});
