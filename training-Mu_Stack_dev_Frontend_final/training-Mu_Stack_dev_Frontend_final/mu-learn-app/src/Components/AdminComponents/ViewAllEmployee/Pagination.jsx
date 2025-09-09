import React from "react";
import PropTypes from "prop-types";
import { ChevronLeft, ChevronRight } from "../../../assets/AssetsImport";

const Pagination = ({ currentPage, totalPages, onPageChange }) => {
  const getPageNumbers = () => {
    const pageNumbers = [];
    pageNumbers.push(1);

    for (
      let i = Math.max(2, currentPage - 1);
      i <= Math.min(totalPages - 1, currentPage + 1);
      i++
    ) {
      if (!pageNumbers.includes(i)) {
        pageNumbers.push(i);
      }
    }

    if (totalPages > 1 && !pageNumbers.includes(totalPages)) {
      pageNumbers.push(totalPages);
    }

    return pageNumbers.sort((a, b) => a - b);
  };

  const pageNumbers = getPageNumbers();

  if (totalPages <= 1) return null;

  return (
    <div className="flex justify-center mt-8">
      <nav className="inline-flex items-center space-x-1">
        {/* Previous button */}
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className={`flex items-center justify-center w-10 h-10 rounded-full transition-all duration-200 ${
            currentPage === 1
              ? "text-gray-300 cursor-not-allowed"
              : "text-gray-100 hover:bg-gray-100 hover:text-black"
          }`}
          aria-label="Previous page"
        >
          <ChevronLeft />
        </button>

        {/* Page numbers */}
        <div className="inline-flex space-x-1">
          {pageNumbers.map((number, index) => (
            <React.Fragment key={number}>
              {index > 0 && pageNumbers[index - 1] !== number - 1 && (
                <span className="flex items-center justify-center w-10 h-10 text-gray-500">
                  &hellip;
                </span>
              )}
              <button
                onClick={() => onPageChange(number)}
                className={`flex items-center justify-center w-10 h-10 rounded-full text-sm font-medium transition-all duration-200 ${
                  currentPage === number
                    ? "bg-blue-600 text-white shadow-md"
                    : "text-gray-100 hover:bg-gray-100 hover:text-black"
                }`}
                aria-label={`Page ${number}`}
                aria-current={currentPage === number ? "page" : undefined}
              >
                {number}
              </button>
            </React.Fragment>
          ))}
        </div>

        {/* Next button */}
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className={`flex items-center justify-center w-10 h-10 rounded-full transition-all duration-200 ${
            currentPage === totalPages
              ? "text-gray-300 cursor-not-allowed"
              : "text-gray-100 hover:bg-gray-100 hover:text-black"
          }`}
          aria-label="Next page"
        >
          <ChevronRight />
        </button>
      </nav>
    </div>
  );
};

// ✅ Prop validation
Pagination.propTypes = {
  currentPage: PropTypes.number.isRequired,
  totalPages: PropTypes.number.isRequired,
  onPageChange: PropTypes.func.isRequired,
};

export default Pagination;
