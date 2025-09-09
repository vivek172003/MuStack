import React, { useState, useEffect } from "react";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Loader from "../../Loader/Loader";
import { useSelector, useDispatch } from "react-redux";

import {
  fetchRoles as fetchRolesFromRedux,
  fetchFunctionalities as fetchFunctionalitiesFromRedux,
  selectRoles,
  selectFunctionalities,
  selectLoadingRoles,
  selectErrorRoles,
  selectLoadingFunctions,
  selectErrorFunctions,
  selectRolesFetched,
  selectFunctionsFetched,
} from "../../../redux/roleTasksSlice";
import AddRoleTable from "./AddroleTable";
import AddRoleModals from "./AddroleModal";
import { RefreshCw } from "lucide-react";

const AddRole = () => {
  const dispatch = useDispatch();
  const rolesFromRedux = useSelector(selectRoles);
  const functionalitiesFromRedux = useSelector(selectFunctionalities);
  const loadingRolesFromRedux = useSelector(selectLoadingRoles);
  const errorRolesFromRedux = useSelector(selectErrorRoles);
  const loadingFunctionsFromRedux = useSelector(selectLoadingFunctions);
  const errorFunctionsFromRedux = useSelector(selectErrorFunctions);
  const rolesFetchedFromRedux = useSelector(selectRolesFetched);
  const functionsFetchedFromRedux = useSelector(selectFunctionsFetched);

  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAddRoleModal, setShowAddRoleModal] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const [selectedFunctionalityIDs, setSelectedFunctionalityIDs] = useState([]);
  const [availableFunctionalities, setAvailableFunctionalities] = useState([]);
  const [showFunctionDropdown, setShowFunctionDropdown] = useState(false);
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [roleToToggle, setRoleToToggle] = useState(null);
  const [toggleStatus, setToggleStatus] = useState(false);
  const user = useSelector((state) => state.auth.user);
  const sessionID =
    useSelector((state) => state.auth.user?.sessionID) ||
    sessionStorage.getItem("sessionID");
  const [isEditMode, setIsEditMode] = useState(false);
  const [roleToEdit, setRoleToEdit] = useState(null);
  const [hasEditAccess, setHasEditAccess] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [deactivationReason, setDeactivationReason] = useState("");
  const [showDeactivationReasonModal, setShowDeactivationReasonModal] =
    useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [initialRoleData, setInitialRoleData] = useState(null);
  const [shouldFetchFunctions, setShouldFetchFunctions] = useState(false);
  const userFunctionIDs = user?.functions?.map((func) => func.functionID) || [];
  const canViewFunctions = userFunctionIDs.includes(52); // Check if user has functionality 52

  useEffect(() => {
    setHasEditAccess(userFunctionIDs.includes(16));
  }, []);

  const formatRolesData = (data) => {
    return Array.isArray(data)
      ? data.map((role) => ({
          roleID: role.roleID,
          roleName: role.roleName,
          isActive: role.isActive,
          createdBy: role.createdBy,
          createdDate: role.createdDate,
          updatedBy: role.updatedBy,
          updatedDate: role.updatedDate,
          functions: role.functions || [],
        }))
      : [];
  };

  useEffect(() => {
    if (sessionID && !rolesFetchedFromRedux) {
      dispatch(fetchRolesFromRedux(sessionID));
    }
    // Only fetch functionalities if the user has functionality 52
    if (
      sessionID &&
      canViewFunctions &&
      shouldFetchFunctions &&
      !functionsFetchedFromRedux
    ) {
      dispatch(fetchFunctionalitiesFromRedux(sessionID));
    }
  }, [dispatch, sessionID, rolesFetchedFromRedux, canViewFunctions]);

  useEffect(() => {
    setRoles(formatRolesData(rolesFromRedux));
  }, [rolesFromRedux]);

  useEffect(() => {
    setAvailableFunctionalities(
      Array.isArray(functionalitiesFromRedux) ? functionalitiesFromRedux : []
    );
  }, [functionalitiesFromRedux]);

  const handleRefreshData = () => {
    setRefreshing(false);
    // Fetch roles and, if applicable, functionalities
    const fetchPromises = [dispatch(fetchRolesFromRedux(sessionID))];
    Promise.all(fetchPromises)
      .then(() => {
        toast.success("Data refreshed successfully!");
        setRefreshing(false);
      })
      .catch((error) => {
        toast.error(`Error refreshing data: ${error.message}`);
        setRefreshing(false);
      });
  };

  if (
    loadingRolesFromRedux ||
    (shouldFetchFunctions && loadingFunctionsFromRedux && canViewFunctions)
  ) {
    return <Loader />;
  }

  if (
    errorRolesFromRedux ||
    (shouldFetchFunctions && errorFunctionsFromRedux && canViewFunctions)
  ) {
    return (
      <div
        className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mt-4 mx-4"
        role="alert"
      >
        <strong className="font-bold">Error: </strong>
        <span className="block sm:inline">
          {errorRolesFromRedux || (canViewFunctions && errorFunctionsFromRedux)}
        </span>
      </div>
    );
  }

  if (roles.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <h2 className="text-3xl font-bold mb-6 text-white">Existing Roles</h2>
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded relative">
          <p>No roles found.</p>
        </div>
        <div className="mt-4 flex space-x-4">
          <button
            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
            type="button"
            onClick={() => {
              setIsEditMode(false);
              setShowAddRoleModal(true);
              setNewRoleName("");
              setSelectedFunctionalityIDs([]);
              setHasChanges(false);
              setInitialRoleData(null);
              if (canViewFunctions) {
                setShouldFetchFunctions(true);
                if (sessionID && !functionsFetchedFromRedux) {
                  dispatch(fetchFunctionalitiesFromRedux(sessionID));
                }
              } else {
                setShouldFetchFunctions(false);
              }
            }}
          >
            Add New Role
          </button>
        </div>
        <AddRoleModals
          showAddRoleModal={showAddRoleModal}
          setShowAddRoleModal={setShowAddRoleModal}
          newRoleName={newRoleName}
          setNewRoleName={setNewRoleName}
          selectedFunctionalityIDs={selectedFunctionalityIDs}
          setSelectedFunctionalityIDs={setSelectedFunctionalityIDs}
          availableFunctionalities={availableFunctionalities}
          showFunctionDropdown={showFunctionDropdown}
          setShowFunctionDropdown={setShowFunctionDropdown}
          loading={loading}
          setLoading={setLoading}
          isEditMode={isEditMode}
          setIsEditMode={setIsEditMode}
          roleToEdit={roleToEdit}
          setRoleToEdit={setRoleToEdit}
          hasChanges={hasChanges}
          setHasChanges={setHasChanges}
          initialRoleData={initialRoleData}
          setInitialRoleData={setInitialRoleData}
          showConfirmationModal={showConfirmationModal}
          setShowConfirmationModal={setShowConfirmationModal}
          roleToToggle={roleToToggle}
          setRoleToToggle={setRoleToToggle}
          toggleStatus={toggleStatus}
          setToggleStatus={setToggleStatus}
          deactivationReason={deactivationReason}
          setDeactivationReason={setDeactivationReason}
          showDeactivationReasonModal={showDeactivationReasonModal}
          setShowDeactivationReasonModal={setShowDeactivationReasonModal}
          setShouldFetchFunctions={setShouldFetchFunctions}
          user={user}
          sessionID={sessionID}
          canViewFunctions={canViewFunctions}
          dispatch={dispatch}
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <ToastContainer position="top-right" autoClose={3000} />
      <div className="mt-4 flex justify-between p-5 items-center">
        <h2 className="text-3xl font-bold mb-0 text-gray-400">
          Existing Roles
        </h2>
        <div className="flex space-x-4">
          <button
            onClick={handleRefreshData}
            className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline flex items-center"
            disabled={refreshing}
            aria-busy={refreshing}
          >
            {refreshing ? "Refreshing..." : "Refresh Data"}
            {refreshing && (
              <span className="ml-2 animate-spin">
                <RefreshCw className="w-4 h-4 text-white" />
              </span>
            )}
          </button>

          <button
            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline cursor-pointer"
            type="button"
            onClick={() => {
              setIsEditMode(false);
              setShowAddRoleModal(true);
              setNewRoleName("");
              setSelectedFunctionalityIDs([]);
              setHasChanges(false);
              setInitialRoleData(null);
              if (canViewFunctions) {
                setShouldFetchFunctions(true);
                if (sessionID && !functionsFetchedFromRedux) {
                  dispatch(fetchFunctionalitiesFromRedux(sessionID));
                }
              } else {
                setShouldFetchFunctions(false);
              }
            }}
          >
            Add New Role
          </button>
        </div>
      </div>

      <AddRoleTable
        roles={roles}
        hasEditAccess={hasEditAccess}
        canViewFunctions={canViewFunctions}
        setRoleToEdit={setRoleToEdit}
        setIsEditMode={setIsEditMode}
        setNewRoleName={setNewRoleName}
        setSelectedFunctionalityIDs={setSelectedFunctionalityIDs}
        setShowAddRoleModal={setShowAddRoleModal}
        setHasChanges={setHasChanges}
        setInitialRoleData={setInitialRoleData}
        setShouldFetchFunctions={setShouldFetchFunctions}
        sessionID={sessionID}
        functionsFetchedFromRedux={functionsFetchedFromRedux}
        dispatch={dispatch}
        setRoleToToggle={setRoleToToggle}
        setToggleStatus={setToggleStatus}
        setShowConfirmationModal={setShowConfirmationModal}
        setShowDeactivationReasonModal={setShowDeactivationReasonModal}
        fetchFunctionalitiesFromRedux={fetchFunctionalitiesFromRedux}
      />

      <AddRoleModals
        showAddRoleModal={showAddRoleModal}
        setShowAddRoleModal={setShowAddRoleModal}
        newRoleName={newRoleName}
        setNewRoleName={setNewRoleName}
        selectedFunctionalityIDs={selectedFunctionalityIDs}
        setSelectedFunctionalityIDs={setSelectedFunctionalityIDs}
        availableFunctionalities={availableFunctionalities}
        showFunctionDropdown={showFunctionDropdown}
        setShowFunctionDropdown={setShowFunctionDropdown}
        loading={loading}
        setLoading={setLoading}
        isEditMode={isEditMode}
        setIsEditMode={setIsEditMode}
        roleToEdit={roleToEdit}
        setRoleToEdit={setRoleToEdit}
        hasChanges={hasChanges}
        setHasChanges={setHasChanges}
        initialRoleData={initialRoleData}
        setInitialRoleData={setInitialRoleData}
        showConfirmationModal={showConfirmationModal}
        setShowConfirmationModal={setShowConfirmationModal}
        roleToToggle={roleToToggle}
        setRoleToToggle={setRoleToToggle}
        toggleStatus={toggleStatus}
        setToggleStatus={setToggleStatus}
        deactivationReason={deactivationReason}
        setDeactivationReason={setDeactivationReason}
        showDeactivationReasonModal={showDeactivationReasonModal}
        setShowDeactivationReasonModal={setShowDeactivationReasonModal}
        setShouldFetchFunctions={setShouldFetchFunctions}
        user={user}
        sessionID={sessionID}
        canViewFunctions={canViewFunctions}
        dispatch={dispatch}
      />
    </div>
  );
};

export default AddRole;
