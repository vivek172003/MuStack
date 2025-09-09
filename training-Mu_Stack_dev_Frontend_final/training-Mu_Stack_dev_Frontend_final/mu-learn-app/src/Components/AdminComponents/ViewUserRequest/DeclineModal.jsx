import React from "react";
import PropTypes from "prop-types";

const DeclineModal = ({
  show,
  onClose,
  onSubmit,
  declineReason,
  setDeclineReason,
  loading,
}) => {
  if (!show) return null;

  return (
    <div className="fixed inset-0 backdrop-blur-md bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-700 rounded-xl p-6 w-[700px] max-w-lg">
        <h3 className="text-xl font-semibold mb-4">Confirm Decline</h3>
        <p className="mb-4">
          Are you sure you want to decline this user request?
        </p>
        <div className="mb-4">
          <label
            htmlFor="declineReason"
            className="block text-sm font-medium text-gray-100 mb-1"
          >
            Reason for declining:
          </label>
          <textarea
            id="declineReason"
            value={declineReason}
            onChange={(e) => {
              let newText = e.target.value;

              // Remove leading whitespace
              newText = newText.replace(/^\s+/, "");

              // Replace multiple consecutive spaces with a single space
              newText = newText.replace(/\s{2,}/g, " ");
              setDeclineReason(newText);
            }}
            className="w-full p-2 border resize-none border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            rows="3"
            placeholder="Please provide a reason for declining this request"
          ></textarea>
        </div>
        <div className="flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 text-gray-800 rounded hover:bg-gray-400 transition"
          >
            Cancel
          </button>
          <button
            onClick={onSubmit}
            className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-700 transition"
            disabled={loading}
          >
            Decline
          </button>
        </div>
      </div>
    </div>
  );
};

// Add prop validation for DeclineModal
DeclineModal.propTypes = {
  show: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  declineReason: PropTypes.string.isRequired,
  setDeclineReason: PropTypes.func.isRequired,
  loading: PropTypes.bool.isRequired,
};

export default DeclineModal;
