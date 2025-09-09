import React, { useEffect } from "react";
import PropTypes from "prop-types";
import { toast } from "react-toastify";
import {
  addRole,
  updateRoleStatus,
  updateRoleDetails,
} from "../../../redux/roleTasksSlice";
import { validateForumText1 } from "../../../inputvalidation";

// Modal component to reduce overall complexity
const Modal = ({ isOpen, onClose, title, children, className = "" }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-blur bg-opacity-50 backdrop-blur-sm flex justify-center items-center z-50">
      <div className={`bg-white rounded-lg shadow-lg ${className} p-6`}>
        <h3 className="text-xl font-semibold text-gray-900 mb-4">{title}</h3>
        {children}
      </div>
    </div>
  );
};

Modal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  title: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
};

// Extracted component for role form
const RoleForm = ({
  newRoleName,
  setNewRoleName,
  selectedFunctionalityIDs,
  setSelectedFunctionalityIDs,
  availableFunctionalities,
  showFunctionDropdown,
  setShowFunctionDropdown,
  canViewFunctions,
}) => {
  return (
    <>
      <div className="mb-4">
        <label
          htmlFor="roleName"
          className="block text-black font-medium text-black-500 mb-1"
        >
          Role Name <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          id="roleName"
          className="mt-1 block text-black w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          placeholder="Enter role name"
          value={newRoleName}
          onChange={(e) => setNewRoleName(e.target.value)}
          maxLength={25}
        />
        <p className="text-xs text-gray-500 mt-1">
          Role name should be 5-25 characters and contain only alphabets and
          spaces.
        </p>
      </div>

      {canViewFunctions && (
        <div className="mb-4">
          <label
            htmlFor="courseName"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Functionalities <span className="text-red-500">*</span>
          </label>

          <div className="relative">
            <button
              type="button"
              className="mt-1 border border-gray-300 rounded-md shadow-sm px-3 py-2 bg-white text-left w-full cursor-pointer flex items-center justify-between"
              onClick={() => setShowFunctionDropdown(!showFunctionDropdown)}
            >
              <div className="flex flex-wrap">
                {selectedFunctionalityIDs.length > 0 ? (
                  <>
                    {selectedFunctionalityIDs.map((id) => {
                      const functionality = availableFunctionalities.find(
                        (f) => f.functionID === id
                      );
                      return functionality ? (
                        <span
                          key={id}
                          className="bg-indigo-100 text-indigo-800 rounded-full px-2 py-1 text-xs mr-1 mb-1"
                        >
                          {functionality.functionName}
                        </span>
                      ) : null;
                    })}
                  </>
                ) : (
                  <span className="text-gray-500">Select functionalities</span>
                )}
              </div>
              <svg
                className={`w-5 h-5 text-gray-400 ${
                  showFunctionDropdown ? "transform rotate-180" : ""
                }`}
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            {showFunctionDropdown && (
              <div className="absolute z-10 mt-1 w-full bg-white text-gray shadow-lg rounded-md max-h-60 overflow-auto">
                {availableFunctionalities.map((functionality) => (
                  <button
                    key={functionality.functionID}
                    type="button"
                    className="px-4 py-2 hover:bg-indigo-50 text-black cursor-pointer flex items-center"
                    onClick={() => {
                      const isSelected = selectedFunctionalityIDs.includes(
                        functionality.functionID
                      );
                      if (isSelected) {
                        setSelectedFunctionalityIDs(
                          selectedFunctionalityIDs.filter(
                            (id) => id !== functionality.functionID
                          )
                        );
                      } else {
                        setSelectedFunctionalityIDs([
                          ...selectedFunctionalityIDs,
                          functionality.functionID,
                        ]);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const isSelected = selectedFunctionalityIDs.includes(
                          functionality.functionID
                        );
                        if (isSelected) {
                          setSelectedFunctionalityIDs(
                            selectedFunctionalityIDs.filter(
                              (id) => id !== functionality.functionID
                            )
                          );
                        } else {
                          setSelectedFunctionalityIDs([
                            ...selectedFunctionalityIDs,
                            functionality.functionID,
                          ]);
                        }
                      }
                    }}
                    aria-label="Select functionality"
                  >
                    <input
                      type="checkbox"
                      checked={selectedFunctionalityIDs.includes(
                        functionality.functionID
                      )}
                      onChange={() => {}}
                      className="mr-2"
                    />
                    <span>{functionality.functionName}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

RoleForm.propTypes = {
  newRoleName: PropTypes.string.isRequired,
  setNewRoleName: PropTypes.func.isRequired,
  selectedFunctionalityIDs: PropTypes.array.isRequired,
  setSelectedFunctionalityIDs: PropTypes.func.isRequired,
  availableFunctionalities: PropTypes.array.isRequired,
  showFunctionDropdown: PropTypes.bool.isRequired,
  setShowFunctionDropdown: PropTypes.func.isRequired,
  canViewFunctions: PropTypes.bool.isRequired,
};

// Loading Button Component
const LoadingButton = ({
  isLoading,
  onClick,
  disabled,
  text,
  loadingText,
  className,
}) => {
  return (
    <button
      type="button"
      className={`px-4 py-2 text-sm font-medium ${className}`}
      onClick={onClick}
      disabled={disabled || isLoading}
    >
      {isLoading ? (
        <span className="flex items-center">
          <svg
            className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          {loadingText || "Processing..."}
        </span>
      ) : (
        text
      )}
    </button>
  );
};

LoadingButton.propTypes = {
  isLoading: PropTypes.bool.isRequired,
  onClick: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  text: PropTypes.node.isRequired,
  loadingText: PropTypes.string,
  className: PropTypes.string,
};

// Main Component
const AddRoleModals = ({
  showAddRoleModal,
  setShowAddRoleModal,
  newRoleName,
  setNewRoleName,
  selectedFunctionalityIDs,
  setSelectedFunctionalityIDs,
  availableFunctionalities,
  showFunctionDropdown,
  setShowFunctionDropdown,
  loading,
  setLoading,
  isEditMode,
  setIsEditMode,
  roleToEdit,
  setRoleToEdit,
  hasChanges,
  setHasChanges,
  initialRoleData,
  setInitialRoleData,
  showConfirmationModal,
  setShowConfirmationModal,
  roleToToggle,
  setRoleToToggle,
  toggleStatus,
  setToggleStatus,
  deactivationReason,
  setDeactivationReason,
  showDeactivationReasonModal,
  setShowDeactivationReasonModal,
  setShouldFetchFunctions,
  user,
  sessionID,
  canViewFunctions,
  dispatch,
}) => {
  // Check for changes in edit mode
  useEffect(() => {
    if (!isEditMode || !initialRoleData) {
      setHasChanges(false);
      return;
    }

    const nameChanged = newRoleName.trim() !== initialRoleData.roleName;

    let functionsChanged = false;
    if (canViewFunctions) {
      functionsChanged =
        selectedFunctionalityIDs.length !==
          initialRoleData.functionIDs.length ||
        !selectedFunctionalityIDs.every((id) =>
          initialRoleData.functionIDs.includes(id)
        );
    }

    setHasChanges(nameChanged || functionsChanged);
  }, [
    newRoleName,
    selectedFunctionalityIDs,
    isEditMode,
    initialRoleData,
    canViewFunctions,
    setHasChanges,
  ]);

  // Validation functions
  const validateRoleName = (name) => {
    if (!/^[A-Za-z\s]+$/.test(name)) {
      toast.error("Role name must contain only alphabets and spaces.");
      return false;
    }
    if (/^\s/.test(name)) {
      toast.error("Role name cannot start with a space.");
      return false;
    }
    if (/\s{2,}/g.test(name)) {
      toast.error("Role name cannot have multiple consecutive spaces.");
      return false;
    }

    // Check for more than 3 consecutive identical letters
    for (let i = 0; i < name.length - 3; i++) {
      const fourChars = name.substring(i, i + 4);
      const firstChar = name[i];
      if (
        firstChar === name[i + 1] &&
        firstChar === name[i + 2] &&
        firstChar === name[i + 3]
      ) {
        toast.error(
          `Role name cannot have more than 3 consecutive identical letters (like "${fourChars}").`
        );
        return false;
      }
    }
    return true;
  };

  // Handler functions
  const closeAddRoleModal = () => {
    setShowAddRoleModal(false);
    setNewRoleName("");
    setSelectedFunctionalityIDs([]);
    setIsEditMode(false);
    setRoleToEdit(null);
    setHasChanges(false);
    setInitialRoleData(null);
    setShowFunctionDropdown(false);
    setShouldFetchFunctions(false);
  };

  const validateRoleSubmission = () => {
    const { valid, message } = validateForumText1(newRoleName, 5, 25);
    if (!valid) {
      toast.error(message);
      return false;
    }

    if (!newRoleName.trim()) {
      toast.error("Role name cannot be empty");
      return false;
    }

    const roleNameRegex = /^(?=.*[a-zA-Z])[a-zA-Z\s]*$/;
    if (!roleNameRegex.test(newRoleName.trim())) {
      toast.error(
        "Role name must contain at least one alphabet and can only include alphabets and spaces."
      );
      return false;
    }

    if (selectedFunctionalityIDs.length === 0 && canViewFunctions) {
      toast.error("Please select at least one functionality");
      return false;
    }

    return true;
  };

  const handleAddRole = async () => {
    if (!validateRoleSubmission()) return;

    setLoading(true);
    try {
      const resultAction = await dispatch(
        addRole({
          roleName: newRoleName.trim(),
          functionIDs: canViewFunctions ? selectedFunctionalityIDs : [],
          sessionID,
        })
      );

      if (addRole.fulfilled.match(resultAction)) {
        toast.success(`Role "${newRoleName.trim()}" added successfully!`);
        closeAddRoleModal();
        setNewRoleName("");
        setSelectedFunctionalityIDs([]);
      } else {
        throw new Error(resultAction.payload);
      }
    } catch (err) {
      console.error("Add role error:", err);
      toast.error(`Error adding role: ${err.message}`);
    } finally {
      setLoading(false);
      setShowFunctionDropdown(false);
    }
  };

  const handleEditRole = async () => {
    if (!newRoleName.trim()) {
      toast.error("Role name cannot be empty");
      return;
    }

    if (!validateRoleName(newRoleName.trim())) {
      return;
    }

    setLoading(true);
    try {
      await dispatch(
        updateRoleDetails({
          roleID: roleToEdit,
          roleName: newRoleName.trim(),
          updatedDate: new Date().toISOString(),
          functionIDs: canViewFunctions ? selectedFunctionalityIDs : [],
          sessionID,
          userID: user?.userID,
        })
      ).unwrap();

      toast.success(`Role "${newRoleName.trim()}" updated successfully!`);
      closeAddRoleModal();
    } catch (err) {
      console.error("Edit role error:", err);
      toast.error(`Error editing role: ${err.message}`);
    } finally {
      setLoading(false);
      setShowFunctionDropdown(false);
    }
  };

  const closeDeactivationReasonModal = () => {
    setShowDeactivationReasonModal(false);
    setRoleToToggle(null);
    setDeactivationReason("");
  };

  const handleDeactivateRole = async () => {
    if (!deactivationReason.trim()) {
      toast.error("Please provide a reason for deactivation.");
      return;
    }

    setLoading(true);
    try {
      await dispatch(
        updateRoleStatus({
          roleID: roleToToggle,
          isActive: false,
          sessionID,
          updatedDate: new Date().toISOString(),
          userID: user?.userID,
          comments: deactivationReason.trim(),
        })
      ).unwrap();

      toast.success("Role deactivated successfully!");
      closeDeactivationReasonModal();
    } catch (err) {
      console.error("Deactivate role error:", err);
      toast.error(`Error deactivating role: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleActivateRole = async () => {
    setLoading(true);
    try {
      await dispatch(
        updateRoleStatus({
          roleID: roleToToggle,
          isActive: true,
          sessionID,
          updatedDate: new Date().toISOString(),
          userID: user?.userID,
          comments: "",
        })
      ).unwrap();

      toast.success("Role activated successfully!");
      setShowConfirmationModal(false);
    } catch (err) {
      console.error("Activate role error:", err);
      toast.error(`Error activating role: ${err.message}`);
    } finally {
      setLoading(false);
      setShowConfirmationModal(false);
    }
  };

  const handleToggleDeactivation = () => {
    setShowConfirmationModal(false);
    setShowDeactivationReasonModal(true);
  };

  // Render
  return (
    <>
      {/* Add/Edit Role Modal */}
      <Modal
        isOpen={showAddRoleModal}
        onClose={closeAddRoleModal}
        title={isEditMode ? "Edit Role" : "Add New Role"}
        className="max-w-4xl w-full h-fit"
      >
        <RoleForm
          newRoleName={newRoleName}
          setNewRoleName={setNewRoleName}
          selectedFunctionalityIDs={selectedFunctionalityIDs}
          setSelectedFunctionalityIDs={setSelectedFunctionalityIDs}
          availableFunctionalities={availableFunctionalities}
          showFunctionDropdown={showFunctionDropdown}
          setShowFunctionDropdown={setShowFunctionDropdown}
          canViewFunctions={canViewFunctions}
        />

        <div className="flex justify-end mt-6 space-x-3">
          <button
            type="button"
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            onClick={closeAddRoleModal}
            disabled={loading}
          >
            Cancel
          </button>

          <LoadingButton
            isLoading={loading}
            onClick={isEditMode ? handleEditRole : handleAddRole}
            disabled={loading || (isEditMode && !hasChanges)}
            text={
              isEditMode ? (
                <span
                  className={hasChanges ? "" : "opacity-50 cursor-not-allowed"}
                >
                  Save Changes
                </span>
              ) : (
                "Add Role"
              )
            }
            className={`text-white bg-indigo-600 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${
              loading ? "opacity-50 cursor-not-allowed" : ""
            }`}
          />
        </div>
      </Modal>

      {/* Confirmation Modal for Activation */}
      <Modal
        isOpen={showConfirmationModal}
        onClose={() => setShowConfirmationModal(false)}
        title="Confirm Action"
        className="max-w-md w-full"
      >
        <p className="text-gray-700 mb-6">
          Are you sure you want to {toggleStatus ? "activate" : "deactivate"}{" "}
          this role?
        </p>
        <div className="flex justify-end space-x-3">
          <button
            type="button"
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            onClick={() => setShowConfirmationModal(false)}
            disabled={loading}
          >
            Cancel
          </button>

          <LoadingButton
            isLoading={loading}
            onClick={
              toggleStatus ? handleActivateRole : handleToggleDeactivation
            }
            disabled={loading}
            text={toggleStatus ? "Activate" : "Deactivate"}
            className={`text-white ${
              toggleStatus
                ? "bg-green-600 hover:bg-green-700 focus:ring-green-500"
                : "bg-red-600 hover:bg-red-700 focus:ring-red-500"
            } rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2`}
          />
        </div>
      </Modal>

      {/* Deactivation Reason Modal */}
      <Modal
        isOpen={showDeactivationReasonModal}
        onClose={closeDeactivationReasonModal}
        title="Provide Deactivation Reason"
        className="max-w-md w-full"
      >
        <div className="mb-4">
          <label
            htmlFor="deactivationReason"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Reason <span className="text-red-500">*</span>
          </label>
          <textarea
            id="deactivationReason"
            className="mt-1 block text-black w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="Enter reason for deactivation"
            value={deactivationReason}
            onChange={(e) => setDeactivationReason(e.target.value)}
            rows={4}
          />
        </div>
        <div className="flex justify-end space-x-3">
          <button
            type="button"
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            onClick={closeDeactivationReasonModal}
            disabled={loading}
          >
            Cancel
          </button>

          <LoadingButton
            isLoading={loading}
            onClick={handleDeactivateRole}
            disabled={loading || !deactivationReason.trim()}
            text="Confirm Deactivation"
            className={`text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500`}
          />
        </div>
      </Modal>
    </>
  );
};

AddRoleModals.propTypes = {
  showAddRoleModal: PropTypes.bool.isRequired,
  setShowAddRoleModal: PropTypes.func.isRequired,
  newRoleName: PropTypes.string.isRequired,
  setNewRoleName: PropTypes.func.isRequired,
  selectedFunctionalityIDs: PropTypes.array.isRequired,
  setSelectedFunctionalityIDs: PropTypes.func.isRequired,
  availableFunctionalities: PropTypes.array.isRequired,
  showFunctionDropdown: PropTypes.bool.isRequired,
  setShowFunctionDropdown: PropTypes.func.isRequired,
  loading: PropTypes.bool.isRequired,
  setLoading: PropTypes.func.isRequired,
  isEditMode: PropTypes.bool.isRequired,
  setIsEditMode: PropTypes.func.isRequired,
  roleToEdit: PropTypes.string,
  setRoleToEdit: PropTypes.func.isRequired,
  hasChanges: PropTypes.bool.isRequired,
  setHasChanges: PropTypes.func.isRequired,
  initialRoleData: PropTypes.object,
  setInitialRoleData: PropTypes.func.isRequired,
  showConfirmationModal: PropTypes.bool.isRequired,
  setShowConfirmationModal: PropTypes.func.isRequired,
  roleToToggle: PropTypes.string,
  setRoleToToggle: PropTypes.func.isRequired,
  toggleStatus: PropTypes.bool.isRequired,
  setToggleStatus: PropTypes.func.isRequired,
  deactivationReason: PropTypes.string.isRequired,
  setDeactivationReason: PropTypes.func.isRequired,
  showDeactivationReasonModal: PropTypes.bool.isRequired,
  setShowDeactivationReasonModal: PropTypes.func.isRequired,
  setShouldFetchFunctions: PropTypes.func.isRequired,
  user: PropTypes.object,
  sessionID: PropTypes.string.isRequired,
  canViewFunctions: PropTypes.bool.isRequired,
  dispatch: PropTypes.func.isRequired,
};

export default AddRoleModals;
