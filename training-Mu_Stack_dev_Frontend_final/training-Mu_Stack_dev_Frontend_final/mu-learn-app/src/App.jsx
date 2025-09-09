import "./App.css";
import React, { useEffect } from "react";
import { Navbar } from "./Components";
import {
  Home,
  Forum,
  Auth,
  TrackProgress,
  Course,
  CoursePage,
  Admin,
} from "./Pages";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import { useDispatch } from "react-redux";
import { checkAuthStatus } from "./redux/authSlice";
import ScrollTop from "./ScrollTop";
import PrivateRoute from "./PrivateRoute";
import PublicRoute from "./PublicRoute"; // Import the new PublicRoute component
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function App() {
  return (
    <Router>
      <ScrollTop />
      <AppContent />
    </Router>
  );
}

function AppContent() {
  const location = useLocation();
  const dispatch = useDispatch();

  // Check auth status when app loads
  useEffect(() => {
    dispatch(checkAuthStatus());
  }, [dispatch]);

  return (
    <>
      <ToastContainer position="top-right" autoClose={3000} />
      {location.pathname !== "/login" && <Navbar />}

      <Routes>
        {/* Public routes (accessible only when not logged in) */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Auth />
            </PublicRoute>
          }
        />

        {/* Private Routes (require authentication) */}
        <Route
          path="/"
          element={
            <PrivateRoute>
              <Home />
            </PrivateRoute>
          }
        />
        <Route
          path="/course/coursepage"
          element={
            <PrivateRoute>
              <Course path="/course/:courseID" />
            </PrivateRoute>
          }
        />

        <Route
          path="/Course"
          element={
            <PrivateRoute>
              <CoursePage />
            </PrivateRoute>
          }
        />
        <Route
          path="/forum"
          element={
            <PrivateRoute>
              <Forum />
            </PrivateRoute>
          }
        />
        <Route
          path="/profile/trackprogress"
          element={
            <PrivateRoute>
              <TrackProgress />
            </PrivateRoute>
          }
        />
        <Route
          path="/profile/controlpanel"
          element={
            <PrivateRoute>
              <Admin />
            </PrivateRoute>
          }
        />
      </Routes>
    </>
  );
}

export default App;