import React, { useEffect } from "react"; // Import useEffect here
import PropTypes from "prop-types";

const EmployeeFilters = ({ availableRoles, onRoleChange, roleFilter , statusFilter, onStatusChange}) => {
  // Keep just one debugging useEffect
  useEffect(() => {
    console.log("EmployeeFilters received roles:", availableRoles);
  }, [availableRoles]);

  // Remove the second useEffect that was trying to fetch roles
  // This should be handled in the parent component, not here

  return (
    <div className="flex flex-col sm:flex-row gap-4">
      {/* Role filter */}
      <div className="sm:w-1/2">
        <label
          htmlFor="roleFilter"
          className="block text-sm font-medium text-gray-300 mb-1"
        >
          Filter by Role
        </label>
        <select
          id="roleFilter"
          className="w-full rounded-md border bg-gray-700 text-gray-100 px-3 py-2 "
          value={roleFilter}
          onChange={(e) => {console.log("value: ",e.target.value)
            return onRoleChange(e.target.value)}}
        >
          <option value="">All Roles</option>
          {Array.isArray(availableRoles) && availableRoles.length > 0 ? (
            availableRoles
              .filter((role) => role?.roleName)
              .map((role) => (
                <option key={role.roleID} value={role.roleID}>
                  {role.roleName}
                </option>
              ))
          ) : (
            <option disabled>Loading roles...</option>
          )}
        </select>
      </div>

      {/* Status filter remains unchanged */}
      <div className="sm:w-1/2">
        <label htmlFor="statusFilter" className="block text-sm font-medium text-gray-300 mb-1">
          Filter by Status
        </label>
        <select
          id="statusFilter"
          className="w-full rounded-md border bg-gray-700 text-gray-100 px-3 py-2"
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>
    </div>
  );
};

EmployeeFilters.propTypes = {
  availableRoles: PropTypes.array.isRequired,
  onRoleChange: PropTypes.func.isRequired,
  onStatusChange: PropTypes.func.isRequired,
  roleFilter: PropTypes.string.isRequired,
  statusFilter: PropTypes.string.isRequired,
};

export default EmployeeFilters;
