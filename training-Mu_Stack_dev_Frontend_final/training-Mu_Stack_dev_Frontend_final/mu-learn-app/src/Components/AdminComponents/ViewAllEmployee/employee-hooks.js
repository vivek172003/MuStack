import { useState, useEffect, useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import { toast } from "react-toastify";
import employeeService from "./ViewAllEmployeeAPIcalls";
import { fetchRoles, selectHasRolesLoaded } from "../../../redux/employeeSlice";

// Custom hook for fetching employees
export const useEmployees = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const sessionID = useSelector((state) => state.auth.user?.sessionID);

  const fetchEmployees = useCallback(async () => {
    try {
      setLoading(true);
      const result = await employeeService.getEmployees(1, 10, sessionID);
      setEmployees(result.employees);
      setLoading(false);
    } catch (err) {
      console.error("Fetch error:", err);
      setError(err.message || "Failed to fetch employees");
      setLoading(false);
      toast.error(`Error fetching employees: ${err.message}`);
    }
  }, [sessionID]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  return { employees, loading, error, fetchEmployees };
};

// Updated custom hook for fetching roles
export const useRoles = () => {
  const dispatch = useDispatch();
  const roles = useSelector((state) => state.employees.roles);
  const rolesLoaded = useSelector(selectHasRolesLoaded);

  useEffect(() => {
    // Only dispatch fetchRoles if roles are not already loaded
    if (!rolesLoaded) {
      dispatch(fetchRoles());
    }
  }, [dispatch, rolesLoaded]);

  return { roles };
};

// Custom hook for employee filtering
export const useEmployeeFilters = (employees) => {
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    let result = [...employees];

    if (roleFilter !== "all") {
      result = result.filter((emp) => emp.roleName === roleFilter);
    }

    if (statusFilter !== "all") {
      const isActive = statusFilter === "active";
      result = result.filter((emp) => emp.isActive === isActive);
    }

    setFilteredEmployees(result);
  }, [employees, roleFilter, statusFilter]);

  // Get unique roles for filter dropdown
  const uniqueRoles = [
    "all",
    ...new Set(employees.map((emp) => emp.roleName).filter(Boolean)),
  ];

  return {
    filteredEmployees,
    roleFilter,
    setRoleFilter,
    statusFilter,
    setStatusFilter,
    uniqueRoles,
  };
};
