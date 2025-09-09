import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { MdVisibility, MdVisibilityOff } from "react-icons/md";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import PropTypes from "prop-types";
import { X } from "../../assets/AssetsImport";
import {
  changePassword,
  clearPasswordChangeStatus,
} from "../../redux/authSlice";

const ChangePassword = ({ closeModal }) => {
  const [email, setEmail] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [emailError, setEmailError] = useState("");
  const [oldPasswordError, setOldPasswordError] = useState("");
  const [newPasswordError, setNewPasswordError] = useState("");

  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const dispatch = useDispatch();
  const { loading, error, passwordChangeSuccess } = useSelector(
    (state) => state.auth
  );

  // Initialize email from session storage if available
  useEffect(() => {
    const user = JSON.parse(sessionStorage.getItem("loggedInUser"));
    if (user?.email) {
      setEmail(user.email);
    }
  }, []);

  // Handle successful password change
  useEffect(() => {
    if (passwordChangeSuccess) {
      // Reset form
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");

      // Close modal after a delay
      setTimeout(() => {
        closeModal();
        dispatch(clearPasswordChangeStatus());
      }, 1500);
    }
  }, [passwordChangeSuccess, closeModal, dispatch]);

  // Password validation regex (at least 9 characters, uppercase, lowercase, number, special char)
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{9,}$/;

  // Email validation function
  const validateEmail = (email) => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      return { valid: false, message: "Invalid email format" };
    }
    return { valid: true };
  };

  // Password validation function
  const validatePassword = (password) => {
    return passwordRegex.test(password);
  };

  const handleEmailChange = (e) => {
    const email = e.target.value;
    setEmail(email);
    if (emailError && email.trim()) {
      const validation = validateEmail(email);
      if (validation.valid) {
        setEmailError("");
      }
    }
  };

  const validateEmailField = () => {
    if (!email.trim()) {
      setEmailError("Email is required");
      return false;
    } else {
      const validation = validateEmail(email);
      if (!validation.valid) {
        setEmailError(validation.message || "Invalid email format");
        return false;
      }
    }
    return true;
  };

  const handleOldPasswordChange = (e) => {
    const password = e.target.value;
    setOldPassword(password);
    if (oldPasswordError && password.trim()) {
      setOldPasswordError("");
    }
  };

  const validateOldPasswordField = () => {
    if (!oldPassword.trim()) {
      setOldPasswordError("Current password is required");
      return false;
    }
    return true;
  };

  const handleNewPasswordChange = (e) => {
    const password = e.target.value;
    setNewPassword(password);
    if (
      newPasswordError &&
      validatePassword(password) &&
      password === confirmPassword
    ) {
      setNewPasswordError("");
    }
  };

  const handleConfirmPasswordChange = (e) => {
    const password = e.target.value;
    setConfirmPassword(password);
    if (
      newPasswordError &&
      validatePassword(newPassword) &&
      newPassword === password
    ) {
      setNewPasswordError("");
    }
  };

  const validateNewPasswordFields = () => {
    if (!validatePassword(newPassword)) {
      setNewPasswordError(
        "Password must be at least 9 characters with uppercase, lowercase, number, and special character"
      );
      return false;
    }
    if (newPassword !== confirmPassword) {
      setNewPasswordError("Passwords do not match");
      return false;
    }
    if (newPassword === oldPassword) {
      setNewPasswordError(
        "New password cannot be the same as your current password"
      );
      return false;
    }
    return true;
  };

  const toggleShowOldPassword = () => {
    setShowOldPassword(!showOldPassword);
  };

  const toggleShowNewPassword = () => {
    setShowNewPassword(!showNewPassword);
  };

  const toggleShowConfirmPassword = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Validate all fields
    const isEmailValid = validateEmailField();
    const isOldPasswordValid = validateOldPasswordField();
    const isNewPasswordValid = validateNewPasswordFields();

    if (isEmailValid && isOldPasswordValid && isNewPasswordValid) {
      // Dispatch action to change password
      dispatch(
        changePassword({
          email,
          oldPassword,
          newPassword,
        })
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop with blur effect */}
      <button
        type="button"
        onClick={closeModal}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            closeModal();
          }
        }}
        className="absolute inset-0 bg-opacity-50 backdrop-blur-sm w-full h-full"
        aria-label="Close modal"
      ></button>

      {/* Toast container */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />

      {/* Modal container */}
      <div className="bg-gray-700 w-full max-w-md rounded-lg shadow-lg z-10 overflow-hidden transform transition-all">
        {/* Modal content */}
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-200 ">
              Change Password
            </h2>
            <button
              className="text-gray-200 cursor-pointer bg-black p-1 rounded-full transition-colors"
              onClick={closeModal}
              disabled={loading}
            >
              <X />
            </button>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            {/* Email Field */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-200 mb-1"
              >
                Email Address
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={handleEmailChange}
                placeholder="Enter your email"
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                  emailError ? "border-red-500" : "border-gray-300"
                } bg-white text-gray-900`}
                disabled={loading}
              />
              {emailError && (
                <div className="text-red-500 text-sm mt-1">{emailError}</div>
              )}
            </div>

            {/* Old Password Field */}
            <div>
              <label
                htmlFor="oldPassword"
                className="block text-sm font-medium text-gray-200 mb-1"
              >
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showOldPassword ? "text" : "password"}
                  id="oldPassword"
                  value={oldPassword}
                  onChange={handleOldPasswordChange}
                  placeholder="Enter current password"
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                    oldPasswordError ? "border-red-500" : "border-gray-300"
                  } bg-white text-gray-900 pr-10`}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={toggleShowOldPassword}
                  className="absolute cursor-pointer inset-y-0 right-0 pr-3 flex items-center text-gray-500"
                  disabled={loading}
                >
                  {showOldPassword ? (
                    <MdVisibilityOff className="h-5 w-5" />
                  ) : (
                    <MdVisibility className="h-5 w-5" />
                  )}
                </button>
              </div>
              {oldPasswordError && (
                <div className="text-red-500 text-sm mt-1">
                  {oldPasswordError}
                </div>
              )}
            </div>

            {/* New Password Field */}
            <div>
              <label
                htmlFor="newPassword"
                className="block text-sm font-medium text-gray-200 mb-1"
              >
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  id="newPassword"
                  value={newPassword}
                  onChange={handleNewPasswordChange}
                  placeholder="Enter new password"
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                    newPasswordError ? "border-red-500" : "border-gray-300"
                  } bg-white text-gray-900 pr-10`}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={toggleShowNewPassword}
                  className="absolute inset-y-0 cursor-pointer right-0 pr-3 flex items-center text-gray-500"
                  disabled={loading}
                >
                  {showNewPassword ? (
                    <MdVisibilityOff className="h-5 w-5" />
                  ) : (
                    <MdVisibility className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password Field */}
            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-gray-200 mb-1"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  id="confirmPassword"
                  value={confirmPassword}
                  onChange={handleConfirmPasswordChange}
                  placeholder="Confirm new password"
                  className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                    newPasswordError ? "border-red-500" : "border-gray-300"
                  } bg-white text-gray-900 pr-10`}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={toggleShowConfirmPassword}
                  className="absolute inset-y-0 cursor-pointer right-0 pr-3 flex items-center text-gray-500"
                  disabled={loading}
                >
                  {showConfirmPassword ? (
                    <MdVisibilityOff className="h-5 w-5" />
                  ) : (
                    <MdVisibility className="h-5 w-5" />
                  )}
                </button>
              </div>
              {newPasswordError && (
                <div className="text-red-500 text-sm mt-1">
                  {newPasswordError}
                </div>
              )}
              <p className="text-xs text-gray-300 mt-2">
                Password must be at least 9 characters and include uppercase,
                lowercase, number, and special character.
              </p>
            </div>

            {/* Display API errors if any */}
            {error && (
              <div className="text-red-500 text-sm p-2 bg-red-100 rounded">
                {error}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-between pt-4">
              <button
                type="submit"
                className={`px-4 py-2 cursor-pointer ${
                  loading ? "bg-blue-400" : "bg-blue-600 hover:bg-blue-700"
                } text-white rounded-lg transition-colors flex items-center`}
                disabled={loading}
              >
                {loading ? "Processing..." : "Change Password"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

ChangePassword.propTypes = {
  closeModal: PropTypes.func.isRequired,
};
export default ChangePassword;
