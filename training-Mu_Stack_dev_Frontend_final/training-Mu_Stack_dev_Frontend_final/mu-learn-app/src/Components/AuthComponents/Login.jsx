import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { loginUser, clearAuthError } from "../../redux/authSlice";
import { validateEmail } from "../../inputvalidation";
import { MdVisibility, MdVisibilityOff } from "../../assets/AssetsImport";
import PropTypes from "prop-types";

const Login = ({ handleForgotPassword }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { error } = useSelector((state) => state.auth);

  // Password validation regex (at least 9 characters, uppercase, lowercase, number, special char)
  const passwordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{9,}$/;

  // Password validation function
  const validatePassword = (password) => {
    return passwordRegex.test(password);
  };

  useEffect(() => {
    if (error) {
      // Normalize to string in case error is an object
      const errorText = typeof error === "string" ? error : String(error);
  
      // Custom handling for generic server-side errors
      if (
        errorText.toLowerCase().includes("server error") ||
        errorText.toLowerCase().includes("authentication failed")
      ) {
        setErrorMessage("Invalid email ID or password");
      } else {
        setErrorMessage(errorText);
      }
  
      // Clear Redux error after processing
      dispatch(clearAuthError());
    }
  }, [error, dispatch]);
  

  const handleUsernameChange = (e) => {
    const value = e.target.value;
    setUsername(value);

    // Check explicitly for leading space first
    if (value.startsWith(" ")) {
      setUsernameError("Email cannot start with a space");
      return;
    }

    // Check for any spaces in the email
    if (value.includes(" ")) {
      setUsernameError("Email cannot contain spaces");
      return;
    }

    // Then use the validation function
    const validation = validateEmail(value);
    if (!validation.valid) {
      setUsernameError(validation.message);
    } else {
      setUsernameError("");
    }
  };

  const handlePasswordChange = (e) => {
    const value = e.target.value;
    setPassword(value);

    // Check if password starts with space
    if (value.startsWith(" ")) {
      setPasswordError("Password cannot start with a space");
      return;
    }

    // Regular password validation
    if (!value.trim()) {
      setPasswordError("Password is required");
    } else if (!validatePassword(value)) {
      setPasswordError(
        "Password must be at least 9 characters with 1 uppercase, 1 lowercase, 1 number, and 1 special character"
      );
    } else {
      setPasswordError("");
    }
  };

  // Validate login form
  const validateLoginForm = () => {
    let isValid = true;

    // Username/Email validation
    if (!username.trim()) {
      setUsernameError("Email is required");
      isValid = false;
    } else {
      // Use the imported validateEmail which returns an object
      const validation = validateEmail(username);
      if (!validation.valid) {
        setUsernameError(validation.message);
        isValid = false;
      } else {
        setUsernameError("");
      }
    }

    // Password validation
    if (!password.trim()) {
      setPasswordError("Password is required");
      isValid = false;
    } else if (!validatePassword(password)) {
      setPasswordError(
        "Password must be at least 9 characters with 1 uppercase, 1 lowercase, 1 number, and 1 special character"
      );
      isValid = false;
    } else {
      setPasswordError("");
    }

    return isValid;
  };

  const handleLogin = () => {
    if (validateLoginForm()) {
      // Clear previous errors
      setErrorMessage("");

      dispatch(loginUser({ username, password }))
        .unwrap()
        .then(() => {
          // Success handler
          setUsername("");
          setPassword("");
          setTimeout(() => {
            navigate("/", { state: { fromLoginPage: true } });
          }, 1000);
        })
        .catch((err) => {
          // Transform any error to user-friendly message
          console.log("Login error:", err);
          const message =
          typeof err === "string"
            ? err
            : err?.message || "Invalid email ID or password";

        setErrorMessage(message);
        });
    }
  };

  return (
    <>
      <h1 className="text-2xl md:text-3xl font-bold mb-6 text-black">Log In</h1>
      <div className="flex flex-col items-start w-full max-w-xs mb-3">
        <label className="text-sm text-black" htmlFor="Email">
          Email
        </label>
        <input
          type="email"
          id="Email"
          placeholder="jack.s@mu-sigma.com"
          value={username}
          onChange={handleUsernameChange}
          className={`p-3 mt-2 border ${
            usernameError ? "border-red-500" : "border-gray-900"
          } rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-shadow shadow-sm bg-white text-gray-800`}
        />
      </div>

      {/* Password field in login form */}
      <div className="flex flex-col items-start w-full max-w-xs mb-3">
        <label className="text-sm text-black" htmlFor="Password">
          Password
        </label>
        <div className="relative w-full">
          <input
            type={showLoginPassword ? "text" : "password"}
            value={password}
            id="Password"
            placeholder="********"
            onChange={handlePasswordChange}
            className={`p-3 mt-2 border ${
              passwordError ? "border-red-500" : "border-gray-900"
            } rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-shadow shadow-sm bg-white text-gray-800`}
          />
          <button
            type="button"
            className="absolute right-3 cursor-pointer top-5 text-gray-500"
            onClick={() => setShowLoginPassword(!showLoginPassword)}
          >
            {showLoginPassword ? (
              <MdVisibilityOff size={20} />
            ) : (
              <MdVisibility size={20} />
            )}
          </button>
        </div>
      </div>
      <button
        className="mt-2 text-indigo-600 text-sm cursor-pointer hover:underline"
        onClick={handleForgotPassword}
      >
        Change Password?
      </button>

      <button
        className="mt-4 bg-indigo-900 cursor-pointer text-white px-6 py-2 rounded-lg w-1/2 max-w-xs shadow-md hover:bg-indigo-700 transition-all"
        onClick={handleLogin}
      >
        Log In
      </button>

      {/* Error messages at bottom */}
      <div className="w-full max-w-xs mt-4">
        {(usernameError || passwordError || errorMessage) && (
          <ul className="list-disc">
            {usernameError && (
              <li className="text-red-500 text-sm">{usernameError}</li>
            )}
            {passwordError && (
              <li className="text-red-500 text-sm">{passwordError}</li>
            )}
            {errorMessage && (
              <li className="text-red-700 text-sm">{errorMessage}</li>
            )}
          </ul>
        )}
      </div>
    </>
  );
};
Login.propTypes = {
  handleForgotPassword: PropTypes.func.isRequired,
};

export default Login;
