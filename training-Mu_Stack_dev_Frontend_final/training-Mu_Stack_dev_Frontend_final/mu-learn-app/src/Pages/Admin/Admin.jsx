import React from "react";
import {
  AddCourse,
  AdminIntro,
  AdminSideBar,
  AllEmployee,
  ViewUserRequest,
  ReferenceMaterials,
  QuestionBank,
  AddCourseByExcel,
  AddRole,
} from "../../Components";
import { useSelector } from "react-redux";

const Admin = () => {
  const selectedComponent = useSelector(
    (state) => state.adminSidebar.selectedComponent
  );
  console.log("Selected Component:", selectedComponent); // Debugging log

  const renderComponent = () => {
    switch (selectedComponent) {
      case "AdminIntro":
        return <AdminIntro />;
      case "AddCourse":
        return <AddCourse />;
      case "AddCourseByExcel":
        return <AddCourseByExcel />;
      case "ViewUserRequest":
        return <ViewUserRequest />;
      case "ViewAllEmployee":
        return <AllEmployee />;
      case "QuestionBank":
        return <QuestionBank />;
      case "ReferenceMaterials":
        return <ReferenceMaterials />;
      case "AddRole":
        return <AddRole />;
      default:
        return <AdminIntro />;
    }
  };

  return (
    <div className="flex min-h-screen ">
      <AdminSideBar />
      <div className="pt-20 h-screen w-screen overflow-y-auto p-3">
        {renderComponent()}
      </div>
    </div>
  );
};

export default Admin;
