// OptionsList.jsx
import React from "react";
import PropTypes from "prop-types";
import { CiEdit } from "react-icons/ci";
import { MdCancel } from "react-icons/md";

const OptionsList = ({ options, handleEditOption, handleRemoveOption }) => {
  return (
    <>
      {options.map((option, index) => (
        <div key={option.value} className="flex items-center mb-2 space-x-2">
          <div
            className={`px-2 py-1 rounded ${
              option.isCorrect ? "bg-green-900" : "bg-red-900"
            }`}
          >
            {option.isCorrect ? "Correct" : "Incorrect"}
          </div>
          <input
            type="text"
            value={option.text}
            className="w-full border p-2"
            readOnly
          />
          <button type="button" onClick={() => handleEditOption(index)}>
            <CiEdit className="text-yellow-500" size={24} />
          </button>
          <button type="button" onClick={() => handleRemoveOption(index)}>
            <MdCancel className="text-red-500" size={24} />
          </button>
        </div>
      ))}
    </>
  );
};

OptionsList.propTypes = {
  options: PropTypes.arrayOf(
    PropTypes.shape({
      text: PropTypes.string.isRequired,
      description: PropTypes.string.isRequired,
      isCorrect: PropTypes.bool.isRequired,
    })
  ).isRequired,
  handleEditOption: PropTypes.func.isRequired,
  handleRemoveOption: PropTypes.func.isRequired,
};

export default OptionsList;
