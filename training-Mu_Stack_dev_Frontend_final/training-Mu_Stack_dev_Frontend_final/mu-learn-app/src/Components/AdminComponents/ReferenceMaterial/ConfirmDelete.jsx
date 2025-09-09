import React, { useState } from "react";
import PropTypes from "prop-types";

const ConfirmDelete = ({ material, handleAction, setConfirmActionMaterial }) => {
  const isCurrentlyActive = material?.isActive !== false; // Default to true if undefined
  const [comment, setComment] = useState("");

  const handleSubmit = () => {
    handleAction(comment);
  };

  return (
    <div className="fixed z-20 inset-0 flex items-center justify-center backdrop-blur-md bg-opacity-50">
      <div className="bg-gray-800 rounded-lg shadow-lg border border-white z-50 p-4 max-w-md w-full">
        <p className="text-lg font-medium text-white mb-4">
          Are you sure you want to {isCurrentlyActive ? "deactivate" : "activate"} the reference material:{" "}
          <span className="font-bold">{material?.materialTitle || "this material"}</span>?
        </p>
        
        <div className="mb-4">
          <label htmlFor="comment" className="block text-sm font-medium text-white mb-1">
            Comment (Required)
          </label>
          <textarea
            id="comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            rows="3"
            placeholder="Please provide a reason for this action..."
            required
          />
        </div>
        
        <div className="flex justify-end gap-4 mt-4">
          <button
            onClick={() => setConfirmActionMaterial(null)}
            className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400 text-black"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!comment.trim()}
            className={`px-4 py-2 rounded text-white ${
              isCurrentlyActive ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"
            } ${!comment.trim() ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            {isCurrentlyActive ? "Deactivate" : "Activate"}
          </button>
        </div>
      </div>
    </div>
  );
};

ConfirmDelete.propTypes = {
  material: PropTypes.shape({
    referenceMaterialID: PropTypes.oneOfType([
      PropTypes.string,
      PropTypes.number,
    ]).isRequired,
    materialTitle: PropTypes.string,
    isActive: PropTypes.bool,
  }),
  handleAction: PropTypes.func.isRequired,
  setConfirmActionMaterial: PropTypes.func.isRequired,
};

export default ConfirmDelete;