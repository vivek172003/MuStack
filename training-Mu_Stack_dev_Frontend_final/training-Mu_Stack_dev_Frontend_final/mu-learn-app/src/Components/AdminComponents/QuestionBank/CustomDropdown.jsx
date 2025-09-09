// CustomDropdown.jsx
import React, { useEffect, useState, useRef } from "react";
import ReactDOM from "react-dom";
import PropTypes from "prop-types";

const CustomDropdown = ({
  options,
  value,
  onChange,
  placeholder,
  disabled,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState("");
  const [menuPosition, setMenuPosition] = useState({
    top: 0,
    left: 0,
    width: 0,
  });
  const dropdownRef = useRef(null);

  // Find the label for the current value
  useEffect(() => {
    const selected = options.find((opt) => opt.value === value);
    setSelectedLabel(selected ? selected.label : placeholder);
  }, [value, options, placeholder]);

  // Update position when dropdown opens or window resizes
  useEffect(() => {
    const updatePosition = () => {
      if (dropdownRef.current) {
        const rect = dropdownRef.current.getBoundingClientRect();

        // Always position below the dropdown button for consistency
        setMenuPosition({
          top: rect.bottom + 5,
          left: rect.left,
          width: rect.width,
          maxHeight: Math.min(300, window.innerHeight - rect.bottom - 20),
          openUpward: false,
        });
      }
    };

    if (isOpen) {
      updatePosition();
      window.addEventListener("resize", updatePosition);
      window.addEventListener("scroll", updatePosition);
    }

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition);
    };
  }, [isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      const dropdownMenu = document.getElementById("dropdown-menu-portal");

      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target) &&
        !dropdownMenu?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Render dropdown menu with portal
  const renderDropdownMenu = () => {
    if (!isOpen || disabled) return null;

    const menuContent = (
      <div
        id="dropdown-menu-portal"
        style={{
          position: "fixed",
          top: `${menuPosition.top}px`,
          left: `${menuPosition.left}px`,
          width: `${menuPosition.width}px`,
          maxHeight: `${menuPosition.maxHeight}px`,
          zIndex: 9999,
        }}
        className="bg-gray-700 border border-gray-600 rounded-md shadow-lg overflow-y-auto"
      >
        <div className="py-1">
          {options.map((option) => (
            <div
              type="button"
              role="option"
              tabIndex={0}
              aria-selected={value === option.value}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  onChange(option.value);
                  setIsOpen(false);
                }
              }}
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className={`px-3 py-2 cursor-pointer hover:bg-purple-600 ${
                value === option.value ? "bg-purple-700" : ""
              }`}
            >
              {option.label}
            </div>
          ))}
        </div>
      </div>
    );

    return ReactDOM.createPortal(menuContent, document.body);
  };

  return (
    <>
      <div className="relative w-full" ref={dropdownRef}>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen(!isOpen)}
          className={`w-full bg-gray-700 text-white rounded-md px-3 py-2 border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 flex justify-between items-center ${
            disabled ? "opacity-50 cursor-not-allowed" : ""
          } cursor-pointer`}
        >
          <span className="truncate">{selectedLabel}</span>
          <svg
            className={`w-5 h-5 transition-transform ${
              isOpen ? "transform rotate-180" : ""
            }`}
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>
      {renderDropdownMenu()}
    </>
  );
};

CustomDropdown.propTypes = {
  options: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      label: PropTypes.string.isRequired,
    })
  ).isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string.isRequired,
  disabled: PropTypes.bool,
};

export default CustomDropdown;
