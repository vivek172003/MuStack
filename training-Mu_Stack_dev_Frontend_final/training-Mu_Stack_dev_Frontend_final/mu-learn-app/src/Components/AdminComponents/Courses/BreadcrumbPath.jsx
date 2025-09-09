import React from "react";
import PropTypes from "prop-types";
import { ChevronRight } from "../../../assets/AssetsImport";

const BreadcrumbPath = ({ currentPanel, goBack }) => {
  return (
    <div className="flex text-sm font-medium text-gray-600 mb-4 p-2 rounded-lg w-full">
      <button
        className="hover:text-gray-50 text-gray-400 cursor-pointer transition-colors text-xl"
        onClick={() => goBack("all-courses")}
        aria-label="Go back to all courses"
      >
        All Courses
      </button>

      {currentPanel !== "all-courses" && (
        <>
          <ChevronRight className="mx-2 mt-1 w-5 h-5 text-gray-400" />
          <span className="hover:text-gray-50 text-gray-400 text-xl cursor-pointer">
            {currentPanel === "add-course" ? "Add New Course" : "Edit Course"}
          </span>
        </>
      )}
    </div>
  );
};

BreadcrumbPath.propTypes = {
  currentPanel: PropTypes.string.isRequired,
  goBack: PropTypes.func.isRequired,
};

export default BreadcrumbPath;
