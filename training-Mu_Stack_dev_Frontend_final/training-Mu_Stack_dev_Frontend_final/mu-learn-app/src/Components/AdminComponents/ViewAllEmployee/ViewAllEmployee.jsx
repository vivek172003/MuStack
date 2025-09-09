import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";

import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Loader from "../../Loader/Loader";
import EmployeeTable from "./EmployeeTable";
import EmployeeFilters from "./EmployeeFilters";
import EmployeeSearchBar from "./EmployeeSearchBar";
import DeleteModal from "./DeleteModal";
import EditRoleModal from "./EditRoleModal";
import Pagination from "../../Paging/Pagination/Pagination";

import {
  fetchEmployees,
  fetchRoles,
  updateEmployeeStatus,
  updateEmployeeRole,
  setRoleFilter,
  setStatusFilter,
  setSearchResults,
  setCurrentPage,
  selectHasRolesLoaded,
} from "../../../redux/employeeSlice";

const ViewAllEmployee = () => {
  // Redux state and dispatch
  const dispatch = useDispatch();
  const {
    employees,
    filteredEmployees,
    roles,
    loading,
    error,
    currentPage,
    pageSize,
    roleFilter,
    statusFilter,
    totalCount,
    totalPages,
  } = useSelector((state) => state.employees);

  // Use the new selector to check if roles are already loaded
  const rolesLoaded = useSelector(selectHasRolesLoaded);

  // Local state for modals and selected employee
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  // Get displayed employees based on pagination
  const displayedEmployees = filteredEmployees;

  // First useEffect for fetching employees with pagination
  useEffect(() => {
    dispatch(
      fetchEmployees({
        page: currentPage,
        limit: pageSize,
        roleFilter,
        statusFilter,
      })
    );
  }, [dispatch, currentPage, pageSize, roleFilter, statusFilter]);

  // Second useEffect just for roles - now with dependency on rolesLoaded
  useEffect(() => {
    // Only fetch roles if they haven't been loaded yet
    if (!rolesLoaded) {
      dispatch(fetchRoles());
    }
  }, [dispatch, rolesLoaded]);

  // Handle search
  const handleSearch = (searchParams) => {
    // Reset to page 1 when searching
    dispatch(setCurrentPage(1));

    if (!searchParams.term) {
      // If search term is empty, just clear the search
      handleClearSearch();
      return;
    }

    // Dispatch the search term to redux state
    dispatch(setSearchResults(searchParams.term));

    // Trigger a new API call with the search parameters
    dispatch(
      fetchEmployees({
        page: 1,
        limit: pageSize,
        searchParams: searchParams,
      })
    );
  };

  // Handle clear search
  const handleClearSearch = () => {
    console.log("Clearing all filters and search");

    // Reset all filters in Redux
    dispatch(setSearchResults(""));
    dispatch(setRoleFilter("all"));
    dispatch(setStatusFilter("all"));
    dispatch(setCurrentPage(1));

    // Fetch employees with no filters
    dispatch(
      fetchEmployees({
        page: 1,
        limit: pageSize,
        roleFilter: "all",
        statusFilter: "all",
        searchParams: null,
      })
    );
  };

  // Handle filter changes - these are now only used to pass to EmployeeFilters
  // Handle filter changes
  const handleRoleFilterChange = (value) => {
    console.log("value: ",value)
    dispatch(setRoleFilter(value));
    dispatch(setCurrentPage(1)); // Reset to first page when filter changes
  };

  const handleStatusFilterChange = (value) => {
    dispatch(setStatusFilter(value));
    dispatch(setCurrentPage(1)); // Reset to first page when filter changes
  };

  // Handle toggle active status
  const handleToggleStatus = async (employee, comment = "") => {
    try {
      // When deactivating, validate comment
      if (employee.isActive && (!comment || comment.trim() === "")) {
        toast.error("Comments are required to deactivate an employee.");
        return;
      }
      // Dispatch action to update employee status
      const resultAction = await Promise.resolve(  dispatch(
        updateEmployeeStatus({ employee, comment })
      ));

      if (updateEmployeeStatus.fulfilled.match(resultAction)) {
        if (employee.isActive) {
          toast.warning(`${employee.employeeName} has been deactivated.`);
        } else {
          toast.success(`${employee.employeeName} has been activated.`);
        }

        // Refresh employee data after status update
        dispatch(fetchEmployees({ page: currentPage, limit: pageSize }));
      }
    } catch (err) {
      toast.error(`Failed to update employee status: ${err.message}`);
    }
  };

  // Handle edit role
  const handleEditRole = async (employee) => {
    try {
      // Validate role ID
      const roleID = parseInt(employee.newRoleID);
      if (!roleID || isNaN(roleID)) {
        toast.error("Please select a valid role");
        return;
      }

      // Make sure we have the userID
      if (!employee.userID) {
        toast.error("Employee data is missing user ID");
        return;
      }

      console.log("Updating employee role with data:", {
        employee: {
          userID: employee.userID,
          employeeName: employee.employeeName,
        },
        roleID: roleID,
      });

      await Promise.resolve( dispatch(
        updateEmployeeRole({
          employee: {
            userID: employee.userID,
          },
          roleID,
        })
      )).unwrap();

      toast.success(`${employee.employeeName}'s role updated successfully`);

      // Refresh employee data after successful update
      dispatch(
        fetchEmployees({
          page: currentPage,
          limit: pageSize,
        })
      );
    } catch (err) {
      console.error("Role update error:", err);
      toast.error(`Error updating role: ${err.toString()}`);
    }
  };

  // Modal handlers
  const openDeleteModal = (employee) => {
    setSelectedEmployee(employee);
    setShowDeleteModal(true);
  };

  const openEditModal = (employee) => {
    let currentRoleID = employee.roleID;

    if (!currentRoleID && employee.roleName) {
      const matchingRole = roles.find(
        (role) => role.roleName === employee.roleName
      );
      if (matchingRole) {
        currentRoleID = matchingRole.roleID;
      }
    }

    currentRoleID = currentRoleID ? parseInt(currentRoleID) : "";

    setSelectedEmployee({
      ...employee,
      newRoleID: currentRoleID,
    });

    setShowEditModal(true);
  };

  // Change page
  const paginate = (pageNumber) => {
    if (pageNumber >= 1 && pageNumber <= totalPages) {
      dispatch(setCurrentPage(pageNumber));
      dispatch(
        fetchEmployees({
          page: pageNumber,
          limit: pageSize,
          roleFilter: roleFilter,
          statusFilter: statusFilter,
        })
      );
    }
  };

  // Loading spinner
  if (loading && employees.length === 0) {
    return <Loader />;
  }

  if (error && employees.length === 0) {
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
  return (
    <div className="container mx-auto p-3">
      <ToastContainer position="top-right" autoClose={3000} />

      <h2 className="text-3xl font-bold mb-2 text-gray-400">All Employees</h2>

      {/* Search Bar */}
      <div className="flex justify-between items-center mb-2">
        <EmployeeSearchBar
          employees={employees}
          setFilteredEmployees={handleSearch}
          clearSearch={handleClearSearch}
        />

        {/* Filter controls */}
        <EmployeeFilters
          availableRoles={roles}
          roleFilter={roleFilter}
          statusFilter={statusFilter}
          onRoleChange={handleRoleFilterChange}
          onStatusChange={handleStatusFilterChange}
        />

        <button
          onClick={handleClearSearch}
          className=" cursor-pointer mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded text-white"
        >
          Clear Filters
        </button>
      </div>

      {/* Display no data message inside the normal layout when appropriate */}
      {displayedEmployees.length === 0 && !loading ? (
        <div className="bg-gray-800 border border-gray-700 rounded-md p-8 text-center my-4">
          <p className="text-gray-300 text-lg">
            No employees found matching your search criteria.
          </p>
          {/* <button 
      onClick={handleClearSearch} 
      className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded text-white"
    >
      Clear Filters
    </button> */}
        </div>
      ) : (
        /* Employee Table - only show when we have data */
        <EmployeeTable
          filteredEmployees={displayedEmployees}
          openEditModal={openEditModal}
          openDeleteModal={openDeleteModal}
        />
      )}

      {/* Only show pagination when we have data */}
      {displayedEmployees.length > 0 && (
        <div className="flex justify-between items-center mt-4">
          <div className="flex items-center">
            <div className="text-sm text-gray-300 ml-58">
              Showing {displayedEmployees.length} of {totalCount} entries
            </div>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={paginate}
            />
          </div>
        </div>
      )}

      {/* Delete/Reactivate Confirmation Modal */}
      {showDeleteModal && selectedEmployee && (
        <DeleteModal
          selectedEmployee={selectedEmployee}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={(comment) => {
            handleToggleStatus(selectedEmployee, comment);
            setShowDeleteModal(false);
          }}
        />
      )}

      {/* Edit Role Modal */}
      {showEditModal && selectedEmployee && (
        <EditRoleModal
          selectedEmployee={selectedEmployee}
          roles={roles}
          onClose={() => setShowEditModal(false)}
          onConfirm={() => {
            handleEditRole(selectedEmployee);
            setShowEditModal(false);
          }}
          onRoleChange={(roleID) => {
            setSelectedEmployee({
              ...selectedEmployee,
              newRoleID: parseInt(roleID),
            });
          }}
        />
      )}
    </div>
  );
};

export default ViewAllEmployee;
