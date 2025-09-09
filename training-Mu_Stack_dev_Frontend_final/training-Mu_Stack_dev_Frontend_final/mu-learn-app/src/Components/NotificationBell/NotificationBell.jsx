import React, { useEffect, useCallback } from "react";
import PropTypes from "prop-types";
import { FaTimes } from "../../assets/AssetsImport";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { markNotificationSeen } from "../../redux/notificationSlice";

const formatNotificationTime = (timestamp) => {
  if (!timestamp) return '';
  const notificationDate = new Date(timestamp);
  const now = new Date();
  const diffInMinutes = Math.floor((now - notificationDate) / (1000 * 60));

  if (diffInMinutes < 1) return 'Just now';
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays}d ago`;

  return notificationDate.toLocaleDateString();
};

const NotificationBell = ({ isOpen, setIsOpen, setNotificationCount }) => {
  const user = useSelector((state) => state.auth.user);
  const notifications = useSelector(
    (state) => state?.notification?.notifications
  );
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const sessionID = user?.sessionID;
  const userFunctionIDs = user?.functions?.map((func) => func.functionID) || [];
  const MarkNotification = userFunctionIDs.includes(76);
  const notificationId = notifications.notificationId
  // Update notification count whenever notifications change
  useEffect(() => {
    const unseenNotifications = Array.isArray(notifications)
      ? notifications.filter((n) => !n.isSeenDate)
      : [];
    setNotificationCount(unseenNotifications.length);
  }, [notifications]);

  const handleNotificationItemClick = useCallback((notification) => {
    if (notification.redirectedTo) {
      navigate(notification.redirectedTo);
    }
    setIsOpen(false);
  }, [navigate, setIsOpen]);
  const handleCloseUI = useCallback((notificationId, e) => {
    e.stopPropagation();
    if (!notificationId) {
    console.error("Notification ID missing. Cannot mark as seen.");
    return;
  }
  if (!sessionID) {
    console.error("Session ID missing. User may not be logged in.");
    return;
  }
    dispatch(markNotificationSeen(notificationId, sessionID));
  }, [dispatch, sessionID]);
  const handleOverlayKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
    }
  }, [setIsOpen]);
  const handleNotificationKeyDown = useCallback((e, notification) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleNotificationItemClick(notification);
    }
  }, [handleNotificationItemClick]);
  const handleCloseKeyDown = useCallback((e, notificationId) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleCloseUI(notificationId, e);
    }
  }, [handleCloseUI]);
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 flex justify-end items-start pt-20 px-8 z-20 backdrop-blur-sm cursor-pointer"
          onClick={() => setIsOpen(false)}
          onKeyDown={handleOverlayKeyDown}
          aria-modal="true"
          aria-label="Notifications panel"
        >
          <div
            className="relative w-full max-w-md bg-gray-800 rounded-lg shadow-xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-lg font-semibold text-purple-400">
                Notifications
              </h2>
              <button
                onClick={() => setIsOpen(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setIsOpen(false);
                  }
                }}
                className="text-gray-500 hover:text-white cursor-pointer"
                aria-label="Close notifications"
              >
                <FaTimes />
              </button>
            </div>
            <ul
              className="space-y-2 overflow-y-auto max-h-[500px] pr-2"
              role="list"
              aria-label="Notification list"
            >
              {Array.isArray(notifications) && notifications.filter((n) => !n.isSeenDate).length > 0 ? (
                notifications
                  .filter((n) => !n.isSeenDate)
                  .map((notification) => (
                    <li
                      key={notification.notificationId}
                      className="flex items-start justify-between p-2 bg-gray-300 text-gray-800 rounded-md hover:shadow transition cursor-pointer"
                      onClick={() => handleNotificationItemClick(notification)}
                      onKeyDown={(e) => handleNotificationKeyDown(e, notification)}
                      aria-label={notification?.notificationText ?? "Notification"}
                    >
                      <span className="text-sm font-medium text-purple-900 flex-1">
                        {notification?.notificationText ??
                          "No message available"}
                      </span>
                      {notification?.createdDate && (
                          <span className="flex justify-end text-xs text-gray-600 mt-8" >
                            {formatNotificationTime(notification.createdDate)}
                          </span>
                        )}
                      {MarkNotification && (
                        <button
                          className="text-gray-900 hover:text-black ml-3 cursor-pointer"
                          onClick={(e) => handleCloseUI(notification.notificationId, e)}
                          onKeyDown={(e) => handleCloseKeyDown(e, notification.notificationId)}
                          aria-label="Mark notification as seen"
                        >
                          <FaTimes size={16} />
                        </button>
                      )}
                    </li>
                  ))
              ) : (
                <p className="text-center py-4 text-gray-500 text-lg">
                  No new notifications
                </p>
              )}
            </ul>
          </div>
        </div>
      )}
    </>
  );
};
NotificationBell.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  setIsOpen: PropTypes.func.isRequired,
  setNotificationCount: PropTypes.func.isRequired,
};
export default NotificationBell;





