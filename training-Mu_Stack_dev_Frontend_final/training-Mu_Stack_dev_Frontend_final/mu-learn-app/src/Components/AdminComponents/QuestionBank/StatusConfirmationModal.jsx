import React, { useState } from "react";
import PropTypes from "prop-types";

const StatusConfirmationModal = ({
  showStatusModal,
  closeStatusModal,
  handleStatusConfirm,
  currentStatus,
}) => {
  const [comment, setComment] = useState("");

  if (!showStatusModal) return null;

  const statusText = currentStatus ? "inactive" : "active";

  return (
    <div className="fixed inset-0 backdrop-blur-md bg-opacity-50 flex items-center justify-center z-100">
      <div className="bg-gray-700 rounded-xl p-6 w-full max-w-md">
        <h3 className="text-xl font-semibold mb-4">Confirm Status Change</h3>
        <p className="mb-4">
          Are you sure you want to mark this question as{" "}
          <span className="font-bold">{statusText}</span>?
        </p>
        <div className="mb-6">
          <label htmlFor="comment" className="block text-sm font-medium text-gray-300">
            Comment (optional)
          </label>
          <textarea
            id="comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="mt-1 block w-full rounded-md bg-gray-800 text-white border-gray-600 focus:border-purple-500 focus:ring focus:ring-purple-500 focus:ring-opacity-50"
            rows="3"
            placeholder="Enter a comment for this status change"
          />
        </div>
        <div className="flex justify-end space-x-3">
          <button
            onClick={closeStatusModal}
            className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition"
          >
            Cancel
          </button>
          <button
            onClick={() => handleStatusConfirm(comment)}
            className={`px-4 py-2 text-white rounded transition ${
              currentStatus
                ? "bg-red-500 hover:bg-red-600"
                : "bg-green-500 hover:bg-green-600"
            }`}
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};

StatusConfirmationModal.propTypes = {
  showStatusModal: PropTypes.bool.isRequired,
  closeStatusModal: PropTypes.func.isRequired,
  handleStatusConfirm: PropTypes.func.isRequired,
  currentStatus: PropTypes.bool,
};

export default StatusConfirmationModal;