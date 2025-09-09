import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { fetchReferenceMaterialsByCourse } from "../../redux/ReferenceMaterialSlice";

const ReferenceMaterialPage = () => {
  const [searchParams] = useSearchParams();
  const courseID = Number(searchParams.get("Course_id"));
  const [searchQuery, setSearchQuery] = useState("");

  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const sessionID = user?.sessionID;

  // Get materials for the current course from Redux store
  const { materials, loading, error, fetchedCourses } = useSelector(
    (state) => state.referenceMaterial
  );
  const currentCourseMaterials = materials[courseID] || [];

  // Fetch materials if not already fetched
  useEffect(() => {
    if (courseID && sessionID && !fetchedCourses[courseID] && !loading) {
      dispatch(fetchReferenceMaterialsByCourse({ courseID, sessionID }));
    }
  }, [courseID, sessionID, dispatch, fetchedCourses, loading]);

  // Filter materials based on search query
  const filteredMaterials =
    searchQuery.trim() !== ""
      ? currentCourseMaterials.filter((m) =>
          m.materialTitle.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : currentCourseMaterials;

  return (
    <div className="p-4">
      <h1 className="text-3xl font-bold">Reference Materials</h1>

      <div className="mt-4 mb-4">
        <input
          type="text"
          placeholder="Search by title..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {loading && (
        <div className="flex justify-center items-center py-8">
          <p className="text-gray-500">Loading materials...</p>
        </div>
      )}

      {error && (
        <div className="bg-gray-100 border border-gray-400 text-gray-700 px-4 py-3 rounded mt-4">
          <p>No reference materials found for this course.</p>
        </div>
      )}

      {!loading && !error && currentCourseMaterials.length === 0 && (
        <div className="flex justify-center items-center py-8">
          <p className="text-gray-500">
            No active reference materials available for this course.
          </p>
        </div>
      )}

      {!loading &&
        filteredMaterials.length === 0 &&
        currentCourseMaterials.length > 0 && (
          <div className="flex justify-center items-center py-8">
            <p className="text-gray-500">
              No materials match your search criteria.
            </p>
          </div>
        )}

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredMaterials.length > 0 &&
          filteredMaterials.map((material) => (
            <div
              key={material.referenceMaterialID}
              className="p-5 bg-white rounded-lg shadow-md border border-gray-200 transition-transform transform hover:scale-105"
            >
              <div className="relative group">
                <h2 className="text-xl font-semibold text-gray-900 truncate w-full">
                  {material.materialTitle}
                </h2>

                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 -translate-y-2 hidden group-hover:block bg-black text-white text-sm px-3 py-1 rounded shadow-lg w-48 text-center z-20">
                  {material.materialTitle}
                  <div className="absolute left-1/2 transform -translate-x-1/2 top-full w-0 h-0 border-t-8 border-t-black border-x-8 border-x-transparent"></div>
                </div>
              </div>

              <div className="relative group mt-2">
                <p className="text-gray-600 line-clamp-2 h-12 overflow-hidden">
                  {material.materialDescription}
                </p>

                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 -translate-y-2 hidden group-hover:block bg-black text-white text-sm px-3 py-1 rounded shadow-lg w-48 text-center z-20">
                  {material.materialDescription}
                  <div className="absolute left-1/2 transform -translate-x-1/2 top-full w-0 h-0 border-t-8 border-t-black border-x-8 border-x-transparent"></div>
                </div>
              </div>

              <a
                href={material.materialPath}
                target="_blank"
                rel="noopener noreferrer"
                className="block mt-3 text-blue-600 hover:underline font-medium"
              >
                View Material →
              </a>

              {material.materialDate && (
                <p className="text-gray-500 text-sm mt-2">
                  Added on:{" "}
                  {new Date(material.materialDate).toLocaleDateString()}
                </p>
              )}
            </div>
          ))}
      </div>
    </div>
  );
};

export default ReferenceMaterialPage;