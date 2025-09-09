import { useSelector, useDispatch } from "react-redux";
import { useEffect, useState } from "react";
import { fetchOptedCourses } from "../../redux/optedSlice";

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
} from "../../assets/AssetsImport";

const getCourseImage = (courseName) => {
  const images = {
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
  return images[courseName] || Html; // Default to Html if no match
};

export const useEnrolledCourses = () => {
  const dispatch = useDispatch();
  const sessionID = useSelector((state) => state.auth.user?.sessionID);
  const { optedCourses, loading, error, lastFetched } = useSelector(
    (state) => state.optedCourses
  );
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const [fetchAttempted, setFetchAttempted] = useState(false);

  // Trigger API call only once when authenticated and courses haven't been fetched yet
  useEffect(() => {
    if (isAuthenticated && sessionID && !lastFetched && !fetchAttempted) {
      dispatch(fetchOptedCourses(sessionID));
      setFetchAttempted(true);
    }
  }, [isAuthenticated, sessionID, dispatch, lastFetched, fetchAttempted]);

  // Add images to the courses before returning
  const enrichedCourses = optedCourses.map((course) => ({
    ...course,
    image: getCourseImage(course.name),
  }));

  return {
    enrolledCourses: enrichedCourses,
    loading,
    error,
    hasFetched: fetchAttempted || lastFetched !== null,
  };
};
