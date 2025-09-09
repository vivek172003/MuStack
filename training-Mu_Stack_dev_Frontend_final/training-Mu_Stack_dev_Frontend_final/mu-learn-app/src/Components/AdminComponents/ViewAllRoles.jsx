import React, { useState, useEffect } from "react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Loader from "../Loader/Loader";

const ViewRoles = () => {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddRoleModal, setShowAddRoleModal] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");

  // Function to fetch all roles
  const fetchRoles = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${import.meta.env.VITE_API_ROLES}`);

      if (!response.ok) {
        throw new Error(
          `Failed to fetch roles: ${response.status} ${response.statusText}`
        );
      }

      const data = await response.json();
      const rolesData = Array.isArray(data) ? data : [];
      setRoles(rolesData);
      setLoading(false);
    } catch (err) {
      console.error("Fetch roles error:", err);
      setError(err.message);
      setLoading(false);
      toast.error(`Error fetching roles: ${err.message}`);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  // Handle opening the add role modal
  const openAddRoleModal = () => {
    setShowAddRoleModal(true);
    setNewRoleName("");
  };

  // Handle closing the add role modal
  const closeAddRoleModal = () => {
    setShowAddRoleModal(false);
    setNewRoleName("");
  };

  // Handle adding a new role
  const handleAddRole = async () => {
    if (!newRoleName.trim()) {
      toast.error("Role name cannot be empty");
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${import.meta.env.VITE_API_ROLES}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          role_name: newRoleName.trim(),
          isActive: true, // Default to active
          createdBy: 1, // Assuming a default user ID for creation
          createdDate: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("API Error Response (Add Role):", errorText);
        throw new Error(`Failed to add role: ${response.status}`);
      }

      toast.success(`Role "${newRoleName.trim()}" added successfully!`);
      closeAddRoleModal();
      await fetchRoles(); // Refresh the roles list
    } catch (err) {
      console.error("Add role error:", err);
      toast.error(`Error adding role: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Loading spinner
  if (loading) {
    return <Loader />;
  }

  // Error display
  if (error) {
    return (
      <div
        className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mt-4 mx-4"
        role="alert"
      >
        <strong className="font-bold">Error: </strong>
        <span className="block sm:inline">{error}</span>
      </div>
    );
  }

  // Empty state
  if (roles.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <h2 className="text-3xl font-bold mb-6 text-gray-400">
          Existing Roles
        </h2>
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded relative">
          <p>No roles found.</p>
        </div>
        <div className="mt-4">
          <button
            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
            type="button"
            onClick={openAddRoleModal}
          >
            Add New Role
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <ToastContainer position="top-right" autoClose={3000} />

      <h2 className="text-3xl font-bold mb-6 text-gray-400">Existing Roles</h2>

      <div className="overflow-x-auto overflow-y-auto h-96 max-h-96 custom-scrollbar shadow-md rounded-lg mb-4">
        <table className="min-w-full bg-white">
          <thead className="bg-gray-100 text-black uppercase text-sm sticky top-0">
            <tr className="bg-gray-100 text-gray-700 uppercase text-sm leading-normal">
              <th className="p-3 text-left">Role ID</th>
              <th className="p-3 text-left">Role Name</th>
              <th className="p-3 text-center">Status</th>
              <th className="p-3 text-center">Created Date</th>
            </tr>
          </thead>
          <tbody className="text-gray-600 text-sm">
            {roles.map((role) => (
              <tr
                key={role.pk_role_id}
                className="border-b border-gray-200 hover:bg-gray-50"
              >
                <td className="p-3 text-left">{role.pk_role_id}</td>
                <td className="p-3 text-left">{role.role_name}</td>
                <td className="py-3 px-6 text-center">
                  <span
                    className={`py-1 px-3 rounded-full text-xs ${
                      role.isActive
                        ? "bg-green-200 text-green-800"
                        : "bg-red-200 text-red-800"
                    }`}
                  >
                    {role.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="py-3 px-6 text-center">
                  {role.createdDate
                    ? new Date(role.createdDate).toLocaleDateString()
                    : "N/A"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add New Role Button */}
      <div className="mt-4">
        <button
          className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
          type="button"
          onClick={openAddRoleModal}
        >
          Add New Role
        </button>
      </div>

      {/* Add New Role Modal */}
      {showAddRoleModal && (
        <div className="fixed inset-0 backdrop-blur-md bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-md w-full">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Add New Role
            </h3>
            <div className="mb-4">
              <label
                htmlFor="new-role-name"
                className="block text-gray-700 text-sm font-bold mb-2"
              >
                Role Name:
              </label>
              <input
                type="text"
                id="new-role-name"
                className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300"
                onClick={closeAddRoleModal}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 bg-green-500 hover:bg-green-700 text-white rounded-md"
                onClick={handleAddRole}
              >
                Add Role
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ViewRoles;
