import React, { useState, useEffect, useCallback } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FaBars,
  FaTimes,
  CgProfile,
  IoMdNotifications,
} from "../../assets/AssetsImport";
import { Logo, NotificationBell, Profile } from "../../Components";
import { useSelector, useDispatch } from "react-redux";
import { fetchNotifications } from "../../redux/notificationSlice";
import NotificationSocketHandler from "../NotificationBell/NotificationSocketHandler";

const Header = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const location = useLocation();
  const [activeItem, setActiveItem] = useState("");
  const isProfilePath = location.pathname.includes("profile");
  const dispatch = useDispatch();

  // Get user and notifications from redux
  const user = useSelector((state) => state.auth.user);
  const notifications = useSelector(
    (state) => state.notification.notifications
  );

  // Extract user permissions
  const userFunctionIDs = user?.functions?.map((func) => func.functionID) || [];

  const ViewNotificationAccess = userFunctionIDs.includes(20);
  const ViewAllForumAccess = userFunctionIDs.includes(21);
  const shouldShowPanel8 = userFunctionIDs.includes(34);

  // Fetch notifications on initial load
  useEffect(() => {
    if (user?.sessionID) {
      dispatch(fetchNotifications(user.sessionID));
    }
  }, [user?.sessionID, dispatch]);

  // Update active menu item when location changes
  useEffect(() => {
    setActiveItem(location.pathname.toLowerCase());
    setIsProfileOpen(false);
    setIsNotificationOpen(false);
  }, [location.pathname]);

  // Update notification count when notifications change
  useEffect(() => {
    const unseenNotifications = Array.isArray(notifications)
      ? notifications.filter((notification) => notification.isSeenDate === null)
      : [];
    setNotificationCount(unseenNotifications.length);
  }, [notifications]);

  // Handle click outside to close modals
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        !event.target.closest(".profile-modal") &&
        !event.target.closest(".notification-modal") &&
        !event.target.closest(".profile-button") &&
        !event.target.closest(".notification-button")
      ) {
        setIsProfileOpen(false);
        setIsNotificationOpen(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const handleBellClick = useCallback(() => {
    setIsNotificationOpen((prev) => !prev);

    // Force refresh notifications when opening the panel
    if (!isNotificationOpen && user?.sessionID) {
      dispatch(fetchNotifications(user.sessionID, true));
    }
  }, [isNotificationOpen, user?.sessionID, dispatch]);

  const handleProfileClick = (event) => {
    event.stopPropagation();
    setIsProfileOpen((prev) => !prev);
    setIsNotificationOpen(false);
  };

  const handleNotificationClick = (event) => {
    event.stopPropagation();
    setIsNotificationOpen((prev) => !prev);
    setIsProfileOpen(false);
  };

  // Helper functions to reduce cognitive complexity
  const getNavLinkClasses = (path) => {
    const isActive =
      (path === "/" && activeItem === "/") ||
      (path === "/course" && activeItem.startsWith("/course")) ||
      (path === "/forum" && activeItem.startsWith("/forum"));

    const isDisabled =
      (!ViewAllForumAccess && path === "/forum") ||
      (!shouldShowPanel8 && path === "/course");

    const activeClass = isActive
      ? "text-purple-500 after:content-[''] after:w-[20px] after:rounded-2xl after:h-[2.5px] after:bg-purple-500 after:absolute after:bottom-[4px] after:left-3/4 after:-translate-x-1/2"
      : "text-purple-500 hover:after:content-[''] hover:after:w-1/3 hover:after:h-[2px] hover:after:absolute hover:after:bottom-[-4px] hover:after:left-1/2 hover:after:-translate-x-1/2";

    const disabledClass = isDisabled ? "opacity-50 cursor-not-allowed" : "";

    return `text-white font-medium capitalize relative transition-all duration-300 ${activeClass} ${disabledClass}`;
  };

  const shouldDisableLink = (path) => {
    return (
      (path === "/forum" && !ViewAllForumAccess) ||
      (path === "/course" && !shouldShowPanel8)
    );
  };

  const handleLinkClick = (e, path) => {
    if (shouldDisableLink(path)) {
      e.preventDefault();
      // Optionally add visual feedback
    } else {
      setIsProfileOpen(false);
      setIsNotificationOpen(false);
    }
  };

  // For rendering links in a more accessible way
  const renderNavLink = (path) => {
    const isDisabled = shouldDisableLink(path);
    const linkText = path === "/" ? "Home" : path.replace("/", "");
    const destination = isDisabled ? "#" : path;

    return (
      <Link
        key={path}
        to={destination}
        className={getNavLinkClasses(path)}
        onClick={(e) => handleLinkClick(e, path)}
        aria-disabled={isDisabled}
        data-testid={`${linkText.toLowerCase()}-link`}
      >
        {linkText}
      </Link>
    );
  };

  return (
    <>
      <header className="shadow-2xl fixed w-full top-0 left-0 z-50 backdrop-blur-2xl">
        <NotificationSocketHandler userId={user?.userID} />
        <div className="container mx-auto flex justify-between items-center py-5 px-5">
          {/* Logo */}
          <Logo />

          {/* Desktop Navbar */}
          <nav className="hidden md:flex space-x-6" data-testid="desktop-nav">
            {["/", "/course", "/forum"].map(renderNavLink)}

            {/* Profile Icon */}
            <button
              onClick={handleProfileClick}
              className="relative profile-button"
              aria-label="Profile"
              data-testid="profile-button"
            >
              <CgProfile
                size={30}
                className={`hover:text-purple-500 ${
                  isProfilePath ? "text-purple-500" : "text-white"
                } cursor-pointer`}
                data-testid="profile-icon"
              />
            </button>

            {/* Notification Icon with Badge */}
            {ViewNotificationAccess && (
              <button
                onClick={handleNotificationClick}
                className="relative notification-button"
                aria-label={`${notificationCount} notifications`}
                data-testid="notification-button"
              >
                <IoMdNotifications
                  size={30}
                  className={`hover:text-purple-500 ${
                    isNotificationOpen ? "text-purple-500" : "text-white"
                  } cursor-pointer`}
                  data-testid="notification-icon"
                />
                {notificationCount > 0 && (
                  <span 
                    className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center"
                    data-testid="notification-badge"
                  >
                    {notificationCount > 99 ? "99+" : notificationCount}
                  </span>
                )}
              </button>
            )}
          </nav>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden text-white"
            aria-label={isOpen ? "Close menu" : "Open menu"}
            aria-expanded={isOpen}
            data-testid="mobile-menu-button"
          >
            {isOpen ? <FaTimes size={24} data-testid="close-icon" /> : <FaBars size={24} data-testid="menu-icon" />}
          </button>

          {/* Mobile Navbar */}
          {isOpen && (
            <dialog
              open
              className="fixed top-0 right-0 w-3/4 h-fit z-10 bg-gray-700 shadow-lg p-6 transform transition-transform md:hidden"
              aria-labelledby="menu-title"
              data-testid="mobile-menu-dialog"
            >
              <button
                onClick={() => setIsOpen(false)}
                className="absolute top-4 right-4 text-white"
                aria-label="Close menu"
                data-testid="mobile-menu-close-button"
              >
                <FaTimes size={24} data-testid="close-icon" />
              </button>
              <nav className="flex flex-col space-y-6 mt-10" data-testid="mobile-nav">
                {["/", "/course", "/forum"].map(renderNavLink)}

                {/* Profile Icon */}
                <button
                  onClick={(e) => {
                    handleProfileClick(e);
                    setIsOpen(false);
                  }}
                  className="relative profile-button"
                  aria-label="Profile"
                  data-testid="mobile-profile-button"
                >
                  <CgProfile
                    size={30}
                    className="text-white ease-in hover:text-purple-500"
                    data-testid="profile-icon"
                  />
                </button>

                {/* Notification Icon with Badge */}
                {ViewNotificationAccess && (
                  <button
                    onClick={(e) => {
                      handleNotificationClick(e);
                      setIsOpen(false);
                    }}
                    className="relative notification-button"
                    aria-label={`${notificationCount} notifications`}
                    data-testid="mobile-notification-button"
                  >
                    <IoMdNotifications
                      size={30}
                      className="text-white ease-in hover:text-purple-500"
                      data-testid="notification-icon"
                    />
                    {notificationCount > 0 && (
                      <span 
                        className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center"
                        data-testid="mobile-notification-badge"
                      >
                        {notificationCount > 99 ? "99+" : notificationCount}
                      </span>
                    )}
                  </button>
                )}
              </nav>
            </dialog>
          )}
        </div>
      </header>

      {/* Profile Modal */}
      {isProfileOpen && (
        <Profile
          isOpen={isProfileOpen}
          setIsOpen={setIsProfileOpen}
          className="profile-modal"
          data-testid="profile-modal"
        />
      )}

      {/* Notification Modal */}
      {isNotificationOpen && (
        <NotificationBell
          isOpen={isNotificationOpen}
          setIsOpen={handleBellClick}
          setNotificationCount={setNotificationCount}
          className="notification-modal"
          data-testid="notification-bell"
        />
      )}
    </>
  );
};

export default Header;