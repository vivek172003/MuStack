import {
  AiOutlineEye,
  AiOutlinePlus,
  GiPoliceOfficerHead,
  IoIosPeople,
  FaFileExcel,
  MdOutlineQuiz,
  VscHome,
  ChevronRight,
  ChevronLeft,
  Bookmark,
  ChevronDown,
} from "../../assets/AssetsImport";
import PropTypes from "prop-types";
import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setSelectedComponent } from "../../redux/AdminSidebarslice";

const AdminSideBar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [openSection, setOpenSection] = useState("courses"); // Default open section
  const dispatch = useDispatch();
  const selectedComponent = useSelector(
    (state) => state.adminSidebar.selectedComponent
  );
  const user = useSelector((state) => state.auth.user);
  const userFunctionIDs = user?.functions?.map((func) => func.functionID) || [];
  const ViewQuestionBankAccess = userFunctionIDs.includes(58);
  const ViewReferenceMaterials = userFunctionIDs.includes(27);
  const ViewRequestStatus = userFunctionIDs.includes(66);
  const ViewAllEmployees = userFunctionIDs.includes(71);
  const ViewAllRoles = userFunctionIDs.includes(67);
  const ViewCourseSection = userFunctionIDs.includes(80);
  const ViewUserSection = userFunctionIDs.includes(81);
  const ViewRoleSection = userFunctionIDs.includes(82);

  const toggleSection = (section) => {
    setOpenSection((prev) => (prev === section ? null : section));
  };

  return (
    <aside
      className={`h-screen bg-gray-800 pt-15 text-white transition-all duration-300 relative ${
        isOpen ? "w-64" : "w-14"
      }`}
    >
      <div className="flex flex-col h-full overflow-y-auto">
        {/* Logo & Toggle */}
        <div className="flex items-center p-4">
          {isOpen ? (
            <h1 className="text-gray-500 text-2xl truncate">
              Hi <span className="text-purple-500">{user.employeeName}</span>
            </h1>
          ) : (
            <button
              aria-label="Open sidebar"
              onClick={() => setIsOpen(!isOpen)}
              className="focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <GiPoliceOfficerHead className="text-gray-100 text-3xl" />
            </button>
          )}
        </div>
        <hr className="border-gray-600" />

        {/* Sidebar Toggle Button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          aria-label={isOpen ? "Collapse sidebar" : "Expand sidebar"}
          className="absolute border-l-1 border-gray-50 cursor-pointer top-1/2 right-0 w-5 h-20 z-10 transform -translate-y-1/2 bg-gray-600 rounded-l-md"
        >
          {isOpen ? <ChevronLeft /> : <ChevronRight />}
        </button>

        {!isOpen && (
          <div className="flex items-center justify-start mb-16 h-full">
            <p
              className="text-gray-400 text-2xl font-semibold tracking-wide"
              style={{
                writingMode: "vertical-rl",
                transform: "rotate(180deg)",
                whiteSpace: "nowrap",
              }}
            >
              Control <span className="text-purple-500">Panel</span>
            </p>
          </div>
        )}

        {isOpen && (
          <nav className="space-y-3 mt-5">
            <NavItem
              icon={VscHome}
              onClick={() => dispatch(setSelectedComponent("AdminIntro"))}
              text="Intro To Admin"
              isOpen={isOpen}
              isSelected={selectedComponent === "AdminIntro"}
            />

            {/* Courses Section */}
            <div>
              {ViewCourseSection && (
                <>
                  <button
                    onClick={() => toggleSection("courses")}
                    className="group flex w-full items-center justify-between text-gray-400 px-4 py-2 cursor-pointer"
                    aria-expanded={openSection === "courses"}
                    aria-controls="courses-menu"
                  >
                    <h2 className="text-sm truncate">Task on Courses</h2>
                    <div className="p-1 rounded group-hover:bg-gray-700">
                      {openSection === "courses" ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </div>
                  </button>

                  {openSection === "courses" && (
                    <div id="courses-menu" className="space-y-1 cursor-pointer">
                      <NavItem
                        icon={AiOutlinePlus}
                        text="All Courses"
                        isOpen={isOpen}
                        onClick={() =>
                          dispatch(setSelectedComponent("AddCourse"))
                        }
                        isSelected={selectedComponent === "AddCourse"}
                      />
                      <NavItem
                        icon={FaFileExcel}
                        text="Add Course By Excel"
                        isOpen={isOpen}
                        onClick={() =>
                          dispatch(setSelectedComponent("AddCourseByExcel"))
                        }
                        isSelected={selectedComponent === "AddCourseByExcel"}
                      />
                      {ViewQuestionBankAccess && (
                        <NavItem
                          icon={MdOutlineQuiz}
                          text="Question Bank"
                          isOpen={isOpen}
                          onClick={() =>
                            dispatch(setSelectedComponent("QuestionBank"))
                          }
                          isSelected={selectedComponent === "QuestionBank"}
                        />
                      )}
                      {ViewReferenceMaterials && (
                        <NavItem
                          icon={Bookmark}
                          text="Reference Materials"
                          isOpen={isOpen}
                          onClick={() =>
                            dispatch(setSelectedComponent("ReferenceMaterials"))
                          }
                          isSelected={
                            selectedComponent === "ReferenceMaterials"
                          }
                        />
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Users Section */}
            <div>
              {ViewUserSection && (
                <>
                  <button
                    onClick={() => toggleSection("users")}
                    className="group flex w-full items-center justify-between text-gray-400 px-4 py-2 cursor-pointer"
                    aria-expanded={openSection === "users"}
                    aria-controls="users-menu"
                  >
                    <h2 className="text-sm truncate">Task on Users</h2>
                    <div className="p-1 rounded group-hover:bg-gray-700">
                      {openSection === "users" ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </div>
                  </button>

                  {openSection === "users" && (
                    <div
                      id="users-menu"
                      className="pl-3 space-y-1 cursor-pointer"
                    >
                      {ViewAllEmployees && (
                        <NavItem
                          icon={IoIosPeople}
                          text="View Employee"
                          isOpen={isOpen}
                          onClick={() =>
                            dispatch(setSelectedComponent("ViewAllEmployee"))
                          }
                          isSelected={selectedComponent === "ViewAllEmployee"}
                        />
                      )}
                      {ViewRequestStatus && (
                        <NavItem
                          icon={AiOutlineEye}
                          text="View Request"
                          isOpen={isOpen}
                          onClick={() =>
                            dispatch(setSelectedComponent("ViewUserRequest"))
                          }
                          isSelected={selectedComponent === "ViewUserRequest"}
                        />
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Roles Section */}
            <div>
              {ViewRoleSection && (
                <>
                  <button
                    onClick={() => toggleSection("roles")}
                    className="group flex w-full items-center justify-between text-gray-400 px-4 py-2 cursor-pointer"
                    aria-expanded={openSection === "roles"}
                    aria-controls="roles-menu"
                  >
                    <h2 className="text-sm truncate">Task on Roles</h2>
                    <div className="p-1 rounded group-hover:bg-gray-700">
                      {openSection === "roles" ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </div>
                  </button>

                  {openSection === "roles" && (
                    <div
                      id="roles-menu"
                      className="pl-3 space-y-1 cursor-pointer"
                    >
                      {ViewAllRoles && (
                        <NavItem
                          icon={AiOutlinePlus}
                          text="Add Role"
                          isOpen={isOpen}
                          onClick={() =>
                            dispatch(setSelectedComponent("AddRole"))
                          }
                          isSelected={selectedComponent === "AddRole"}
                        />
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </nav>
        )}
      </div>
    </aside>
  );
};

const NavItem = ({ icon: Icon, text, isOpen, onClick, isSelected }) => (
  <div className="relative">
    {/* Top Decorations (Only Show When Selected) */}
    {isSelected && (
      <>
        <div className="absolute w-4 rounded-tl-full h-4 bg-purple-600 right-0 -top-4"></div>
        <div className="absolute w-4 rounded-br-full h-4 bg-gray-800 right-0 -top-4"></div>
      </>
    )}

    {/* Main Nav Item */}
    <button
      onClick={onClick}
      className={`group flex items-center px-4 py-2 rounded-l-4xl truncate w-full text-left cursor-pointer
        ${isSelected ? "bg-purple-600 text-white " : ""}
      `}
      aria-label={`Navigate to ${text}`}
      type="button"
    >
      {/* Icon with hover effect only when not selected */}
      <div
        className={`p-1 rounded-md transition flex-shrink-0
          ${!isSelected ? "group-hover:bg-gray-700" : ""}
        `}
      >
        <Icon className="w-6 h-6" />
      </div>
      {/* Text (No hover effect on itself, but triggers the icon hover effect) */}
      {isOpen && <span className="ml-3 truncate">{text}</span>}
    </button>

    {/* Bottom Decorations (Only Show When Selected) */}
    {isSelected && (
      <>
        <div className="absolute w-4 rounded-bl-full h-4 bg-purple-600 right-0 -bottom-4"></div>
        <div className="absolute w-4 rounded-tr-full h-4 bg-gray-800 right-0 -bottom-4"></div>
      </>
    )}
  </div>
);

NavItem.propTypes = {
  icon: PropTypes.elementType.isRequired,
  text: PropTypes.string.isRequired,
  isOpen: PropTypes.bool.isRequired,
  onClick: PropTypes.func.isRequired,
  isSelected: PropTypes.bool,
};

NavItem.defaultProps = {
  isSelected: false,
};

export default AdminSideBar;