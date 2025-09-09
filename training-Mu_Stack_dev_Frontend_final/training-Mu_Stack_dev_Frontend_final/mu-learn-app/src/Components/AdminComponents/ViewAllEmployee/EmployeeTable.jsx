import React from "react";
import { MdEdit, MdAddCircle, TbCancel } from "../../../assets/AssetsImport";
import PropTypes from "prop-types";

const EmployeeTable = ({
  filteredEmployees,
  openEditModal,
  openDeleteModal,
}) => {
  return (
    <div className="overflow-x-auto bg-gray-800 rounded-lg shadow">
      <div className="max-h-96 overflow-y-auto">
        <table className="min-w-full divide-y divide-gray-700">
          <thead className="bg-gray-700 sticky top-0 z-10">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                User ID
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                Employee ID
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                Email
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                Role
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-gray-800 divide-y divide-gray-700">
            {filteredEmployees.length > 0 ? (
              filteredEmployees.map((employee,index) => (
                <tr key={employee.userID} className="hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                    {index+1}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                    {employee.employeeID}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                    {employee.employeeName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                    {employee.email}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                    <span
                      className={`py-1 px-3 rounded-full text-xs ${
                        employee.roleName === "Admin"
                          ? "bg-white font-bold text-black"
                          : "bg-blue-500 text-white font-bold"
                      }`}
                    >
                      {employee.roleName || "Unknown"}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span
                      className={`px-3 py-1 inline-flex items-center justify-center text-xs leading-5 font-semibold rounded-full 
    ${
      employee.isActive
        ? "bg-green-900 text-green-200 border border-green-500"
        : "bg-red-900 text-red-200 border border-red-500"
    }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          employee.isActive ? "bg-green-400" : "bg-red-400"
                        } mr-1.5`}
                      ></span>
                      {employee.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => openEditModal(employee)}
                      className="text-indigo-600 text-lg cursor-pointer bg-gray-100 p-1 text-md rounded-full hover:text-indigo-900 mr-4"
                    >
                      <MdEdit />
                    </button>
                    <button
                      onClick={() => openDeleteModal(employee)}
                      className={`cursor-pointer text-lg ${
                        employee.isActive
                          ? "text-red-600 hover:text-red-900 bg-gray-100 p-1 text-md rounded-full"
                          : "text-green-600 hover:text-green-900 bg-gray-100 p-1 text-md rounded-full "
                      }`}
                    >
                      {employee.isActive ? <TbCancel /> : <MdAddCircle />}
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan="7"
                  className="px-6 py-8 text-center text-gray-300 text-lg"
                >
                  No data available
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

EmployeeTable.propTypes = {
  filteredEmployees: PropTypes.array.isRequired,
  openEditModal: PropTypes.func.isRequired,
  openDeleteModal: PropTypes.func.isRequired,
};

export default EmployeeTable;
