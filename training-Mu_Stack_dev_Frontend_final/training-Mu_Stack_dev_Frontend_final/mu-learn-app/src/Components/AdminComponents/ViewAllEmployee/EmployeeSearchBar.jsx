import React, { useState } from "react";
import PropTypes from "prop-types";
import { BiSearch, BiX } from "react-icons/bi";

const EmployeeSearchBar = ({ setFilteredEmployees, clearSearch }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [searchType, setSearchType] = useState("name"); // Default search type

  // Handle search when button is clicked
  const handleSearchClick = () => {
    if (searchTerm.trim()) {
      // Pass both search term and type to parent component
      setFilteredEmployees({
        term: searchTerm.trim(),
        type: searchType,
      });
    }
  };

  // Allow search when pressing Enter in the input field
  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      handleSearchClick();
    }
  };

  // Handle clear search
  const handleClearSearch = () => {
    setSearchTerm("");
    clearSearch();
  };

  return (
    <div className="mb-6">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="sm:w-48">
          <label
            htmlFor="search-type"
            className="block text-sm font-medium text-gray-300 mb-1"
          >
            Search By
          </label>
          <select
            id="search-type"
            className=" cursor-pointer w-full rounded-md border bg-gray-700 text-gray-100 px-3 py-2"
            value={searchType}
            onChange={(e) => setSearchType(e.target.value)}
          >
            <option value="name">Name</option>
            <option value="employeeID">Employee ID</option>
            <option value="email">Email</option>
            <option value="role">Role</option>
          </select>
        </div>

        <div className="flex-grow">
          <label
            htmlFor="search"
            className="block text-sm font-medium text-gray-300 mb-1"
          >
            Search Employees
          </label>
          <div className="flex">
            <input
              type="text"
              id="search"
              className="w-full rounded-l-md border-r-0 border bg-gray-700 text-gray-100 px-3 py-2"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button
              onClick={handleSearchClick}
              className=" cursor-pointer bg-blue-600 hover:bg-blue-700 text-white px-4 flex items-center"
              aria-label="Search"
            >
              <BiSearch size={20} />
            </button>
            <button
              onClick={handleClearSearch}
              className=" cursor-pointer bg-gray-600 hover:bg-gray-700 text-white px-4 rounded-r-md flex items-center"
              aria-label="Clear Search"
              title="Clear Search"
            >
              <BiX size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

EmployeeSearchBar.propTypes = { 
  setFilteredEmployees: PropTypes.func.isRequired,
  clearSearch: PropTypes.func.isRequired,
};

export default EmployeeSearchBar;
