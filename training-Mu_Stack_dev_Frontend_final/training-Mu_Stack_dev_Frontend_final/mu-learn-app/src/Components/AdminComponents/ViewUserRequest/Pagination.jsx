import React from "react";
import PropTypes from "prop-types";
import { 
  FaAngleLeft, 
  FaAngleRight, 
  FaAngleDoubleLeft, 
  FaAngleDoubleRight 
} from "react-icons/fa";

const Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
  maxPageNumbers = 5,
}) => {
  // Ensure currentPage and totalPages are numbers
  const current = parseInt(currentPage) || 1;
  const total = parseInt(totalPages) || 1;
  
  // Don't render pagination if there's only one page or no items
  if (total <= 1) {
    return null;
  }

  // Calculate which page numbers to show
  let startPage = Math.max(1, current - Math.floor(maxPageNumbers / 2));
  let endPage = startPage + maxPageNumbers - 1;

  if (endPage > total) {
    endPage = total;
    startPage = Math.max(1, endPage - maxPageNumbers + 1);
  }

  const pageNumbers = [];
  for (let i = startPage; i <= endPage; i++) {
    pageNumbers.push(i);
  }

  // Handle page change with debugging
  const handlePageClick = (pageNumber) => {
    console.log(`Pagination: clicked page ${pageNumber}, current is ${current}`);
    
    if (pageNumber !== current && pageNumber >= 1 && pageNumber <= total) {
      console.log(`Pagination: calling onPageChange with ${pageNumber}`);
      onPageChange(pageNumber);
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
          onClick={() => handlePageClick(1)}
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
          onClick={() => handlePageClick(current - 1)}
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
            onClick={() => handlePageClick(number)}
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

        {/* Show ellipsis if not ending at last page */}
        {endPage < total && (
          <span className="px-3 py-1 text-gray-400">...</span>
        )}

        {/* Next page button */}
        <button
          onClick={() => handlePageClick(current + 1)}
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
          onClick={() => handlePageClick(total)}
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
  currentPage: PropTypes.number.isRequired,
  totalPages: PropTypes.number.isRequired,
  onPageChange: PropTypes.func.isRequired,
  maxPageNumbers: PropTypes.number,
};

export default Pagination;