import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import PropTypes from "prop-types";
import Loader from "../Loader/Loader";
import { useEnrolledCourses } from "../OptedCourseCard/OptedCourseAPIcalls";
import { ChevronLeft, ChevronRight } from "../../assets/AssetsImport";
import useEmblaCarousel from "embla-carousel-react";
import {
  resetCourseView,
  setSelectedCourse,
  setActiveComponent,
} from "../../redux/courseSlice";

// Extracted components to reduce cognitive complexity
const EmptyCoursesMessage = ({ dispatch }) => (
  <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
    <div className="text-gray-400 mb-4">
      <svg
        className="w-16 h-16 mx-auto"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
        />
      </svg>
    </div>
    <p className="text-gray-500 text-lg">
      No enrolled courses yet. Enroll in a course to start learning!
    </p>
    <Link
      to="/course"
      className="mt-4 cursor-pointer px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
      onClick={() => dispatch(resetCourseView())}
    >
      Browse Courses
    </Link>
  </div>
);

// Course card component extracted to reduce complexity
const CourseCard = ({ course, handleCourseClick }) => {
  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleCourseClick(course);
    }
  };

  const handleContinueClick = (e) => {
    e.stopPropagation();
    handleCourseClick(course);
  };

  return (
    <div
      key={course.id}
      className="embla__slide shrink-0 w-1/4 px-2 box-border"
    >
      <div
        className="bg-white rounded-lg shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer h-full flex flex-col justify-between"
        onClick={() => handleCourseClick(course)}
        onKeyDown={handleKeyDown}
        aria-label={`Course: ${course.name}`}
      >
        <div className="p-4">
          <div className="flex items-start">
            <div className="w-16 h-16 p-1 bg-gray-200 rounded-md overflow-hidden mr-3 border border-gray-200">
              <img
                src={course.image}
                alt={course.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1">
              <h2 className="text-md font-bold text-gray-800 line-clamp-2">
                {course.name}
              </h2>
              <p className="text-sm text-gray-600 line-clamp-2">
                {course.description}
              </p>
            </div>
          </div>
          <div className="mt-4">
            <div className="flex justify-between text-xs text-gray-600 mb-1">
              <span>Progress</span>
              <span className="font-medium">{course.progress}%</span>
            </div>
            <div className="bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300 ease-in-out"
                style={{ width: `${course.progress}%` }}
              />
            </div>
            <div className="flex justify-between mt-2">
              <span className="text-xs text-gray-600">
                {course.completedCount}/{course.totalSubtopics} topics
              </span>
              <span className="text-xs font-medium text-blue-600">
                {course.progress < 100 ? "In progress" : "Complete"}
              </span>
            </div>
          </div>
        </div>
        <div className="bg-gray-50 px-4 py-3 border-t border-gray-100 rounded-b-lg">
          <button
            className="text-sm flex cursor-pointer font-medium text-blue-600 hover:text-blue-800 transition-colors"
            onClick={handleContinueClick}
          >
            Continue Learning <ChevronRight />
          </button>
        </div>
      </div>
    </div>
  );
};

// Pagination dots component extracted to reduce complexity
const PaginationDots = ({ totalPages, selectedIndex, emblaApi }) => {
  return (
    <div className="flex justify-center mt-6 space-x-2">
      {Array.from({ length: totalPages }).map((_, index) => (
        <button
          key={`page-${index + 1}`} // Fixed: Avoid using array index as key directly
          onClick={() => emblaApi?.scrollTo(index)}
          className={`w-3.5 h-3.5 rounded-full cursor-pointer ${
            selectedIndex === index ? "bg-blue-600" : "bg-gray-300"
          } hover:bg-blue-400 transition-colors`}
          aria-label={`Go to page ${index + 1}`}
        />
      ))}
    </div>
  );
};

