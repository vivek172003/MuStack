import React, { useState } from "react";
import { useDispatch } from "react-redux";
import { clearAuthError } from "../../redux/authSlice";
import Logo from "../../Components/Logo/Logo";
import {
  MdOutlineKeyboardArrowLeft,
  MdOutlineKeyboardArrowRight,
} from "../../assets/AssetsImport";
import { Login, RequestAccess, ChangePassword } from "../../Components";
export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const dispatch = useDispatch();

  const handleToggleForm = (loginState) => {
    // Clear Redux error state
    dispatch(clearAuthError());

    // Toggle form state
    setIsLogin(loginState);
    console.log("Login state:", loginState);
  };

  const handleForgotPassword = () => {
    setShowForgotModal(true);
    console.log("Forgot password clicked");
  };

  const closeModal = () => {
    setShowForgotModal(false);
    console.log("Modal closed");
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-l p-4">
      {/* Logo */}
      <div className="absolute top-0 left-0 m-5">
        <Logo />
      </div>

      <div className="relative w-full max-w-3xl min-h-[550px] bg-white rounded-2xl shadow-lg overflow-hidden transition-all duration-500">
        {/* Toggle Background Section */}
        <div
          className={`absolute top-0 w-full md:w-1/2 h-full z-10 flex flex-col items-center justify-center p-6 md:p-10 bg-gradient-to-r from-gray-600 via-purple-800 to-indigo-900 text-white transition-all duration-700 ${
            isLogin
              ? "left-full md:left-1/2 rounded-l-[35%]"
              : "md:left-0 left-full rounded-r-[35%]"
          }`}
        >
          <h1 className="text-xl md:text-2xl font-bold">
            {isLogin ? "Request to Mu-Stack" : "Join Us!"}
          </h1>
          <p className="mt-2 text-center">
            {isLogin
              ? "Request Access will take time. Please be patient."
              : "Create an account to get started!"}
          </p>
          <button
            className="mt-4 px-6 py-2 cursor-pointer bg-white text-indigo-900 font-bold rounded-lg shadow-md hover:bg-gray-200 transition-all"
            onClick={() => handleToggleForm(!isLogin)}
          >
            {isLogin ? "Request Access" : "Login"}
          </button>
        </div>

        {/* Form Section */}
        <div className="relative w-full h-full flex">
          {/* Login Form */}
          <div
            className={`absolute top-0 w-full md:w-1/2 mt-15 flex flex-col items-center justify-center p-2 md:p-10 transition-all duration-700 ${
              isLogin ? "left-0 opacity-100" : "-left-full opacity-0"
            }`}
          >

            <Login handleForgotPassword={handleForgotPassword} />

            <span className="absolute cursor-pointer -bottom-20 right-18 font-semibold text-black md:hidden">
              Request Access
            </span>
            <button
              className="absolute -bottom-22 cursor-pointer right-6 md:hidden bg-indigo-900 text-white w-10 h-10 rounded-full flex items-center justify-center shadow-md hover:bg-indigo-700 transition-all"
              onClick={() => handleToggleForm(false)}
            >
              <MdOutlineKeyboardArrowRight />
            </button>
          </div>

          {/* Register Form */}
          <div
            className={`absolute top-0 w-full md:w-1/2 flex flex-col items-center justify-center p-6 md:p-10 transition-all duration-700 ${
              isLogin ? "right-full opacity-0" : "right-0 opacity-100"
            }`}
          >
          
            <RequestAccess handleToggleForm={handleToggleForm} />

            <span className="absolute -bottom-27.5 right-18 font-semibold text-black md:hidden">
              Login
            </span>
            <button
              className="absolute cursor-pointer -bottom-30 right-6 md:hidden bg-indigo-900 text-white w-10 h-10 rounded-full flex items-center justify-center shadow-md hover:bg-indigo-700 transition-all"
              onClick={() => handleToggleForm(true)}
            >
              <MdOutlineKeyboardArrowLeft />
            </button>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && <ChangePassword closeModal={closeModal} />}
    </div>
  );
}
