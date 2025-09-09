import React, { useState, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import { requestAccess } from "../../redux/authSlice";
import {
  validateEmployeeId,
  validateFullName,
  validateEmail,
} from "../../inputvalidation";
import PropTypes from "prop-types";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const RequestAccess = ({ handleToggleForm }) => {
  const [fullName, setFullName] = useState("");
  const [requestEmail, setRequestEmail] = useState("");
  const [emailLocalPart, setEmailLocalPart] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [fullNameError, setFullNameError] = useState("");
  const [employeeIdError, setEmployeeIdError] = useState("");
  const [emailError, setEmailError] = useState("");
  const employeeIdTimeout = useRef(null);

  const dispatch = useDispatch();

  // Clean up timeout when component unmounts
  useEffect(() => {
    return () => {
      if (employeeIdTimeout) {
        clearTimeout(employeeIdTimeout);
      }
    };
  }, [employeeIdTimeout]);

  // Handle employee ID input with smart capitalization based on input type
  const handleEmployeeIdChange = (e) => {
    const rawValue = e.target.value;

    // Immediate check for spaces
    if (/\s/.test(rawValue)) {
      setEmployeeIdError("Employee ID cannot contain spaces");
      return;
    }

    let value = rawValue.toUpperCase();
    setEmployeeId(value); // Update state immediately

    if (value === "") {
      setEmployeeIdError("Employee ID cannot be Empty");
      return;
    }

    const validPrefixes = ["MSU", "BKL", "BGY", "AFT"];

    // Case 1: Only numbers (no prefix)
    if (/^\d+$/.test(value)) {
      const number = parseInt(value, 10);
      if (number >= 1000 && number <= 99999) {
        setEmployeeIdError("");
      } else {
        setEmployeeIdError("Employee number must be between 1000 and 99999");
      }
      return;
    }

    // Case 2: With prefix
    const prefix = value.substring(0, 3);
    const numberPart = value.substring(3);

    if (!validPrefixes.includes(prefix)) {
      setEmployeeIdError(
        "If a prefix is used, it must be MSU, BKL, BGY, or AFT"
      );
      return;
    }

    if (!/^\d+$/.test(numberPart)) {
      setEmployeeIdError(
        "Employee ID must contain only numbers after the prefix"
      );
      return;
    }

    const number = parseInt(numberPart, 10);
    if (number < 1000 || number > 99999) {
      setEmployeeIdError("Employee number must be between 1000 and 99999");
      return;
    }

    setEmployeeIdError(""); // All validations passed
  };

  // Add a handler for the full name input that trims spaces in real-time
  const handleFullNameChange = (e) => {
    let newText = e.target.value;

    // Remove leading whitespace
    newText = newText.replace(/^\s+/, "");

    // Replace multiple consecutive spaces with a single space
    newText = newText.replace(/\s{2,}/g, " ");
    const value = newText;
    setFullName(value);

    // If already submitted once, validate in real-time
    const validation = validateFullName(value);
    if (!validation.valid) {
      setFullNameError(validation.message);
    } else {
      setFullNameError("");
    }
  };

  // Also add validation on blur for better UX
  const handleFullNameBlur = () => {
    if (isSubmitted) {
      const validation = validateFullName(fullName);
      if (!validation.valid) {
        setFullNameError(validation.message);
      } else {
        setFullNameError("");
      }
    }
  };

  const handleEmailChange = (e) => {
    const input = e.target.value.trim();
    setEmailLocalPart(input);

    const errors = [];

    // Local part must not start with a number, underscore, or dot
    if (/^[0-9._]/.test(input)) {
      errors.push(
        "Email must not start with a number, dot (.) or underscore (_)."
      );
    }

    // Disallow spaces
    if (/\s/.test(input)) {
      errors.push("Email must not contain spaces.");
    }

    // Disallow special characters except dot (.) and underscore (_)
    if (/[^a-zA-Z0-9._]/.test(input)) {
      errors.push(
        "Only alphabets, digits, dot (.) and underscore (_) are allowed."
      );
    }

    // Length check
    if (input.length < 3) {
      errors.push("Email local part must have at least 3 characters.");
    }
    // Length check
    if (input.length > 15) {
      errors.push("Email local part must have at most 15 characters.");
    }

    // Only one dot allowed
    const dotMatches = input.match(/\./g);
    if (dotMatches && dotMatches.length > 1) {
      errors.push("Email local part can contain only one dot (.)");
    }

    // No consecutive dots
    if (/\.\./.test(input)) {
      errors.push("Email local part must not contain consecutive dots (..)");
    }

    // Dot cannot be at the start or end
    if (input.startsWith(".") || input.endsWith(".")) {
      errors.push("Email local part must not start or end with a dot (.)");
    }

    if (errors.length > 0) {
      setEmailError(errors[0]); // Show only the first error
    } else {
      setEmailError("");
    }

    // Set the complete email
    const fullEmail = `${input}@mu-sigma.com`;
    setRequestEmail(fullEmail);
  };

  // Check if form is valid for button enabling/disabling
  const isFormValid = () => {
    const nameValidation = validateFullName(fullName);
    const emailValidation = validateEmail(requestEmail);
    const empIdValidation = validateEmployeeId(employeeId);

    return (
      nameValidation.valid && emailValidation.valid && empIdValidation.valid
    );
  };

  const handleAuth = async () => {
    // Prevent double submissions
    if (isSubmitting) return;

    // Mark form as submitted to enable real-time validation
    setIsSubmitted(true);

    const trimmedName = fullName.trim();
    setFullName(trimmedName);

    // Validate the form first
    if (fullNameError === "" && employeeIdError === "" && emailError === "") {
      try {
        setIsSubmitting(true);

        // Show loading toast

        const result = await Promise.resolve(  dispatch(
          requestAccess({
            fullName: trimmedName,
            requestEmail,
            employeeId,
          })
        ));

        // Update the toast with the result
        console.log(result.meta.requestStatus)
        if (result.meta.requestStatus === "fulfilled") {
          toast.update({
            render: "Access request submitted successfully!",
            type: "success",
            isLoading: false,
            autoClose: 3000,
            closeOnClick: true,
          });

          // Clear input fields after successful request
          setFullName("");
          setRequestEmail("");
          setEmailLocalPart("");
          setEmployeeId("");
          setIsSubmitted(false);

          setTimeout(() => handleToggleForm(true), 3000);
        } else {
          // Handle rejection
          const errorMsg =
            result.payload || "Failed to submit request. Please try again.";

          toast.update({
            render: errorMsg,
            type: "error",
            isLoading: false,
            autoClose: 5000,
            closeOnClick: true,
          });
        }
      } catch (error) {
        console.error("Request access error:", error);
        const errorMsg = `Error: ${error.message || "Unknown error occurred"}`;

        toast.error(errorMsg, {
          position: "top-right",
          autoClose: 5000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        });
      } finally {
        setIsSubmitting(false);
      }
    } else {
      // Display validation errors as toasts
      if (fullNameError) {
        toast.error(fullNameError);
      }
      if (employeeIdError) {
        toast.error(employeeIdError);
      }
      if (emailError) {
        toast.error(emailError);
      }
    }
  };

  return (
    <>
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />

      <h1 className="text-2xl md:text-3xl font-bold mt-10 mb-7 text-black">
        Request Access
      </h1>
      <div className="flex gap-2.5">
        <div className="flex flex-col items-start w-full max-w-xs mb-3 relative group">
          <label
            className="text-sm text-black cursor-pointer"
            htmlFor="Full Name"
          >
            <span>Full Name</span>
            <div className="absolute list-disc left-0 bottom-full mb-1 hidden group-hover:block bg-white text-gray-800 border border-gray-300 text-xs p-2 rounded-md shadow-lg w-64 z-10">
              <li>3 to 25 characters</li>
              <br />
              <li>Alphabets and spaces only</li>
              <br />
              <li>No emojis or special characters</li>
              <br />
              <li>Max 3 words, no repeated or overly similar words</li>
            </div>
          </label>
          <input
            type="text"
            required
            placeholder="John Doe"
            value={fullName}
            onChange={handleFullNameChange}
            onBlur={handleFullNameBlur}
            maxLength={25}
            className={`p-3 mt-2 border ${
              fullNameError ? "border-red-500" : "border-gray-900"
            } rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-shadow shadow-sm bg-white text-gray-800`}
          />
        </div>

        <div className="flex flex-col items-start w-full max-w-xs mb-3 relative group">
          <label className="text-sm text-black cursor-pointer" htmlFor="EmpID">
            <span>Employee ID</span>
            <div className="absolute list-disc left-[-90px] bottom-full mb-1 hidden group-hover:block bg-white text-gray-800 border border-gray-300 text-xs p-2 rounded-md shadow-lg w-64 z-20">
              <li>More than 999 and smaller than 100000</li>
              <br />
              <li>valid ID formats: 9875, 19764, MSU7654, MSU89532</li>
            </div>
          </label>
          <input
            type="text"
            placeholder="EMP123 or 12345.."
            required
            value={employeeId}
            onChange={handleEmployeeIdChange}
            maxLength={8}
            className={`p-3 mt-2 border ${
              employeeIdError ? "border-red-500" : "border-gray-900"
            } rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-shadow shadow-sm bg-white text-gray-800`}
          />
        </div>
      </div>
      <div className="flex flex-col items-start w-full max-w-xs mb-3 relative group">
        <label className="text-sm text-black cursor-pointer" htmlFor="Email">
          <span>Email ID</span>
          <div className="absolute left-[-90px] bottom-full mb-1 hidden group-hover:block bg-white text-gray-800 border border-gray-300 text-xs p-2 rounded-md shadow-lg w-64 z-20">
            <li>Enter only the local part of the email.</li>
            <br />
            <li>ex: john.doe</li> <br />
            <li>Email must not start with numbers.</li>
            <br />
            <li>Name before @ must not contain space or special characters.</li>
            <br />
            <li>Enter atleast 3 characters.</li>
          </div>
        </label>
        <input
          type="text"
          placeholder="john.doe"
          required
          value={emailLocalPart}
          onChange={handleEmailChange}
          maxLength={25}
          className={`p-3 mt-2 border ${
            emailError ? "border-red-500" : "border-gray-900"
          } rounded-lg w-full pr-36 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-shadow shadow-sm bg-white text-gray-800`}
        />
        <span className="absolute top-[70%] right-3 transform -translate-y-1/2 text-gray-600 select-none text-sm md:text-base">
          @mu-sigma.com
        </span>
      </div>

      <button
        className={`mt-4 ${
          isFormValid() && isSubmitting
            ? "bg-gray-500"
            : "bg-indigo-900 hover:bg-indigo-700"
        } text-white px-6 py-2 cursor-pointer rounded-lg w-fit max-w-xs shadow-md transition-all`}
        onClick={handleAuth}
        disabled={isSubmitting}
      >
        {isSubmitting ? "Submitting..." : "Request Access"}
      </button>
    </>
  );
};

RequestAccess.propTypes = {
  handleToggleForm: PropTypes.func.isRequired,
};
export default RequestAccess;
