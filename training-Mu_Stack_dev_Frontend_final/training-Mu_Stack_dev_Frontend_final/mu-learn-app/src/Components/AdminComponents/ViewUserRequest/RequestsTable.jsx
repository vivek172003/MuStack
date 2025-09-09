import React from "react";
import PropTypes from "prop-types";
import { FaTimes, FaCheck } from "../../../assets/AssetsImport";
import { RequestPropType, RolePropType, ColumnPropType } from "./PropTypes";
import CustomDropdown from "./DropDown";

const RequestsTable = ({
  requests = [],
  roles = [],
  selectedRoles = {},
  handleRoleChange,
  handleApprove,
  openDeclineModal,
  loading = false,
  processingRequestIds = [],
  showActions = true,
  title = "Requests",
  columns = [],
  isDeclinedView = false,
}) => {
  // Safety check to ensure requests is an array
  const requestsArray = Array.isArray(requests) ? requests : [];

  // Format roles for CustomDropdown
  const roleOptions = roles.map((role) => ({
    value: role.roleName,
    label: role.roleName,
  }));

  return (
    <div className="w-full shadow-md rounded-lg">
      <div className="overflow-x-auto rounded-lg max-h-96 custom-scrollbar">
        <table className="w-full bg-gray-800 relative">
          <thead className="bg-gray-700 text-gray-200 uppercase text-sm sticky top-0 z-10">
            <tr className="text-gray-200 uppercase text-sm leading-normal">
              {columns.map((col) => (
                <th
                  key={col.key || col.header}
                  className="px-2 py-3 text-left whitespace-nowrap"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-gray-300 text-sm">
            {requestsArray.length > 0 ? (
              requestsArray.map((request) => (
                <tr
                  key={request.userRequestID}
                  className="border-b border-gray-700 hover:bg-gray-600"
                >
                  {columns.map((col) => {
                    if (col.key === "userRequestID") {
                      return (
                        <td key={col.key} className="p-3 text-left whitespace-nowrap">
                          {request.userRequestID}
                        </td>
                      );
                    } else if (col.key === "roleSelector" && !isDeclinedView && showActions) {
                      // Only show roleSelector for pending requests
                      return (
                        <td key={col.key} className="p-3 text-center whitespace-nowrap">
                          <div className="z-20"> {/* Lower z-index than header */}
                            <CustomDropdown
                              options={roleOptions}
                              value={selectedRoles[request.userRequestID] || ""}
                              onChange={(e) =>
                                handleRoleChange(request.userRequestID, e.target.value)
                              }
                              placeholder="Select Role"
                              className="px-3 w-full"
                              disabled={processingRequestIds.includes(request.userRequestID)}
                            />
                          </div>
                        </td>
                      );
                    } else if (col.key === "actions" && !isDeclinedView && showActions) {
                      // Only show actions for pending requests
                      return (
                        <td key={col.key} className="p-3 text-center whitespace-nowrap">
                          <div className="flex justify-center items-center gap-2">
                            <button
                              onClick={() => handleApprove(request.userRequestID)}
                              className={`bg-green-500 hover:bg-green-600 text-white p-1.5 rounded ${
                                processingRequestIds.includes(request.userRequestID)
                                  ? "opacity-50 cursor-not-allowed"
                                  : ""
                              }`}
                              disabled={processingRequestIds.includes(
                                request.userRequestID
                              )}
                              title="Approve"
                            >
                              <FaCheck />
                            </button>
                            <button
                              onClick={() => openDeclineModal(request.userRequestID)}
                              className={`bg-red-500 hover:bg-red-600 text-white p-1.5 rounded ${
                                processingRequestIds.includes(request.userRequestID)
                                  ? "opacity-50 cursor-not-allowed"
                                  : ""
                              }`}
                              disabled={processingRequestIds.includes(
                                request.userRequestID
                              )}
                              title="Decline"
                            >
                              <FaTimes />
                            </button>
                          </div>
                        </td>
                      );
                    } else if (col.key === "createdDate") {
                      const date = new Date(request.createdDate);
                      const formattedDate = isNaN(date.getTime())
                        ? "Invalid Date"
                        : date.toLocaleString();
                      return (
                        <td key={col.key} className="p-3 text-left whitespace-nowrap">
                          {formattedDate}
                        </td>
                      );
                    } else if ((col.key === "actions" || col.key === "roleSelector") && isDeclinedView) {
                      // Skip these columns for declined view
                      return <td key={col.key} className="p-3 text-center"></td>;
                    }
                    return (
                      <td key={col.key} className="p-3 text-left whitespace-nowrap">
                        {request[col.key] || "N/A"}
                      </td>
                    );
                  })}
                </tr>
              ))
            ) : (
              <tr className="text-center">
                <td colSpan={columns.length} className="p-3">
                  {loading ? "Loading..." : `No ${title.toLowerCase()} found`}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

RequestsTable.propTypes = {
  requests: PropTypes.arrayOf(RequestPropType),
  roles: PropTypes.arrayOf(RolePropType),
  selectedRoles: PropTypes.objectOf(PropTypes.string),
  handleRoleChange: PropTypes.func,
  handleApprove: PropTypes.func,
  openDeclineModal: PropTypes.func,
  loading: PropTypes.bool,
  processingRequestIds: PropTypes.arrayOf(PropTypes.number),
  showActions: PropTypes.bool,
  title: PropTypes.string,
  columns: PropTypes.arrayOf(ColumnPropType),
  isDeclinedView: PropTypes.bool,
};

export default RequestsTable;