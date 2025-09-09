import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import Pagination from "./Pagination";
import { ChevronLeft, ChevronRight } from "../../../assets/AssetsImport"; // Mocked import

// Mock the assets import
vi.mock("../../../assets/AssetsImport", () => ({
  ChevronLeft: () => <svg data-testid="chevron-left" />,
  ChevronRight: () => <svg data-testid="chevron-right" />,
}));

describe("Pagination", () => {
  const mockOnPageChange = vi.fn();

  it("renders the pagination component with previous and next buttons", () => {
    render(
      <Pagination currentPage={1} totalPages={5} onPageChange={mockOnPageChange} />
    );
    expect(screen.getByRole("button", { "aria-label": "Previous page" })).toBeInTheDocument();
    expect(screen.getByRole("button", { "aria-label": "Next page" })).toBeInTheDocument();
  });

  it("disables the previous button on the first page", () => {
    render(
      <Pagination currentPage={1} totalPages={5} onPageChange={mockOnPageChange} />
    );
    expect(screen.getByRole("button", { "aria-label": "Previous page" })).toBeDisabled();
    expect(screen.getByRole("button", { "aria-label": "Next page" })).toBeEnabled();
  });

  it("disables the next button on the last page", () => {
    render(
      <Pagination currentPage={5} totalPages={5} onPageChange={mockOnPageChange} />
    );
    expect(screen.getByRole("button", { "aria-label": "Previous page" })).toBeEnabled();
    expect(screen.getByRole("button", { "aria-label": "Next page" })).toBeDisabled();
  });

  it("renders the correct page numbers when totalPages is small", () => {
    render(
      <Pagination currentPage={2} totalPages={3} onPageChange={mockOnPageChange} />
    );
    expect(screen.getByRole("button", { "aria-label": "Page 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { "aria-label": "Page 2", "aria-current": "page" })).toBeInTheDocument();
    expect(screen.getByRole("button", { "aria-label": "Page 3" })).toBeInTheDocument();
    expect(screen.queryByText("...")).toBeNull();
  });

  it("renders the correct page numbers with ellipsis when totalPages is large and current page is in the middle", () => {
    render(
      <Pagination currentPage={5} totalPages={10} onPageChange={mockOnPageChange} />
    );
    expect(screen.getByRole("button", { "aria-label": "Page 1" })).toBeInTheDocument();
    expect(screen.getByText("...")).toBeInTheDocument();
    expect(screen.getByRole("button", { "aria-label": "Page 4" })).toBeInTheDocument();
    expect(screen.getByRole("button", { "aria-label": "Page 5", "aria-current": "page" })).toBeInTheDocument();
    expect(screen.getByRole("button", { "aria-label": "Page 6" })).toBeInTheDocument();
    expect(screen.getByText("...", { exact: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { "aria-label": "Page 10" })).toBeInTheDocument();
  });

  it("renders the correct page numbers with ellipsis when totalPages is large and current page is near the start", () => {
    render(
      <Pagination currentPage={2} totalPages={10} onPageChange={mockOnPageChange} />
    );
    expect(screen.getByRole("button", { "aria-label": "Page 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { "aria-label": "Page 2", "aria-current": "page" })).toBeInTheDocument();
    expect(screen.getByRole("button", { "aria-label": "Page 3" })).toBeInTheDocument();
    expect(screen.getByText("...")).toBeInTheDocument();
    expect(screen.getByRole("button", { "aria-label": "Page 10" })).toBeInTheDocument();
  });

  it("renders the correct page numbers with ellipsis when totalPages is large and current page is near the end", () => {
    render(
      <Pagination currentPage={9} totalPages={15} onPageChange={mockOnPageChange} />
    );
    expect(screen.getByRole("button", { "aria-label": "Page 1" })).toBeInTheDocument();
    expect(screen.getByText("...")).toBeInTheDocument();
    expect(screen.getByRole("button", { "aria-label": "Page 8" })).toBeInTheDocument();
    expect(screen.getByRole("button", { "aria-label": "Page 9", "aria-current": "page" })).toBeInTheDocument();
    expect(screen.getByRole("button", { "aria-label": "Page 10" })).toBeInTheDocument();
    expect(screen.getByText("...", { exact: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { "aria-label": "Page 15" })).toBeInTheDocument();
  });

  it("calls onPageChange with the correct page number when a page button is clicked", () => {
    render(
      <Pagination currentPage={2} totalPages={5} onPageChange={mockOnPageChange} />
    );
    const pageThreeButton = screen.getByRole("button", { "aria-label": "Page 3" });
    fireEvent.click(pageThreeButton);
    expect(mockOnPageChange).toHaveBeenCalledWith(3);
  });

  it("calls onPageChange with the previous page number when the previous button is clicked", () => {
    render(
      <Pagination currentPage={3} totalPages={5} onPageChange={mockOnPageChange} />
    );
    const prevButton = screen.getByRole("button", { "aria-label": "Previous page" });
    fireEvent.click(prevButton);
    expect(mockOnPageChange).toHaveBeenCalledWith(2);
  });

  it("calls onPageChange with the next page number when the next button is clicked", () => {
    render(
      <Pagination currentPage={2} totalPages={5} onPageChange={mockOnPageChange} />
    );
    const nextButton = screen.getByRole("button", { "aria-label": "Next page" });
    fireEvent.click(nextButton);
    expect(mockOnPageChange).toHaveBeenCalledWith(3);
  });

  it("does not render pagination if totalPages is 1 or less", () => {
    render(
      <Pagination currentPage={1} totalPages={1} onPageChange={mockOnPageChange} />
    );
    expect(screen.queryByRole("navigation")).toBeNull();

    render(
      <Pagination currentPage={1} totalPages={0} onPageChange={mockOnPageChange} />
    );
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("renders the chevron icons", () => {
    render(
      <Pagination currentPage={2} totalPages={5} onPageChange={mockOnPageChange} />
    );
    expect(screen.getByTestId("chevron-left")).toBeInTheDocument();
    expect(screen.getByTestId("chevron-right")).toBeInTheDocument();
  });
});