import React from "react";
import PropTypes from "prop-types";
import { FaExclamationTriangle, FaShieldAlt } from "../../assets/AssetsImport";

const DeleteConfirmationPopup = ({
  type,
  onCancel,
  onConfirm,
  isAdmin = false,
}) => {
  return (
    <div className="fixed inset-0 flex items-center justify-center z-50">
      <button
        className="absolute inset-0 bg-black opacity-75"
        onClick={onCancel}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            onCancel();
          }
        }}
      >

      </button>
      <div className="bg-gray-800 p-6 rounded-lg shadow-lg z-10 max-w-md w-full mx-4">
        <div className="flex items-center text-yellow-500 mb-4">
          <FaExclamationTriangle className="text-2xl mr-2" />
          <h2 className="text-xl font-bold">Confirm Delete</h2>
        </div>

        {isAdmin && (
          <div className="mb-4 flex items-center text-green-400 bg-green-900/20 p-2 rounded">
            <FaShieldAlt className="mr-2" />
            <span>You are performing this action as an admin.</span>
          </div>
        )}

        <p className="text-gray-300 mb-6">
          Are you sure you want to delete this {type}? This action cannot be
          undone.
        </p>

        <div className="flex justify-end space-x-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-gray-700 text-white rounded-md hover:bg-gray-600 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};

DeleteConfirmationPopup.propTypes = {
  type: PropTypes.string.isRequired,
  onCancel: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
  isAdmin: PropTypes.bool,
};

export default DeleteConfirmationPopup;
