import { Navigate } from "react-router-dom";
import React from "react";
import PropTypes from "prop-types";

const PrivateRoute = ({ children }) => {
  const user = JSON.parse(sessionStorage.getItem("loggedInUser"));
  return user ? children : <Navigate to="/login" />;
};

PrivateRoute.propTypes = {
  children: PropTypes.node.isRequired,
};

export default PrivateRoute;
