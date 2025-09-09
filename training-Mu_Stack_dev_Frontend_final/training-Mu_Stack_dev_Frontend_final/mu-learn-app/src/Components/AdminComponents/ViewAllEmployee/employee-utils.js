import { toast } from "react-toastify";
import employeeService from "./ViewAllEmployeeAPIcalls";

// Utility function to update employee status
export const updateEmployeeStatus = async (employee, userID, sessionID) => {
  if (!employee?.userID) {
    toast.error("Cannot update employee: Invalid employee data");
    return null;
  }

  try {
    const updatedEmployee = {
      ...employee,
      updatedBy: userID || 1,
    };

    const result = await employeeService.updateEmployeeStatus(
      updatedEmployee,
      sessionID
    );

    toast.success(
      `Employee ${result.status ? "activated" : "deactivated"} successfully!`
    );

    return result;
  } catch (err) {
    console.error("Update error:", err);
    toast.error(`Failed to update employee status: ${err.message}`);
    return null;
  }
};

// Utility function to update employee role
export const updateEmployeeRole = async (
  employee,
  roles,
  userID,
  sessionID
) => {
  if (!employee?.userID) {
    toast.error("Cannot update employee role: Invalid employee data");
    return false;
  }

  // Validate that a new role is selected and convert to number
  const roleID = parseInt(employee.newRoleID);
  if (!roleID || isNaN(roleID)) {
    toast.error("Please select a valid role");
    return false;
  }

  try {
    // Find the role name from the roles array
    const selectedRole = roles.find((role) => role.roleID === roleID);
    if (!selectedRole) {
      throw new Error("Selected role not found in available roles");
    }

    await employeeService.updateEmployeeRole(
      employee.userID,
      roleID,
      userID || 1,
      sessionID
    );

    toast.success(
      `Employee role updated to ${selectedRole.roleName} successfully`
    );

    return true;
  } catch (err) {
    console.error("Role update error:", err);
    toast.error(`Error updating role: ${err.message}`);
    return false;
  }
};

// Format date utility
export const formatDate = (dateString) => {
  if (!dateString) return "N/A";

  try {
    return new Date(dateString).toLocaleDateString();
  } catch (error) {
    console.error("Date formatting error:", error);
    return dateString;
  }
};
