import React from "react";
import { FileDown, CheckCircle, X } from "lucide-react";
import PropTypes from "prop-types";

const FileList = ({ files, removeFile, processFiles, isProcessing }) => {
  // Render empty state if no files
  const renderEmptyState = () => (
    <p className="text-center text-gray-500 mt-10">No files uploaded yet</p>
  );

  // Render a single file item
  const renderFileItem = (file, index) => (
    <li
      key={`${file.name}-${index}`}
      className="bg-white p-3 rounded-md shadow-sm flex justify-between items-center"
    >
      <div className="flex items-center">
        <div className="bg-blue-100 p-2 rounded-md">
          <FileDown className="h-5 w-5 text-blue-700" />
        </div>
        <div className="ml-3">
          <p className="text-sm font-medium text-gray-800 truncate max-w-xs">
            {file.name}
          </p>
          <p className="text-xs text-gray-500">
            {(file.size / 1024).toFixed(2)} KB
          </p>
        </div>
      </div>
      <div className="flex items-center">
        <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
        <button
          onClick={() => removeFile(index)}
          className="text-gray-400 hover:text-red-500"
          disabled={isProcessing}
          aria-label="Remove file"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
    </li>
  );

  // Get button class based on file state
  const getButtonClass = () => {
    return files.length > 0 && !isProcessing
      ? "bg-blue-600 hover:bg-blue-700 text-white"
      : "bg-gray-300 text-gray-500 cursor-not-allowed";
  };

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-700 mb-3">
        Uploaded Files
      </h2>
      <div className="border rounded-lg bg-gray-50 p-4 h-64 overflow-y-auto">
        {files.length === 0 ? (
          renderEmptyState()
        ) : (
          <ul className="space-y-2">
            {files.map((file, index) => renderFileItem(file, index))}
          </ul>
        )}
      </div>

      {/* Submit Button */}
      <button
        className={`mt-4 w-full py-2 px-4 rounded-md shadow transition-colors ${getButtonClass()}`}
        disabled={files.length === 0 || isProcessing}
        onClick={processFiles}
      >
        {isProcessing ? "Processing..." : "Process Uploaded Files"}
      </button>
    </div>
  );
};

FileList.propTypes = {
  files: PropTypes.array.isRequired,
  removeFile: PropTypes.func.isRequired,
  processFiles: PropTypes.func.isRequired,
  isProcessing: PropTypes.bool.isRequired,
};
export default FileList;
