import React, { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import {
  Star,
  ChevronLeft,
  ChevronRight,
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
} from "../../assets/AssetsImport";
import useTopRatedCourses from "./TopRatedAPIcalls";
import Loader from "../Loader/Loader";
import useEmblaCarousel from "embla-carousel-react";
import {
  resetCourseView,
  setSelectedCourse,
  setActiveComponent,
} from "../../redux/courseSlice";

export const courseImages = {
  Html: Html,
  Css: Css,
  JavaScript: Js,
  TypeScript: Ts,
  "React Js": Reactjs,
  "Nest Js": Nestjs,
  Git: Git,
  Sass: Sass,
  Python: Python,
  PostgreSQL: SQL,
  Jest: Jest,
  "Testing Library": TestingLib,
};

const TopRatedCourses = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { courses, isLoading, error, refreshTopRatedData } =
    useTopRatedCourses(courseImages);

  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    slidesToScroll: 1,
    loop: true,
    containScroll: "trimSnaps",
  });

  const [isHovered, setIsHovered] = useState(false);
  const intervalRef = useRef(null);

  const loggedInUserString = sessionStorage.getItem("loggedInUser");
  const loggedInUser = loggedInUserString
    ? JSON.parse(loggedInUserString)
    : null;

  const userFunctionIDs =
    loggedInUser?.functions?.map((func) => func.functionID) || [];

  const TopRatedCourseAccess = userFunctionIDs.includes(34);

  // Listen for feedback submitted event to refresh data
  useEffect(() => {
    const handleFeedbackSubmitted = () => refreshTopRatedData();
    window.addEventListener("feedbackSubmitted", handleFeedbackSubmitted);
    return () =>
      window.removeEventListener("feedbackSubmitted", handleFeedbackSubmitted);
  }, [refreshTopRatedData]);

  // Auto-scroll carousel when not hovered
  useEffect(() => {
    if (!emblaApi) return;

    const autoScroll = () => {
      if (!isHovered && emblaApi) {
        if (emblaApi?.canScrollNext?.()) {
          emblaApi.scrollNext();
        } else if (emblaApi.scrollTo) {
          emblaApi.scrollTo(0);
        }
      }
    };

    intervalRef.current = setInterval(autoScroll, 3000);
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [emblaApi, isHovered]);

  const renderStarRating = (rating) => (
    <>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className="w-4 h-4"
          fill={rating >= star ? "#FFC107" : "none"}
          stroke={rating >= star ? "#FFC107" : "#9CA3AF"}
        />
      ))}
    </>
  );

  const handleCourseClick = (course) => {
    dispatch(resetCourseView());
    if (course.courseData) {
      dispatch(setSelectedCourse(course.courseData));
    }
    dispatch(setActiveComponent("IntroTemplate"));
    navigate(course.path);
  };

  const renderCourseCard = (course) => (
    <button
      type="button"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => handleCourseClick(course)}
      className="relative bg-gray-100 cursor-pointer rounded-lg shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden w-full max-w-md"
    >
      {course.enrolled && (
        <div className="absolute top-0 left-0 z-10 ">
          <div
            className="absolute top-4 -left-14
           w-40 transform -rotate-45 bg-green-500 text-white text-[10px] font-bold  shadow-md py-0.5"
          >
            Enrolled
          </div>
        </div>
      )}

      <div className="p-4">
        <div className="flex items-start">
          <div className="w-20 h-20 p-1 bg-gray-300 rounded-md overflow-hidden flex-shrink-0 mr-4 border border-gray-200">
            <img
              src={course.image}
              alt={course.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex-1">
            <h2 className="text-lg font-bold text-gray-800 mb-1 line-clamp-2">
              {course.name}
            </h2>

            <div className="flex items-center">
              <div className="flex mr-1">
                {renderStarRating(course.averageRating)}
              </div>
              <span className="text-sm text-gray-600">
                ({course.averageRating.toFixed(1)})
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-2 bg-gradient-to-r from-blue-500 to-indigo-600 p-3">
        <Link
          to={course.path}
          onClick={(e) => {
            e.preventDefault();
            handleCourseClick(course);
          }}
          className="block text-center text-white font-medium hover:text-blue-100 transition-colors"
        >
          {course.enrolled ? "Continue Course" : "View Course"}
        </Link>
      </div>
    </button>
  );

  if (isLoading) return <Loader />;
  if (error && TopRatedCourseAccess)
    return <p className="text-center text-red-600 mt-8">{error}</p>;
  if (courses.length === 0 && TopRatedCourseAccess)
    return (
      <p className="text-center text-gray-600 mt-20">
        No courses have ratings above 3 stars yet.
      </p>
    );

  return (
    <div className="mt-24 mb-10 relative text-center">
      {TopRatedCourseAccess ? (
        <div className="overflow-hidden px-8" ref={emblaRef}>
          <div className="flex">
            {courses.map((course) => (
              <div className="flex-[0_0_25%] px-3" key={course.id}>
                {renderCourseCard(course)}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p>You are not Authorized to view Top Rated Courses</p>
      )}

      {TopRatedCourseAccess && courses.length > 0 && emblaApi && (
        <>
          <button
            onClick={() => emblaApi?.scrollPrev?.()}
            className="absolute cursor-pointer top-1/2 left-2 transform -translate-y-1/2 z-10 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-80"
            aria-label="Previous slide"
          >
            <ChevronLeft size={24} />
          </button>
          <button
            onClick={() => emblaApi?.scrollNext?.()}
            className="absolute cursor-pointer top-1/2 right-2 transform -translate-y-1/2 z-10 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-80"
            aria-label="Next slide"
          >
            <ChevronRight size={24} />
          </button>
        </>
      )}
    </div>
  );
};

export default TopRatedCourses;
