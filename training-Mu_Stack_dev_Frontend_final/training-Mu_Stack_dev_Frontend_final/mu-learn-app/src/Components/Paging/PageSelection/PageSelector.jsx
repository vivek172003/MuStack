import React from "react";
import PropTypes from "prop-types";
import { FaBars } from "../../../assets/AssetsImport";

const ItemsPerPageSelector = ({ itemsPerPage, onChange }) => {
  // Common page size options
  const options = [5, 10, 15, 20, 50];

  // Handle change with validation
  const handleChange = (value) => {
    const numValue = Number(value);
    if (!isNaN(numValue) && numValue > 0) {
      onChange(numValue);
    }
  };

  return (
    <div className="flex items-center text-sm text-gray-300">
      <label htmlFor="itemsPerPage" className="mr-2 flex items-center">
        <FaBars className="mr-1 text-purple-500" />
        <span>Items per page:</span>
      </label>
      <select
        id="itemsPerPage"
        value={itemsPerPage}
        onChange={(e) => handleChange(e.target.value)}
        className=" cursor-pointer bg-gray-700 border border-gray-600 rounded py-1 px-1 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white"
        aria-label="Number of items to display per page"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
};

ItemsPerPageSelector.propTypes = {
  itemsPerPage: PropTypes.number.isRequired,
  onChange: PropTypes.func.isRequired,
};

export default ItemsPerPageSelector;
