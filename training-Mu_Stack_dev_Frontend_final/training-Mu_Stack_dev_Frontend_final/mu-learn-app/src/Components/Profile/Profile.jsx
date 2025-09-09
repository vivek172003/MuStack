import React from "react";
import { useSelector, useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import PropTypes from "prop-types";
import { logoutUser } from "../../redux/authSlice"; // Updated from 'logout' to 'logoutUser'
import {
  CgLogOut,
  FaTimes,
  FaUser,
  FaChartLine,
  FaShieldAlt,
  FaUserCog,
  FaInfoCircle,
} from "../../assets/AssetsImport";

const Profile = ({ isOpen, setIsOpen }) => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleLogout = async () => {
    try {
      await dispatch(logoutUser()).unwrap(); // Updated from dispatch(logout())
      navigate("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const loggedInUserString = sessionStorage.getItem("loggedInUser");
  const loggedInUser = loggedInUserString
    ? JSON.parse(loggedInUserString)
    : null;

  const userFunctionIDs =
    loggedInUser?.functions?.map((func) => func.functionID) || [];

  const shouldShowPanel4 = userFunctionIDs.includes(31);
  const shouldShowPanel5 = userFunctionIDs.includes(32);
  const TrackProgressView = userFunctionIDs.includes(36);

  return (
    <div
      className="fixed inset-0 flex pr-15 justify-end z-20 backdrop-blur-md "
      onClick={() => setIsOpen(false)}
      type="button"
      aria-label="Close Modal"
    >
      <dia
        className="relative w-full max-h-fit max-w-sm bg-white rounded-2xl shadow-xl overflow-hidden mt-20 mr-4"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Profile"
        tabIndex="-1"
        style={{ marginRight: "15px" }}
      >
        {/* Header Background with Gradient */}
        <div className="h-30  bg-gradient-to-r from-indigo-600 to-purple-600 relative overflow-hidden">
          <div className="absolute inset-0 opacity-20">
            {/* Dotted pattern overlay */}
            <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
              <defs>
                <pattern
                  id="dotPattern"
                  width="20"
                  height="20"
                  patternUnits="userSpaceOnUse"
                >
                  <circle cx="3" cy="3" r="1.5" fill="white" opacity="0.3" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#dotPattern)" />
            </svg>
          </div>

          {/* Close Button */}
          <button
            onClick={() => setIsOpen(false)}
            className="absolute right-4 cursor-pointer top-4 text-white bg-black bg-opacity-30 p-2 rounded-full hover:bg-opacity-50 transition-all duration-200"
            aria-label="Close"
          >
            <FaTimes size={16} />
          </button>

          {/* Wave svg at bottom */}
          <div className="absolute bottom-0 left-0 right-0">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 1440 320"
              className="w-full"
            >
              <path
                fill="#ffffff"
                fillOpacity="1"
                d="M0,256L48,245.3C96,235,192,213,288,213.3C384,213,480,235,576,229.3C672,224,768,192,864,192C960,192,1056,224,1152,218.7C1248,213,1344,171,1392,149.3L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
              ></path>
            </svg>
          </div>
        </div>

        {/* Profile Content */}
        <div className="px-6 pb-6 -mt-20 relative z-10">
          {/* Avatar - no flip effect */}
          <div className="relative h-32 w-32 mx-auto mb-4 rounded-full shadow-lg">
            <div className="absolute inset-0 rounded-full border-4 border-white overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8M3x8YXZhdGFyfGVufDB8fDB8fA%3D%3D&auto=format&fit=crop&w=500&q=60"
                alt="User Avatar"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* User Details */}
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-gray-800 mb-1">
              {user?.employeeName || "User Name"}
            </h1>
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-indigo-100 text-indigo-600">
              <span className="text-sm font-medium">
                {user?.roleName || user?.role || "Role"}
              </span>
            </div>
          </div>

          {/* User Info Card */}
          <div className="bg-gray-50 rounded-xl p-4 mb-6 shadow-sm border border-gray-100">
            <div className="flex items-center mb-3">
              <div className="bg-indigo-100 p-2.5 rounded-lg mr-3">
                <FaUser className="text-indigo-600" size={18} />
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-0.5">Email</p>
                <p className="font-medium text-gray-800">
                  {user?.email || "user@example.com"}
                </p>
              </div>
            </div>

            {/* Additional user info if available */}
            {user?.department && (
              <div className="flex items-center">
                <div className="bg-indigo-100 p-2.5 rounded-lg mr-3">
                  <FaInfoCircle className="text-indigo-600" size={18} />
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-0.5">Department</p>
                  <p className="font-medium text-gray-800">{user.department}</p>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 gap-3">
            {/* Role-specific buttons */}
            {user && (
              <>
                {shouldShowPanel4 && (
                  <Link
                    to="profile/controlpanel"
                    className="flex items-center justify-center gap-2 bg-indigo-600 p-3 rounded-xl shadow-sm hover:bg-indigo-700 transition-all duration-200"
                  >
                    <FaShieldAlt className="text-white" size={18} />
                    <span className="font-medium text-white">Admin Panel</span>
                  </Link>
                )}

                {shouldShowPanel5 && (
                  <Link
                    to="profile/controlpanel"
                    className="flex items-center justify-center gap-2 bg-emerald-600 p-3 rounded-xl shadow-sm hover:bg-emerald-700 transition-all duration-200"
                  >
                    <FaUserCog className="text-white" size={18} />
                    <span className="font-medium text-white">
                      Supervisor Panel
                    </span>
                  </Link>
                )}
              </>
            )}

            {/* Bottom action buttons */}
            <div className="flex flex-row justify-center items-center gap-3 mt-1">
              {TrackProgressView && (
                <Link
                  to="/profile/trackprogress"
                  className="flex items-center justify-center gap-2 w-full bg-white border border-gray-200 p-3 rounded-xl shadow-sm hover:shadow-md hover:bg-gray-50 transition-all duration-200"
                >
                  <FaChartLine className="text-indigo-600" size={18} />
                  <span className="font-medium text-gray-800">
                    Track Progress
                  </span>
                </Link>
              )}

              <button
                onClick={handleLogout}
                className="flex items-center w-full justify-center cursor-pointer gap-2 bg-gradient-to-r from-rose-500 to-red-500 p-3 rounded-xl shadow-sm hover:from-rose-600 hover:to-red-600 transition-all duration-200"
              >
                <CgLogOut className="text-white" size={20} />
                <span className="font-medium text-white ">Log Out</span>
              </button>
            </div>
          </div>
        </div>
      </dia>
    </div>
  );
};

Profile.propTypes = {
  isOpen: PropTypes.bool,
  setIsOpen: PropTypes.func,
};

export default Profile;
