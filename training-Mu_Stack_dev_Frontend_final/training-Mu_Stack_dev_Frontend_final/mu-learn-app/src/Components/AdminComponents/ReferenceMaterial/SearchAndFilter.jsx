import React from "react";
import PropTypes from "prop-types";

const SearchAndFilter = ({
  courseNames,
  courseFilter,
  setCourseFilter,
  searchQuery,
  setSearchQuery,
  showInactive,
  setShowInactive,
}) => {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          className="p-2 border rounded bg-gray-700 text-white border-gray-600 w-full sm:w-auto cursor-pointer"
        >
          {courseNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2 mt-2 sm:mt-0">
          <div className="relative rounded-md bg-gray-800 p-0.5">
            <div className="flex">
              <button
                onClick={() => setShowInactive(false)}
                className={`py-1 px-3 text-sm font-medium rounded-md relative z-10 transition-all duration-200 ${
                  !showInactive
                    ? "bg-purple-600 text-white"
                    : "bg-transparent text-gray-300 cursor-pointer"
                }`}
              >
                Active
              </button>
              <button
                onClick={() => setShowInactive(true)}
                className={`py-1 px-3 text-sm font-medium rounded-md relative z-10 transition-all duration-200 ${
                  showInactive
                    ? "bg-purple-600 text-white"
                    : "bg-transparent text-gray-300 cursor-pointer"
                }`}
              >
                Inactive
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full sm:w-auto mt-2 sm:mt-0">
        <input
          type="text"
          placeholder="Search materials..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="p-2 border rounded bg-gray-700 text-white border-gray-600 w-full"
        />
      </div>
    </div>
  );
};

SearchAndFilter.propTypes = {
  courseNames: PropTypes.array.isRequired,
  courseFilter: PropTypes.string.isRequired,
  setCourseFilter: PropTypes.func.isRequired,
  searchQuery: PropTypes.string.isRequired,
  setSearchQuery: PropTypes.func.isRequired,
  showInactive: PropTypes.bool.isRequired,
  setShowInactive: PropTypes.func.isRequired,
};

export default SearchAndFilter;
