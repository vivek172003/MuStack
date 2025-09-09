import { MdDelete, MdModeEdit } from "../../../assets/AssetsImport";
import React from "react";
import PropTypes from "prop-types";

const MaterialCard = ({
  material,
  setConfirmActionMaterial,
  handleEditMaterial,
}) => {
  return (
    <div className="mt-6 p-5 bg-gray-800 rounded-lg shadow-md border border-gray-200 flex flex-col relative h-75">
      {/* Title with Tooltip */}
      <div className="relative group">
        <h2 className="text-xl font-semibold text-white line-clamp-2 h-[3rem] overflow-hidden">
          {material.materialTitle}
        </h2>
        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 -translate-y-2 hidden group-hover:block bg-black text-white text-sm px-3 py-1 rounded shadow-lg w-48 text-center z-20">
          {material.materialTitle}
          <div className="absolute left-1/2 transform -translate-x-1/2 top-full w-0 h-0 border-t-8 border-t-black border-x-8 border-x-transparent"></div>
        </div>
      </div>

      {/* Description with Tooltip */}
      <div className="relative group mt-2">
        <p className="text-gray-200 line-clamp-2 h-[3rem] overflow-hidden">
          {material.materialDescription}
        </p>
        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 -translate-y-2 hidden group-hover:block bg-black text-white text-sm px-3 py-1 rounded shadow-lg w-48 text-center z-20">
          {material.materialDescription}
          <div className="absolute left-1/2 transform -translate-x-1/2 top-full w-0 h-0 border-t-8 border-t-black border-x-8 border-x-transparent"></div>
        </div>
      </div>

      <p className="text-gray-300 mt-2">Course Name: {material.courseName}</p>

      <a
        href={material.materialPath}
        target="_blank"
        rel="noopener noreferrer"
        className="block mt-3 text-purple-500 hover:underline font-medium"
      >
        View Material →
      </a>

      <div className="flex flex-col text-sm text-gray-400 mt-2">
        {material.materialDate && (
          <p>
            Uploaded on: {new Date(material.materialDate).toLocaleDateString()}
          </p>
        )}
        {material.createdByName && <p>Created by: {material.createdByName}</p>}
        {!material.isActive && (
          <span className="text-red-400 font-semibold">Inactive</span>
        )}
      </div>

      {/* Buttons container */}
      <div className="flex justify-end items-center mt-auto gap-4">
        {material.isActive ? (
          <>
            <button
              className="text-green-500 hover:text-green-700 flex items-center cursor-pointer"
              onClick={() => handleEditMaterial(material)}
            >
              <MdModeEdit size={20} className="mr-1" />
            </button>
            <button
              onClick={() => setConfirmActionMaterial(material)}
              className="text-red-500 hover:text-red-700 flex items-center cursor-pointer"
            >
              <MdDelete size={20} />
            </button>
          </>
        ) : (
          <button
            className="text-yellow-400 hover:text-yellow-500 font-semibold border border-yellow-400 px-3 py-1 rounded cursor-pointer"
            onClick={() => setConfirmActionMaterial(material)}
          >
            Activate
          </button>
        )}
      </div>
    </div>
  );
};

MaterialCard.propTypes = {
  material: PropTypes.shape({
    materialTitle: PropTypes.string.isRequired,
    materialDescription: PropTypes.string,
    courseName: PropTypes.string,
    materialPath: PropTypes.string,
    materialDate: PropTypes.string,
    createdByName: PropTypes.string,
    isActive: PropTypes.bool,
    referenceMaterialID: PropTypes.oneOfType([
      PropTypes.string,
      PropTypes.number,
    ]).isRequired,
  }).isRequired,
  setConfirmActionMaterial: PropTypes.func.isRequired,
  handleEditMaterial: PropTypes.func.isRequired,
};

export default MaterialCard;
