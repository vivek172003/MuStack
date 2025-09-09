// OptionForm.jsx
import React from "react";
import PropTypes from "prop-types";
import { PiToggleRightFill, PiToggleLeftFill } from "react-icons/pi";
import { MdCancel, MdAdd } from "react-icons/md";

const OptionForm = ({
  newOption,
  newOptionDesc,
  isNewOptionCorrect,
  optionTextError,
  optionDescError,
  handleOptionTextChange,
  handleOptionDescChange,
  setIsNewOptionCorrect,
  handleAddOption,
  cancelAddOption,
}) => {
  return (
    <div className="flex flex-col mb-2">
      <div className="flex items-center mb-1">
        <input
          type="text"
          value={newOption}
          onChange={handleOptionTextChange}
          className={`flex-1 border p-2 ${
            optionTextError ? "border-red-500" : ""
          }`}
          placeholder="Option Text"
        />
        <span className="mx-2 text-sm whitespace-nowrap">
          {isNewOptionCorrect ? "Correct" : "Incorrect"}
        </span>
        <button
          type="button"
          onClick={() => setIsNewOptionCorrect(!isNewOptionCorrect)}
          className="ml-1"
        >
          {isNewOptionCorrect ? (
            <PiToggleRightFill className="text-green-500" size={24} />
          ) : (
            <PiToggleLeftFill className="text-red-500" size={24} />
          )}
        </button>
      </div>
      {optionTextError && (
        <p className="text-red-500 text-xs mb-1">{optionTextError}</p>
      )}

      <input
        type="text"
        value={newOptionDesc}
        onChange={handleOptionDescChange}
        className={`w-full border p-2 mb-1 ${
          optionDescError ? "border-red-500" : ""
        }`}
        placeholder="Option Description"
      />
      {optionDescError && (
        <p className="text-red-500 text-xs mb-1">{optionDescError}</p>
      )}

      <div className="flex items-center space-x-2 mt-1">
        <button type="button" onClick={handleAddOption}>
          <MdAdd className="text-green-500" size={24} />
        </button>
        <button type="button" onClick={cancelAddOption}>
          <MdCancel className="text-red-500" size={24} />
        </button>
      </div>
    </div>
  );
};

OptionForm.propTypes = {
  newOption: PropTypes.string.isRequired,
  newOptionDesc: PropTypes.string.isRequired,
  isNewOptionCorrect: PropTypes.bool.isRequired,
  optionTextError: PropTypes.string,
  optionDescError: PropTypes.string,
  handleOptionTextChange: PropTypes.func.isRequired,
  handleOptionDescChange: PropTypes.func.isRequired,
  setIsNewOptionCorrect: PropTypes.func.isRequired,
  handleAddOption: PropTypes.func.isRequired,
  cancelAddOption: PropTypes.func.isRequired,
};

export default OptionForm;
