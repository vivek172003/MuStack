import React from "react";
import PropTypes from "prop-types";

const ErrorDisplay = ({ error, onDismiss }) => (
  <div className="flex w-auto h-full overflow-y-auto bg-gray-900 rounded-2xl text-white p-6">
    <div className="bg-red-500 text-white p-4 rounded-md">
      <h3 className="font-bold">Error</h3>
      <p>{error}</p>
      <button
        onClick={onDismiss}
        className="mt-2 bg-white text-red-500 font-bold py-1 px-3 rounded cursor-pointer"
      >
        Dismiss
      </button>
    </div>
  </div>
);

ErrorDisplay.propTypes = {
  error: PropTypes.string.isRequired,
  onDismiss: PropTypes.func.isRequired,
};

export default ErrorDisplay;
