import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { checkAuthStatus } from "./redux/authSlice";
import { toast } from "react-toastify";
import PropTypes from "prop-types";

const PublicRoute = ({ children }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.auth);
  const hasShownToast = useRef(false);

  useEffect(() => {
    dispatch(checkAuthStatus());
  }, [dispatch]);

  useEffect(() => {
    if (isAuthenticated && !hasShownToast.current) {
      const isInitialLogin = sessionStorage.getItem("isInitialLogin");

      if (isInitialLogin === "true") {
        sessionStorage.removeItem("isInitialLogin");
      } else {
        toast.info("You are already logged in!", {
          position: "top-right",
          autoClose: 3000,
        });
      }

      hasShownToast.current = true;
      navigate("/", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  if (isAuthenticated) return null;

  return children;
};

PublicRoute.propTypes = {
  children: PropTypes.node.isRequired,
};

export default PublicRoute;
