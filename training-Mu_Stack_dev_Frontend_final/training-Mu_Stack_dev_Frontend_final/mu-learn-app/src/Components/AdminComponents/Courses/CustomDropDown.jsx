import React, { useState, useEffect, useRef } from "react";
import PropTypes from "prop-types";
const CustomDropdown = ({
  options,
  value,
  onChange,
  placeholder = "Select an option",
  className = "",
  error = null,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef(null);

  // Get the selected option's label to display
  const selectedOption = options.find((option) => option.value === value);
  const displayValue = selectedOption ? selectedOption.label : placeholder;

  // Filter options based on search term
  const filteredOptions = options.filter((option) =>
    option.label.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle option selection
  const handleSelect = (optionValue) => {
    onChange({ target: { value: optionValue } });
    setIsOpen(false);
    setSearchTerm("");
  };

  return (
    <div className={`relative w-full ${className}`} ref={dropdownRef}>
      <button
        type="button"
        className={`flex justify-between items-center w-full p-2 rounded-lg bg-gray-700 text-white cursor-pointer ${
          error ? "border border-red-500" : ""
        }`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span
          className={`${
            !selectedOption ? "text-gray-400" : "text-white"
          } truncate`}
        >
          {displayValue}
        </span>
        <svg
          className={`w-4 h-4 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path
            fillRule="evenodd"
            d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {error && <p className="text-red-500 text-sm mt-1">{error}</p>}

      {isOpen && (
        <div className="absolute z-10 w-full mt-1 bg-gray-700 rounded-lg shadow-lg max-h-60 overflow-auto">
          <div className="sticky top-0 bg-gray-700 p-2 border-b border-gray-600">
            <input
              type="text"
              placeholder="Search..."
              className="w-full p-2 rounded-lg bg-gray-600 text-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          <div className="py-1">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <button
                  type="button"
                  key={option.value}
                  className={`px-4 py-2 hover:bg-gray-600 cursor-pointer ${
                    option.value === value ? "bg-purple-700" : ""
                  }`}
                  onClick={() => handleSelect(option.value)}
                >
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                      option.value === value
                        ? "bg-purple-700 text-white"
                        : "bg-purple-200 text-purple-800"
                    }`}
                  >
                    {option.label}
                  </span>
                </button>
              ))
            ) : (
              <div className="px-4 py-2 text-gray-400">No options found</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
CustomDropdown.propTypes = {
  options: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
    })
  ).isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string,
  className: PropTypes.string,
  error: PropTypes.string,
};
export default CustomDropdown;