const OptedCourseCard = () => {
  const { enrolledCourses, loading, error, hasFetched } = useEnrolledCourses();
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const itemsPerPage = 4;

  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: false,
    align: "start",
    slidesToScroll: itemsPerPage,
  });

  const [selectedIndex, setSelectedIndex] = useState(0);
  const totalPages = Math.ceil((enrolledCourses?.length || 0) / itemsPerPage);

  // Sort courses by progress
  const sortedCourses = [...(enrolledCourses || [])].sort(
    (a, b) => a.progress - b.progress
  );

  const loggedInUserString = sessionStorage.getItem("loggedInUser");
  const loggedInUser = loggedInUserString
    ? JSON.parse(loggedInUserString)
    : null;

  const userFunctionIDs =
    loggedInUser?.functions?.map((func) => func.functionID) || [];

  const hasOptedCourseAccess = userFunctionIDs.includes(70);

  // UseCallback to memoize the handler
  const handleCourseClick = useCallback(
    (course) => {
      dispatch(resetCourseView());
      if (course.courseData) {
        dispatch(setSelectedCourse(course.courseData));
      }
      dispatch(setActiveComponent("IntroTemplate"));
      navigate(course.path);
    },
    [dispatch, navigate]
  );

  useEffect(() => {
    if (!emblaApi) return;

    const onSelect = () => {
      setSelectedIndex(emblaApi.selectedScrollSnap());
    };

    emblaApi.on("select", onSelect);
    onSelect();

    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, enrolledCourses?.length]);

  // Early returns for different states - reduces nesting and cognitive complexity
  if (!isAuthenticated) {
    return (
      <div className="p-4 text-center">
        {hasOptedCourseAccess ? (
          <>
            <p className="text-gray-500 text-lg">
              Please log in to view your enrolled courses.
            </p>
            <Link
              to="/login"
              className="mt-4 px-6 py-2 cursor-pointer bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Login
            </Link>
          </>
        ) : (
          <p>You are not authorized to view the opted course section.</p>
        )}
      </div>
    );
  }

  if (!hasOptedCourseAccess) {
    return (
      <div className="p-4 text-center">
        <p>You are not authorized to view the opted course section.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <p className="text-center text-gray-500">
        <Loader />
      </p>
    );
  }

  if (error) {
    return (
      <p className="text-center text-red-500">
        Error: {typeof error === "string" ? error : "Something went wrong"}
      </p>
    );
  }

  // Show "No enrolled courses" message if we've attempted to fetch and have no courses
  if (hasFetched && enrolledCourses.length === 0) {
    return <EmptyCoursesMessage dispatch={dispatch} />;
  }

  // Check if we have courses to show
  if (sortedCourses.length === 0) {
    return <EmptyCoursesMessage dispatch={dispatch} />;
  }

  return (
    <div className="p-4 pb-12 relative">
      <div className="flex items-center gap-2">
        <button
          onClick={() => emblaApi && emblaApi.scrollPrev()}
          disabled={selectedIndex === 0}
          className={`p-2 rounded-full cursor-pointer bg-black text-white ${
            selectedIndex === 0 ? "opacity-50" : "hover:bg-gray-800"
          }`}
          aria-label="Previous slide"
        >
          <ChevronLeft size={20} />
        </button>

        <div className="overflow-hidden w-full" ref={emblaRef}>
          <div className="flex embla__container">
            {sortedCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                handleCourseClick={handleCourseClick}
              />
            ))}
          </div>
        </div>

        <button
          onClick={() => emblaApi && emblaApi.scrollNext()}
          disabled={selectedIndex >= totalPages - 1}
          className={`p-2 rounded-full cursor-pointer bg-black text-white ${
            selectedIndex >= totalPages - 1 ? "opacity-50" : "hover:bg-gray-800"
          }`}
          aria-label="Next slide"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {sortedCourses.length > itemsPerPage && (
        <PaginationDots
          totalPages={totalPages}
          selectedIndex={selectedIndex}
          emblaApi={emblaApi}
        />
      )}
    </div>
  );
};

// PropTypes validation
EmptyCoursesMessage.propTypes = {
  dispatch: PropTypes.func.isRequired,
};

CourseCard.propTypes = {
  course: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    name: PropTypes.string.isRequired,
    description: PropTypes.string,
    image: PropTypes.string,
    progress: PropTypes.number.isRequired,
    completedCount: PropTypes.number.isRequired,
    totalSubtopics: PropTypes.number.isRequired,
    path: PropTypes.string.isRequired,
    courseData: PropTypes.object,
  }).isRequired,
  handleCourseClick: PropTypes.func.isRequired,
 
};

PaginationDots.propTypes = {
  totalPages: PropTypes.number.isRequired,
  selectedIndex: PropTypes.number.isRequired,
  emblaApi: PropTypes.object,
};

export default OptedCourseCard;
