import React from "react";
import { Hero, OptedCourseCard, TopRatedCourses } from "../../Components";

const Home = () => {
  return (
    <div>
      <div className="m-5 h-screen">
        <Hero />
      </div>
      <div className="m-2 mb-15  pt-24 " id="opted-course-card">
        <h2 className="flex items-center justify-center text-indigo-500 font-bold text-4xl md:text-5xl m-4">
          OPTED COURSES
        </h2>
        <OptedCourseCard />
      </div>
      <div className="m-2 mb-15 ">
        <h2 className="flex items-center justify-center text-indigo-500 font-bold text-4xl md:text-5xl -mb-14">
          TOP RATED COURSES
        </h2>
        <TopRatedCourses />
      </div>
    </div>
  );
};

export default Home;
