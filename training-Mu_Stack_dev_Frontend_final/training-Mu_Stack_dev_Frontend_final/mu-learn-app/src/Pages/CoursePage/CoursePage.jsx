import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { resetCourseView, fetchCourses } from "../../redux/courseSlice";
import { Loader } from "../../Components";

// Import course images
import {
  Html,
  Css,
  Js,
  Reactjs,
  Nestjs,
  Ts,
  Git,
  Sass,
  SQL,
  Python,
  Jest,
  TestingLib,
  FaStar,
  Search,
  ChevronRight,
} from "../../assets/AssetsImport";

const courseImages = {
  Html: Html,
  Css: Css,
  JavaScript: Js,
  TypeScript: Ts,
  "React Js": Reactjs,
  "Nest Js": Nestjs,
  Git: Git,
  Sass: Sass,
  Python: Python,
  PostgresSQL: SQL,
  Jest: Jest,
  "Testing Library": TestingLib,
};

const CoursePage = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const user = useSelector((state) => state.auth.user);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    setLoading(true);
    try {
      const coursesData = await dispatch(fetchCourses(user.sessionID)).unwrap();

      setCourses(
        coursesData.map((course) => ({
          wholecourse: course,
          id: course.courseID,
          name: course.courseName,
          description: course.courseDescription,
          enrolled: course.isEnrolled,
          ratings: course.avgCourseRating,
          createdBy: course.createdBy,
          createdDate: course.createdDate,
          courseDuration: course.courseDuration,
          avgCourseRating: course.avgCourseRating,
          ratingScale: course.ratingScale,
          image:
            courseImages[course.courseName] ||
            "https://via.placeholder.com/150",
          path: `/course/coursepage?Course_id=${course.courseID}`,
        }))
      );
      // coursesData.filter((course)=>)
      console.log(coursesData);
    } catch (error) {
      console.error("Error loading courses:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCourseClick = (path) => navigate(path);

  // Filter courses based on search term
  const filteredCourses = courses.filter((course) =>
    course.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="mt-20 mb-10">
      <h2 className="flex items-center justify-center mb-10 text-indigo-500 font-semibold text-4xl md:text-5xl m-4">
        COURSES
      </h2>

      {/* Search Bar */}
      <div className="px-6 mb-8">
        <div className="relative max-w-md mx-auto">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="Search courses..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <Loader />
      ) : (
        <div className="grid cursor-pointer lg:grid-cols-4 md:grid-cols-3 sm:grid-cols-2 grid-cols-1 gap-6 px-6 ">
          {filteredCourses.length > 0 ? (
            filteredCourses.map((course) => (
              <Link
                key={course.id}
                to={course.path}
                state={{ resetView: true }}
                onClick={() => {
                  dispatch(resetCourseView());

                  handleCourseClick(course.path);
                }}
                className="block bg-gray-100 rounded-lg shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100"
              >
                <div className="p-3">
                  {/* Header with button in top right */}
                  <div className="flex flex-col mb-3 overflow-hidden">
                    <div className="flex items-start relative">
                      {course.enrolled && (
                        <span className="absolute right-0 text-wh bg-green-500 px-2 py-0.5 rounded-full text-[10px]">
                          Enrolled
                        </span>
                      )}
                      <div className="w-16 h-16 p-1 bg-gray-300 rounded-md overflow-hidden flex-shrink-0 mr-3 flex items-center justify-center">
                        <img
                          src={course.image}
                          alt={course.name}
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="flex-1 pr-2">
                        <h3 className="text-lg font-bold text-gray-800 line-clamp-2">
                          {course.name}
                        </h3>

                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center mt-1">
                            <FaStar className="text-yellow-400 mr-1 w-4 h-4" />
                            {parseFloat(course.ratings) > 0.0 ? (
                              <span className="text-gray-700 font-medium text-sm">
                                {parseFloat(course.ratings).toFixed(1)}
                              </span>
                            ) : (
                              <span className="text-gray-400 text-xs">
                                No ratings
                              </span>
                            )}
                          </div>

                          {/* Explore button below ratings */}
                          <Link
                            to={course.path}
                            state={{ resetView: true }}
                            onClick={() => dispatch(resetCourseView())}
                            className="bg-indigo-700 hover:bg-indigo-600 text-white text-sm py-1 px-2 rounded-md transition-colors flex items-center w-fit mt-2"
                          >
                            Explore <ChevronRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Course description */}
                  <div className="mt-1">
                    <p className="text-gray-600 text-sm line-clamp-2">
                      {course.description}
                    </p>
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <div className="col-span-full text-center py-8">
              <p className="text-gray-500">
                No courses found matching {searchTerm}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CoursePage;
