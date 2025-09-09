import React from 'react';
import PropTypes from 'prop-types';
import { FaToggleOn, FaToggleOff, FaEdit } from '../../../assets/AssetsImport';
const AddRoleTable = ({
  roles,
  hasEditAccess,
  canViewFunctions,
  setRoleToEdit,
  setIsEditMode,
  setNewRoleName,
  setSelectedFunctionalityIDs,
  setShowAddRoleModal,
  setHasChanges,
  setInitialRoleData,
  setShouldFetchFunctions,
  sessionID,
  functionsFetchedFromRedux,
  dispatch,
  setRoleToToggle,
  setToggleStatus,
  setShowConfirmationModal,
  setShowDeactivationReasonModal,
  fetchFunctionalitiesFromRedux
}) => {
  /**
   * Opens the edit role modal and prepares data for editing
   * @param {Object} role - The role object to edit
   */
  const handleEditRole = (role) => {
    setIsEditMode(true);
    setRoleToEdit(role.roleID);
    setNewRoleName(role.roleName);
    setSelectedFunctionalityIDs(role.functions.map(func => func.functionID));
    setShowAddRoleModal(true);
    setHasChanges(false);
    setInitialRoleData({
      roleName: role.roleName,
      functionIDs: role.functions.map(func => func.functionID)
    });

    if (canViewFunctions && sessionID && !functionsFetchedFromRedux) {
      setShouldFetchFunctions(true);
      dispatch(fetchFunctionalitiesFromRedux(sessionID));
    } else {
      setShouldFetchFunctions(false);
    }
  };

  /**
   * Opens the deactivation reason modal for a role
   * @param {string|number} roleID - The ID of the role to deactivate
   */
  const handleDeactivateRole = (roleID) => {
    setRoleToToggle(roleID);
    setToggleStatus(false);
    setShowDeactivationReasonModal(true);
  };

  /**
   * Prepares to activate a currently inactive role
   * @param {string|number} roleID - The ID of the role to activate
   */
  const handleActivateRole = (roleID) => {
    setRoleToToggle(roleID);
    setToggleStatus(true);
    setShowConfirmationModal(true);
  };

  /**
   * Formats a date for display or returns a default value
   * @param {string|Date} dateValue - The date to format
   * @returns {string} - Formatted date string or default value
   */
  const formatDate = (dateValue) => {
    return dateValue ? new Date(dateValue).toLocaleDateString() : 'N/A';
  };

  /**
   * Renders status indicator badge
   * @param {boolean} isActive - Whether the role is active
   * @returns {JSX.Element} - Status badge element
   */
  const renderStatusBadge = (isActive) => {
    const badgeClasses = isActive 
      ? 'bg-green-200 text-green-800' 
      : 'bg-red-200 text-red-800';
      
    return (
      <span className={`py-1 px-3 rounded-full text-xs ${badgeClasses}`}>
        {isActive ? 'Active' : 'Inactive'}
      </span>
    );
  };

  /**
   * Renders action buttons for a role
   * @param {Object} role - The role object
   * @returns {JSX.Element|null} - Action buttons or null if no edit access
   */
  const renderActionButtons = (role) => {
    if (!hasEditAccess) return null;

    const editButtonStyle = {
      cursor: !canViewFunctions ? 'not-allowed' : 'pointer',
      opacity: !canViewFunctions ? 0.5 : 1
    };

    return (
      <>
        <FaEdit
          className="text-blue-500 hover:text-blue-700 cursor-pointer"
          title="Edit Role"
          onClick={() => handleEditRole(role)}
          disabled={!canViewFunctions}
          style={editButtonStyle}
        />
        {role.isActive ? (
          <FaToggleOn
            className="text-green-500 hover:text-green-700 text-xl cursor-pointer"
            title="Make Inactive"
            onClick={() => handleDeactivateRole(role.roleID)}
          />
        ) : (
          <FaToggleOff
            className="text-red-500 hover:text-red-700 text-xl cursor-pointer"
            title="Make Active"
            onClick={() => handleActivateRole(role.roleID)}
          />
        )}
      </>
    );
  };

  /**
   * Renders the functionalities column if user has permission
   * @param {Object} role - The role object containing functions
   * @returns {JSX.Element|null} - Table cell with functionalities or null
   */
  const renderFunctionalities = (role) => {
    if (!canViewFunctions) return null;

    return (
      <td className="p-3 text-center text-gray-200">
        {role.functions.map(func => func.functionName).join(', ')}
      </td>
    );
  };

  return (
    <div className="justify-center overflow-x-auto overflow-y-auto h-100 h-max-100 w-full custom-scrollbar shadow-md rounded-lg mb-4">
      <table className="w-full bg-gray-800 border-b border-gray-700">
        <thead className="bg-gray-100 text-black uppercase text-sm sticky top-0">
          <tr className="bg-gray-700 text-gray-200 uppercase text-sm leading-normal">
            <th className="p-3 text-left">SI_NO</th>
            <th className="p-3 text-left">Role_name</th>
            <th className="p-3 text-center">Status</th>
            <th className="p-3 text-center">Created_date</th>
            <th className="p-3 text-center">Actions</th>
            {canViewFunctions && <th className="p-3 text-center">Functionalities</th>}
            <th className="p-3 text-center">updated_date</th>
          </tr>
        </thead>
        <tbody className="text-gray-600 text-sm">
          {roles.map((role, index) => (
            <tr key={role.roleID} className="border-b border-gray-200">
              <td className="p-3 text-left text-white">{index + 1}</td>
              <td className="p-3 text-left text-white">{role.roleName}</td>
              <td className="py-3 px-6 text-center text-white">
                {renderStatusBadge(role.isActive)}
              </td>
              <td className="py-3 px-6 text-center text-gray-200">
                {formatDate(role.createdDate)}
              </td>
              <td className="py-3 px-6 text-center flex gap-4">
                {renderActionButtons(role)}
              </td>
              {renderFunctionalities(role)}
              <td className="py-3 px-6 text-center text-gray-200">
                {formatDate(role.updatedDate)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// PropTypes validation to address missing props validation issues
AddRoleTable.propTypes = {
  roles: PropTypes.arrayOf(
    PropTypes.shape({
      roleID: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      roleName: PropTypes.string.isRequired,
      isActive: PropTypes.bool.isRequired,
      createdDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
      updatedDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
      functions: PropTypes.arrayOf(
        PropTypes.shape({
          functionID: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
          functionName: PropTypes.string.isRequired
        })
      ).isRequired
    })
  ).isRequired,
  hasEditAccess: PropTypes.bool.isRequired,
  canViewFunctions: PropTypes.bool.isRequired,
  setRoleToEdit: PropTypes.func.isRequired,
  setIsEditMode: PropTypes.func.isRequired,
  setNewRoleName: PropTypes.func.isRequired,
  setSelectedFunctionalityIDs: PropTypes.func.isRequired,
  setShowAddRoleModal: PropTypes.func.isRequired,
  setHasChanges: PropTypes.func.isRequired,
  setInitialRoleData: PropTypes.func.isRequired,
  setShouldFetchFunctions: PropTypes.func.isRequired,
  sessionID: PropTypes.string,
  functionsFetchedFromRedux: PropTypes.bool,
  dispatch: PropTypes.func.isRequired,
  setRoleToToggle: PropTypes.func.isRequired,
  setToggleStatus: PropTypes.func.isRequired,
  setShowConfirmationModal: PropTypes.func.isRequired,
  setShowDeactivationReasonModal: PropTypes.func.isRequired,
  fetchFunctionalitiesFromRedux: PropTypes.func.isRequired
};

// Default props for optional values
AddRoleTable.defaultProps = {
  sessionID: '',
  functionsFetchedFromRedux: false
};

export default AddRoleTable;