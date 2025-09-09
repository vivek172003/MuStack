import React, { useState } from "react";
import PropTypes from "prop-types";
import { FaSearch } from "react-icons/fa";

const SearchBar = ({
  searchTerm,
  searchField,
  setSearchField,
  onSearch,
  isLoading
}) => {
  const [localSearchTerm, setLocalSearchTerm] = useState(searchTerm);
  
  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSearch && typeof onSearch === 'function') {
      console.log(`SearchBar: submitting search for "${localSearchTerm}" in field "${searchField}"`);
      onSearch(localSearchTerm, searchField);
    } else {
      console.warn('SearchBar: onSearch prop is missing or not a function');
    }
  };
  return (
    <form onSubmit={handleSubmit} className="flex mb-4">
      {/* Existing inputs */}
      <div className="relative flex-grow mr-2">
        <input
          type="text"
          placeholder="Search..."
          value={localSearchTerm}
          onChange={(e) => setLocalSearchTerm(e.target.value)}
          className="w-full p-2 pl-8 bg-gray-700 border border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-200"
          disabled={isLoading}
        />
        <FaSearch className="absolute left-2.5 top-3 text-gray-400" />
      </div>
      
      {/* Existing select */}
      <select
        value={searchField}
        onChange={(e) => setSearchField(e.target.value)}
        className="p-2 bg-gray-700 border border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-200 mr-2"
        disabled={isLoading}
      >
        <option value="userRequestID">Request ID</option>
        <option value="employeeID">Employee ID</option>
        <option value="employeeName">Employee Name</option>
        <option value="email">Email</option>
      </select>
      
      {/* Submit button */}
      <button
        type="submit"
        className={`px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 ${
          isLoading ? "opacity-50 cursor-not-allowed" : ""
        }`}
        disabled={isLoading}
      >
        {isLoading ? "Searching..." : "Search"}
      </button>
    </form>
  );
};

SearchBar.propTypes = {
  searchTerm: PropTypes.string.isRequired,
  searchField: PropTypes.string.isRequired,
  setSearchField: PropTypes.func.isRequired,
  onSearch: PropTypes.func,
  isLoading: PropTypes.bool
};

SearchBar.defaultProps = {
  isLoading: false
};

export default SearchBar;