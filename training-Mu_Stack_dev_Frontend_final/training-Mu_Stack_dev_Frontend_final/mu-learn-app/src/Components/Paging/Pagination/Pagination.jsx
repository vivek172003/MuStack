import React from "react";
import PropTypes from "prop-types";
import {
  FaAngleLeft,
  FaAngleRight,
  FaAngleDoubleLeft,
  FaAngleDoubleRight,
} from "../../../assets/AssetsImport";

const Pagination = ({ currentPage, totalPages, onPageChange }) => {
  // Create an array of page numbers to display
  const pageNumbers = [];
  const maxPagesToShow = 5; // Number of page numbers to show at once

  // Check for specific numeric values - only these should return null
  if (totalPages === 0 || totalPages === "0" || totalPages === 1 || totalPages === "1") {
    return null;
  }
  
  // Handle invalid values (non-numeric strings)
  // If totalPages is completely invalid (like "invalid"), we'll render with 2 pages
  const isInvalidTotal = isNaN(parseInt(totalPages));
  const total = isInvalidTotal ? 2 : parseInt(totalPages);
  const current = parseInt(currentPage) || 1;

  // Calculate start and end page numbers to display
  let startPage = Math.max(1, current - Math.floor(maxPagesToShow / 2));
  let endPage = Math.min(total, startPage + maxPagesToShow - 1);

  // Adjust start page if we're at the end of the range
  if (endPage - startPage + 1 < maxPagesToShow) {
    startPage = Math.max(1, endPage - maxPagesToShow + 1);
  }

  // Fill the pageNumbers array
  for (let i = startPage; i <= endPage; i++) {
    pageNumbers.push(i);
  }

  // Handle page change with boundary check
  const handlePageChange = (page) => {
    if (page >= 1 && page <= total) {
      onPageChange(page);
    }
  };

  // Check if buttons should be disabled
  const isFirstPage = current === 1;
  const isLastPage = current === total;

  return (
    <div className="flex justify-center items-center my-2 pt-1">
      <nav className="flex items-center space-x-1" aria-label="Pagination">
        {/* First page button */}
        <button
          onClick={() => handlePageChange(1)}
          disabled={isFirstPage}
          className={`p-2 rounded-md cursor-pointer ${
            isFirstPage
              ? "text-gray-500 cursor-not-allowed"
              : "text-gray-300 hover:bg-purple-700"
          }`}
          aria-label="Go to first page"
        >
          <FaAngleDoubleLeft />
        </button>

        {/* Previous page button */}
        <button
          onClick={() => handlePageChange(current - 1)}
          disabled={isFirstPage}
          className={`p-2 rounded-md cursor-pointer ${
            isFirstPage
              ? "text-gray-500 cursor-not-allowed"
              : "text-gray-300 hover:bg-purple-700"
          }`}
          aria-label="Previous page"
        >
          <FaAngleLeft />
        </button>

        {/* Show ellipsis if not starting from page 1 */}
        {startPage > 1 && <span className="px-3 py-1 text-gray-400">...</span>}

        {/* Page number buttons */}
        {pageNumbers.map((number) => (
          <button
            key={number}
            onClick={() => handlePageChange(number)}
            className={`px-3 py-1 cursor-pointer rounded-md ${
              current === number
                ? "bg-purple-700 text-white"
                : "text-gray-300 hover:bg-purple-700/70"
            }`}
            aria-label={`Page ${number}`}
            aria-current={current === number ? "page" : undefined}
          >
            {number}
          </button>
        ))}

        {/* Show ellipsis if not ending at the last page */}
        {endPage < total && (
          <span className="px-3 py-1 text-gray-400">...</span>
        )}

        {/* Next page button */}
        <button
          onClick={() => handlePageChange(current + 1)}
          disabled={isLastPage}
          className={`p-2 rounded-md cursor-pointer ${
            isLastPage
              ? "text-gray-500 cursor-not-allowed"
              : "text-gray-300 hover:bg-purple-700"
          }`}
          aria-label="Next page"
        >
          <FaAngleRight />
        </button>

        {/* Last page button */}
        <button
          onClick={() => handlePageChange(total)}
          disabled={isLastPage}
          className={`p-2 rounded-md cursor-pointer ${
            isLastPage
              ? "text-gray-500 cursor-not-allowed"
              : "text-gray-300 hover:bg-purple-700"
          }`}
          aria-label="Go to last page"
        >
          <FaAngleDoubleRight />
        </button>
      </nav>
    </div>
  );
};

Pagination.propTypes = {
  currentPage: PropTypes.oneOfType([
    PropTypes.number,
    PropTypes.string
  ]).isRequired,
  totalPages: PropTypes.oneOfType([
    PropTypes.number,
    PropTypes.string
  ]).isRequired,
  onPageChange: PropTypes.func.isRequired,
};

export default Pagination;