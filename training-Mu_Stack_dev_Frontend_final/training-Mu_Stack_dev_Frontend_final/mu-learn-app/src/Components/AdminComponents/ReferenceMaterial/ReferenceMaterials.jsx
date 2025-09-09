import React, { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { FiPlusSquare } from "../../../assets/AssetsImport";
import MaterialCard from "./MaterialCard";
import Modal from "./AddMaterialModal";
import UpdateMaterialModal from "./UpdateMaterialModal";
import SearchAndFilter from "./SearchAndFilter";
import ConfirmDelete from "./ConfirmDelete";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  fetchReferenceMaterials,
  addReferenceMaterial,
  updateReferenceMaterial,
  deleteReferenceMaterial,
  resetSuccess,
  resetError,
} from "../../../redux/AdminReferencematerialslice";

const ReferenceMaterials = () => {
  const dispatch = useDispatch();

  // Redux state
  const {
    materials,
    courseNames,
    courses,
    loading,
    error,
    success,
    loaded,
    operation,
  } = useSelector((state) => state.referenceMaterials);
  const user = useSelector((state) => state.auth.user);

  // Local state
  const [filteredMaterials, setFilteredMaterials] = useState([]);
  const [courseFilter, setCourseFilter] = useState("All Courses");
  const [searchQuery, setSearchQuery] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [confirmActionMaterial, setConfirmActionMaterial] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [newMaterial, setNewMaterial] = useState({
    materialTitle: "",
    materialDescription: "",
    courseID: "",
    referenceMaterialPath: "",
    comments: "",
  });

  const loggedInUserString = sessionStorage.getItem("loggedInUser");
  const loggedInUser = loggedInUserString
    ? JSON.parse(loggedInUserString)
    : null;

  const userFunctionIDs =
    loggedInUser?.functions?.map((func) => func.functionID) || [];

  const MaterialAccess = userFunctionIDs.includes(33);

  // Set up default axios authentication header
  useEffect(() => {
    if (user?.sessionID && !loaded) {
      dispatch(fetchReferenceMaterials());
    }
  }, [dispatch, user?.sessionID, loaded]);

  // Update filtered materials whenever materials change
  useEffect(() => {
    if (materials && materials.length > 0) {
      filterMaterials();
    }
  }, [materials, courseFilter, searchQuery, showInactive]);

  // Function to filter materials based on criteria
  const filterMaterials = () => {
    if (!materials || materials.length === 0) return;

    let updatedMaterials = [...materials];

    // Apply course filter
    if (courseFilter !== "All Courses") {
      updatedMaterials = updatedMaterials.filter(
        (m) => m.courseName === courseFilter || m.courseID === courseFilter
      );
    }

    // Apply search filter
    if (searchQuery.trim() !== "") {
      updatedMaterials = updatedMaterials.filter((m) =>
        m.materialTitle.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filter based on active/inactive status
    updatedMaterials = updatedMaterials.filter((m) =>
      showInactive ? m.isActive === false : m.isActive !== false
    );

    setFilteredMaterials(updatedMaterials);
  };

  // Toast notification handling for success/error states
  useEffect(() => {
    // Only show toast when success or error changes and has a value
    if (success) {
      let message = "";

      switch (operation) {
        case "add":
          message = "Reference material added successfully.";
          break;
        case "update":
          message = "Reference material updated successfully.";
          break;
        case "delete":
          message = "Reference material status updated successfully.";
          break;
        default:
          message = "Operation completed successfully.";
      }

      // Ensure toast is called within useEffect
      toast.success(message, {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });

      setShowModal(false);
      setShowUpdateModal(false);
      setConfirmActionMaterial(null);

      setNewMaterial({
        materialTitle: "",
        materialDescription: "",
        courseID: "",
        referenceMaterialPath: "",
        comments: "",
      });

      filterMaterials();
      dispatch(resetSuccess());
    }

    if (error) {
      toast.error(error, {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
      });
      dispatch(resetError());
    }
  }, [success, error, dispatch, operation]);

  // Updated to handle comments
  const handleToggleStatus = (comment) => {
    if (confirmActionMaterial && comment) {
      dispatch(
        deleteReferenceMaterial({
          materialID: confirmActionMaterial.referenceMaterialID,
          comments: comment,
        })
      );
    }
  };

  const handleAddMaterial = () => {
    if (!newMaterial.materialTitle || !newMaterial.courseID) {
      toast.warning("Please fill all required fields");
      return;
    }
    dispatch(addReferenceMaterial(newMaterial));
  };

  const handleEditMaterial = (material) => {
    // Create a new object with consistent property naming
    const editableMaterial = {
      ...material,
      // Make sure materialPath is properly set
      materialPath: material.materialPath || material.referenceMaterialPath,
      // Ensure courseID is a number
      courseID: material.courseID ? Number(material.courseID) : null,
    };

    setEditingMaterial(editableMaterial);
    setShowUpdateModal(true);
  };

  const handleUpdateMaterial = () => {
    if (!editingMaterial) {
      toast.warning("No material selected for update");
      return;
    }
    
    if (!editingMaterial.materialTitle || !editingMaterial.courseID) {
      toast.warning("Please fill all required fields");
      return;
    }
    
    dispatch(updateReferenceMaterial(editingMaterial));
  };

  return (
    <div className="w-full max-w-full px-2 py-2">
      {/* Toast Container - needs to be added to the component */}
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

      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">Reference Materials</h2>
        <div className="flex justify-end">
          {MaterialAccess && (
            <button
              onClick={() => setShowModal(true)}
              className="bg-green-600 text-white px-4 py-2 rounded flex items-center gap-2 cursor-pointer"
            >
              <FiPlusSquare size={30} />
            </button>
          )}
        </div>
      </div>

      <SearchAndFilter
        courseNames={courseNames}
        courseFilter={courseFilter}
        setCourseFilter={setCourseFilter}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        showInactive={showInactive}
        setShowInactive={setShowInactive}
      />

      {showModal && (
        <Modal
          newMaterial={newMaterial}
          setNewMaterial={setNewMaterial}
          handleAddMaterial={handleAddMaterial}
          setShowModal={setShowModal}
          courses={courses}
        />
      )}

      {loading && materials.length === 0 && (
        <p>Loading reference materials...</p>
      )}

      {loading && materials.length > 0 && (
        <p>Updating reference materials...</p>
      )}

      {error && <p className="text-red-500">{error}</p>}

      {!loading && !error && filteredMaterials.length === 0 && (
        <p>No reference materials available.</p>
      )}

      {!loading && filteredMaterials.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-full">
          {filteredMaterials.map((material) => (
            <MaterialCard
              key={material.referenceMaterialID}
              material={material}
              setConfirmActionMaterial={setConfirmActionMaterial}
              handleEditMaterial={() => handleEditMaterial(material)}
              MaterialAccess={MaterialAccess}
            />
          ))}
        </div>
      )}

      {confirmActionMaterial && (
        <ConfirmDelete
          material={confirmActionMaterial}
          handleAction={handleToggleStatus}
          setConfirmActionMaterial={setConfirmActionMaterial}
        />
      )}

      {showUpdateModal && editingMaterial && (
        <UpdateMaterialModal
          material={editingMaterial}
          setMaterial={setEditingMaterial}
          handleUpdateMaterial={handleUpdateMaterial}
          setShowUpdateModal={setShowUpdateModal}
          courses={courses}
        />
      )}
    </div>
  );
};

export default ReferenceMaterials;