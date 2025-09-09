import React from "react";
import PropTypes from "prop-types";
import { toast } from "react-toastify";

const EditRoleModal = ({
  selectedEmployee,
  roles,
  onClose,
  onConfirm,
  onRoleChange,
}) => {
  const handleSubmit = () => {
    if (!selectedEmployee.newRoleID) {
      toast.error("Please select a role before confirming.");
      return;
    }
    onConfirm();
    onClose();
  };

  return (
    <div className="fixed inset-0 backdrop-blur-md bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-800 p-6 rounded-lg shadow-lg max-w-md w-full">
        <h3 className="text-lg font-medium cursor-pointer text-green-300 mb-4">
          Change Role for {selectedEmployee.employeeName}
        </h3>
        <p className="text-gray-100 cursor-pointer mb-4">
          Current role:{" "}
          <span className="font-medium">
            {selectedEmployee.roleName || "None"}
          </span>
        </p>
        <p className="text-gray-200 mb-4">Select a new role:</p>

        <select
          className="w-full p-2 text-gray-500 border border-gray-100 rounded-md focus:ring focus:ring-blue-300 mb-6"
          value={selectedEmployee.newRoleID || ""}
          onChange={(e) => {
            const selectedValue = e.target.value;
            onRoleChange(selectedValue);

            const selectedRole = roles.find(
              (role) => role.roleID.toString() === selectedValue
            );
            if (selectedRole) {
              toast.info(`Selected role: ${selectedRole.roleName}`);
            }
          }}
        >
          <option value="">Select Role</option>
          {roles.map((role) => (
            <option key={role.roleID} value={role.roleID}>
              {role.roleName}
            </option>
          ))}
        </select>

        <div className="flex justify-end gap-3">
          <button
            className="px-4 py-2 cursor-pointer bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="px-4 py-2 cursor-pointer bg-blue-500 hover:bg-blue-700 text-white rounded-md"
            onClick={handleSubmit}
          >
            Change Role
          </button>
        </div>
      </div>
    </div>
  );
};

EditRoleModal.propTypes = {
  selectedEmployee: PropTypes.shape({
    employeeName: PropTypes.string.isRequired,
    roleName: PropTypes.string,
    newRoleID: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  }).isRequired,
  roles: PropTypes.arrayOf(
    PropTypes.shape({
      roleID: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
        .isRequired,
      roleName: PropTypes.string.isRequired,
    })
  ).isRequired,
  onClose: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
  onRoleChange: PropTypes.func.isRequired,
};

export default EditRoleModal;
