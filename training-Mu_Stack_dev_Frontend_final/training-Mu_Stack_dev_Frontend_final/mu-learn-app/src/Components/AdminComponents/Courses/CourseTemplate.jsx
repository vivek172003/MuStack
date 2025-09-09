import React, { useState } from "react";
import AllCourses from "./AllCoursesTemplate";
import EditCoursePanel from "./EditCourseTemplate";
import BreadcrumbPath from "./BreadcrumbPath";

const AddCourse = () => {
  const [openPanel, setOpenPanel] = useState("all-courses");
  const [selectedCourse, setSelectedCourse] = useState("");

  // Function to handle navigation
  const handleNavigation = (panel) => {
    setOpenPanel(panel);
    if (panel === "all-courses") {
      setSelectedCourse("");
    }
  };

  return (
    <div className="flex flex-col items-center w-full space-y-4 pl-6">
      {/* Breadcrumb navigation */}
      <BreadcrumbPath currentPanel={openPanel} goBack={handleNavigation} />

      <div className="flex items-center justify-center w-full pl-2 space-x-2">
        {openPanel === "all-courses" && (
          <AllCourses
            openPanel={openPanel}
            setOpenPanel={handleNavigation}
            setSelectedCourse={setSelectedCourse}
          />
        )}
        {openPanel === "edit-course" && (
          <EditCoursePanel
            openPanel={openPanel}
            setOpenPanel={handleNavigation}
            setSelectedCourse={setSelectedCourse}
            selectedCourse={selectedCourse}
          />
        )}
      </div>
    </div>
  );
};

export default AddCourse;
