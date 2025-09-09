import React, { useState, useRef } from "react";
import {
  Upload,
  FileDown,
  CheckCircle,
  AlertCircle,
} from "../../../assets/AssetsImport";
import {
  uploadCoursesFromExcel,
  downloadExcelTemplate,
} from "./AddCourseByExcelAPIcalls";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import FileList from "./FileListComponent";
import ImportResultsPopup from "./ImportResultsPopup";
import { validateExcelFiles } from "./fileValidationUtils";

// Define the expected headers with exact casing as specified
const EXPECTED_HEADERS = {
  COURSES: [
    "Title",
    "Description",
    "Duration",
    "Duration Type",
    "Prerequisites",
    "Course_Overview",
    "Learning_Reasons",
    "Learning_Outcomes",
    "Comments"
  ],
  TOPICS: ["Topic", "Description", "Course", "Comments"],
  SUBTOPICS: ["Subtopic Name", "Topic", "Subtopic Content"]
};

// Valid duration types
const VALID_DURATION_TYPES = ["days", "weeks", "months", "years"];

const AddCourseByExcel = () => {
  const [isDragging, setIsDragging] = useState(false);
  const [files, setFiles] = useState([]);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultPopup, setResultPopup] = useState({ show: false, data: null });
  const [validationStatus, setValidationStatus] = useState(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const fileInputRef = useRef(null);

  // Get session token from Redux store
  const authState = useSelector((state) => state.auth);
  const sessionToken =
    authState.user?.sessionID || sessionStorage.getItem("sessionID");

  const resetFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
      resetFileInput();
    }
  };

  const handleFiles = async (fileList) => {
    const newFiles = Array.from(fileList);
    const excelFiles = newFiles.filter(
      (file) =>
        file.type ===
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
        file.type === "application/vnd.ms-excel"
    );

    if (excelFiles.length !== newFiles.length) {
      setUploadStatus("error");
      toast.error("Please upload Excel files only.");
      setTimeout(() => setUploadStatus(null), 3000);
      return;
    }

    setValidationStatus("validating");
    toast.info("Validating Excel files for security issues...");

    try {
      // Use the extracted validation function
      await validateExcelFiles(excelFiles);

      // Files passed validation
      setFiles((prevFiles) => [...prevFiles, ...excelFiles]);
      setUploadStatus("success");
      setValidationStatus("valid");
      toast.success("Files uploaded and validated successfully!");

      setTimeout(() => {
        setUploadStatus(null);
        setValidationStatus(null);
      }, 3000);
    } catch (validationError) {
      handleValidationError(validationError);
    }
  };

  const handleValidationError = (validationError) => {
    console.error("Validation error:", validationError);
    setUploadStatus("error");
    setValidationStatus("invalid");

    toast.error(
      `Security issue in ${validationError.fileName}. File rejected.`,
      {
        autoClose: 5000,
      }
    );

    setResultPopup({
      show: true,
      data: {
        statusCode: 400,
        statusMessage: "Validation Error",
        responseBody: {
          message: "Security issues detected in Excel file",
          courses: [],
          failed: validationError.issues.map((issue) => ({
            reason: `Row ${issue.row}, Column "${issue.column}": ${
              issue.message
            }. Found suspicious content: "${issue.value?.substring(0, 50)}${
              issue.value?.length > 50 ? "..." : ""
            }"`,
            recommendedFix: issue.recommendedFix
              ? `Suggested safe value: "${issue.recommendedFix}"`
              : undefined,
          })),
        },
      },
    });

    setTimeout(() => {
      setUploadStatus(null);
      setValidationStatus(null);
    }, 3000);
  };

  const removeFile = (index) => {
    const newFiles = [...files];
    newFiles.splice(index, 1);
    setFiles(newFiles);
    console.info("File removed");
  };

  const handleDownloadTemplate = () => {
    setIsDownloading(true);
    toast.info("Creating template...");

    try {
      // Call the API function with EXPECTED_HEADERS to ensure all columns are included
      downloadExcelTemplate({
        courseHeaders: EXPECTED_HEADERS.COURSES,
        topicHeaders: EXPECTED_HEADERS.TOPICS,
        subtopicHeaders: EXPECTED_HEADERS.SUBTOPICS,
        validDurationTypes: VALID_DURATION_TYPES
      });
      
      toast.success("Template downloaded successfully!");
    } catch (error) {
      console.error("Download error:", error);
      toast.error(`Error creating template: ${error.message}`);
    } finally {
      setTimeout(() => {
        setIsDownloading(false);
      }, 1000);
    }
  };

  const processFiles = async () => {
    if (files.length === 0) return;

    setIsProcessing(true);
    console.info("Processing files...");

    try {
      const result = await uploadCoursesFromExcel(files, sessionToken);
      setResultPopup({ show: true, data: result });

      files.forEach((file) => {
        toast.success(`Processed ${file.name} successfully!`);
      });

      // Clear files after successful processing
      setFiles([]);
      resetFileInput();
    } catch (error) {
      handleProcessingError(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleProcessingError = (error) => {
    console.error("Error processing files:", error);

    setResultPopup({
      show: true,
      data: {
        statusCode: 400,
        statusMessage: "Error",
        responseBody: {
          message: error.message,
          courses: [],
          failed: [{ reason: error.message }],
        },
      },
    });
  };

  const closePopup = () => {
    setResultPopup({ show: false, data: null });
  };
  
  const handleClickUpload = () => {
    fileInputRef.current.click();
  };

  // Rendering helper function for status notification
  const renderStatusNotification = () => {
    if (!uploadStatus && !validationStatus) return null;

    const isSuccess =
      uploadStatus === "success" || validationStatus === "valid";
    const isValidating = validationStatus === "validating";

    const statusClass = isSuccess
      ? "bg-green-50 text-green-700"
      : isValidating
      ? "bg-blue-50 text-blue-700"
      : "bg-red-50 text-red-700";

    const StatusIcon = isSuccess ? CheckCircle : AlertCircle;

    const message = isSuccess
      ? "Files validated successfully! No security issues found."
      : isValidating
      ? "Validating files for security issues..."
      : validationStatus === "invalid"
      ? "Security issues detected in file. Please check and fix the issues."
      : "Please upload Excel files only.";

    return (
      <div className={`mb-4 p-4 rounded-md flex items-center ${statusClass}`}>
        <StatusIcon className="mr-2 h-5 w-5" />
        <span>{message}</span>
      </div>
    );
  };

  return (
    <div className="p-6 m-15 bg-gray-100 rounded-xl">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">
        Course Management
      </h1>

      {/* Status notifications */}
      {renderStatusNotification()}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Left Column - Upload */}
        <div>
          <h2 className="text-lg font-semibold text-gray-700 mb-3">
            Upload Course Data
          </h2>

          {/* Drag & Drop Area - Fixed for accessibility using button element */}
          <button
            type="button"
            className={`w-full border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
              isDragging
                ? "border-blue-500 bg-blue-50"
                : "border-gray-300 hover:border-blue-400"
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={handleClickUpload}
            aria-label="Upload Excel files"
          >
            <Upload className="h-12 w-12 mx-auto text-gray-400" />
            <p className="mt-2 text-sm text-gray-600">
              Drag & drop Excel files here, or click to select files
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Only Excel (.xls, .xlsx) files are accepted
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Files will be validated for security issues before processing
            </p>
            <input
              type="file"
              className="hidden"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".xlsx,.xls"
              multiple
            />
          </button>

          {/* Excel Template Information */}
          <div className="mt-4 p-4 bg-blue-50 rounded-md shadow-sm border border-blue-100">
            <h3 className="text-md font-semibold text-blue-800 mb-3 flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Excel Template Guide
            </h3>
            
            <div className="space-y-3 text-sm">
              <p className="text-blue-700 font-medium">
                Clicking the <span className="bg-blue-100 px-1 py-0.5 rounded">Download Excel</span> button downloads a file with headers and sample data.
              </p>
              
              <div className="pl-4">
                <div className="flex items-start mb-2">
                  <div className="bg-blue-200 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center mr-2 flex-shrink-0 mt-0.5">1</div>
                  <div>
                    <p className="font-medium text-blue-700">The file has 3 sheets:</p>
                    <ul className="list-disc pl-5 text-blue-600 mt-1 space-y-1">
                      <li><span className="font-medium">Courses</span></li>
                      <li><span className="font-medium">Topics</span></li>
                      <li><span className="font-medium">Subtopics</span></li>
                    </ul>
                  </div>
                </div>
                
                <div className="flex items-start mb-2">
                  <div className="bg-blue-200 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center mr-2 flex-shrink-0 mt-0.5">2</div>
                  <div>
                    <p className="font-medium text-blue-700">Sheet Relationships:</p>
                    <ul className="list-disc pl-5 text-blue-600 mt-1 space-y-1">
                      <li>Topics sheet includes Course Name for linking</li>
                      <li>Subtopics sheet includes Topic Name for linking</li>
                    </ul>
                  </div>
                </div>
                
                <div className="flex items-start">
                  <div className="bg-blue-200 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center mr-2 flex-shrink-0 mt-0.5">3</div>
                  <div>
                    <p className="font-medium text-blue-700">Subtopic Content Format:</p>
                    <ul className="list-disc pl-5 text-blue-600 mt-1 space-y-1">
                      <li>Follows a triplet format: Title, Content, Code Snippet</li>
                      <li>A single Title can have multiple Content and Code Snippet entries</li>
                      <li>A subtopic can include multiple Titles or segments</li>
                    </ul>
                  </div>
                </div>
              </div>
              
              <div className="mt-2 bg-white p-3 rounded border border-blue-200">
                <p className="text-blue-700 font-medium flex items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  Important: Duration Type must be one of: 
                  <span className="bg-blue-50 px-1 py-0.5 rounded ml-1">days, weeks, months, years</span>
                </p>
              </div>
            </div>
          </div>

          {/* Template Download Button */}
          <div className="mt-6">
            <button
              onClick={handleDownloadTemplate}
              type="button"
              aria-label="Download Excel template"
              disabled={isDownloading}
              className="flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-md shadow transition-colors w-full disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              <FileDown className="mr-2 h-5 w-5" />
              {isDownloading
                ? "Creating Template..."
                : "Download Excel Template"}
            </button>
            <p className="text-center text-xs text-gray-500 mt-2">
              Pre-formatted template with sample data to get you started quickly
            </p>
          </div>
        </div>

        {/* Right Column - File List */}
        <FileList
          files={files}
          removeFile={removeFile}
          processFiles={processFiles}
          isProcessing={isProcessing}
        />
      </div>

      {/* Result Popup */}
      {resultPopup.show && (
        <ImportResultsPopup resultPopup={resultPopup} closePopup={closePopup} />
      )}
    </div>
  );
};

export default AddCourseByExcel;