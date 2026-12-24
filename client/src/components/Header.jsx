
import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";

import {
  Search,
  Bell,
  ChevronDown,
  Menu,
  User,
  LogOut,
  X,
  CheckCheck,
} from "lucide-react";

import API from "../api/axios";

const Header = ({ onMenuClick }) => {
  const navigate = useNavigate();

  // Dropdown references
  const notificationRef = useRef(null);
  const profileRef = useRef(null);

  const [showProfile, setShowProfile] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  // Search states
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");

  // Notification states
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [markingAll, setMarkingAll] = useState(false);

  // USER INFORMATION
  const getUser = () => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  };

  const user = getUser();
  const userName = user.name || "User";
  const userEmail = user.email || "";

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // GLOBAL SEARCH
  const performSearch = useCallback(async (query) => {
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setSearchResults(null);
      setSearchError("");
      setSearchLoading(false);
      return;
    }

    try {
      setSearchLoading(true);
      setSearchError("");

      const response = await API.get("/search", {
        params: { q: trimmedQuery },
      });

      setSearchResults(response.data);
    } catch (error) {
      console.error("Search error:", error);

      setSearchError(
        error.response?.data?.message ||
          "Unable to search. Please try again."
      );
    } finally {
      setSearchLoading(false);
    }
  }, []);

  // Search automatically after typing stops
  useEffect(() => {
    const query = searchText.trim();

    if (!query) {
      setSearchResults(null);
      setSearchError("");
      setSearchLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      performSearch(query);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchText, performSearch]);

  // Enter key search
  const handleSearch = (e) => {
    e.preventDefault();
    performSearch(searchText);
  };

  const clearSearch = () => {
    setSearchText("");
    setSearchResults(null);
    setSearchError("");
    setSearchLoading(false);
  };

  const openSearchResult = (path) => {
    navigate(path);
    clearSearch();
  };

  const resultGroups = searchResults
    ? [
        {
          title: "Projects",
          items: searchResults.projects || [],
          path: "/projects",
          getTitle: (item) => item.name,
          getSubtitle: (item) =>
            `${item.status} • ${item.priority} Priority`,
        },
        {
          title: "Test Cases",
          items: searchResults.testCases || [],
          path: "/test-cases",
          getTitle: (item) => item.title,
          getSubtitle: (item) =>
            `${item.type} • ${item.status}`,
        },
        {
          title: "Test Executions",
          items: searchResults.executions || [],
          path: "/test-execution",
          getTitle: (item) =>
            item.testCase?.title || "Test Execution",
          getSubtitle: (item) =>
            `${item.status} • ${item.project?.name || "Project"}`,
        },
        {
          title: "Bug Reports",
          items: searchResults.bugs || [],
          path: "/bugs",
          getTitle: (item) => item.title,
          getSubtitle: (item) =>
            `${item.status} • ${item.severity} Severity`,
        },
      ]
    : [];

  const hasResults = resultGroups.some(
    (group) => group.items.length > 0
  );

  // FETCH NOTIFICATIONS
  const fetchNotifications = useCallback(async () => {
    try {
      setNotificationError("");

      const response = await API.get("/notifications");

      setNotifications(response.data.notifications || []);
      setUnreadCount(response.data.unreadCount || 0);
    } catch (error) {
      console.error("Notification fetch error:", error);

      setNotificationError(
        error.response?.data?.message ||
          "Unable to load notifications."
      );
    }
  }, []);

  // Initial notification loading
  useEffect(() => {
    const loadNotifications = async () => {
      setNotificationLoading(true);
      await fetchNotifications();
      setNotificationLoading(false);
    };

    loadNotifications();
  }, [fetchNotifications]);

  // Automatically check for new notifications every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchNotifications();
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // CLOSE DROPDOWNS WHEN CLICKING OUTSIDE
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setShowNotifications(false);
      }

      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setShowProfile(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  // MARK ONE NOTIFICATION AS READ
  const handleNotificationClick = async (notification) => {
    try {
      if (!notification.isRead) {
        await API.patch(
          `/notifications/${notification._id}/read`
        );

        setNotifications((previous) =>
          previous.map((item) =>
            item._id === notification._id
              ? { ...item, isRead: true }
              : item
          )
        );

        setUnreadCount((previous) =>
          Math.max(0, previous - 1)
        );
      }

      setShowNotifications(false);
      navigate(notification.link || "/dashboard");
    } catch (error) {
      console.error("Mark notification read error:", error);

      setNotificationError(
        "Unable to update notification. Please try again."
      );
    }
  };

  // MARK ALL AS READ
  const handleMarkAllAsRead = async () => {
    try {
      setMarkingAll(true);
      setNotificationError("");

      await API.patch("/notifications/read-all");

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true,
        }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Mark all notifications read error:", error);

      setNotificationError("Unable to mark all as read.");
    } finally {
      setMarkingAll(false);
    }
  };

  // FORMAT NOTIFICATION DATE
  const formatNotificationDate = (date) => {
    if (!date) return "";

    const notificationDate = new Date(date);

    if (Number.isNaN(notificationDate.getTime())) {
      return "";
    }

    return notificationDate.toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <header className="top-header">
      <div className="header-left">
        <button
          className="mobile-menu-btn"
          aria-label="Toggle Menu"
          onClick={onMenuClick}
          type="button"
        >
          <Menu size={22} />
        </button>

        <div>
          <h2>Welcome back, {userName}! 👋</h2>
          <p>Here's what's happening with your testing projects.</p>
        </div>
      </div>

      <div className="header-right">

        {/* GLOBAL SEARCH */}
        <div className="global-search-wrapper">
          <form className="search-box" onSubmit={handleSearch}>
            <Search size={18} />

            <input
              type="text"
              placeholder="Search anything..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />

            {searchText && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={clearSearch}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </form>

          {searchText.trim() && (
            <div className="search-results-dropdown">
              {searchLoading && (
                <div className="search-message">
                  Searching...
                </div>
              )}

              {searchError && (
                <div className="search-message search-error">
                  {searchError}
                </div>
              )}

              {!searchLoading &&
                !searchError &&
                searchResults && (
                  <>
                    <div className="search-results-heading">
                      Search Results
                      <span>
                        {searchResults.totalResults || 0} found
                      </span>
                    </div>

                    {!hasResults && (
                      <div className="search-message">
                        <Search size={22} />
                        <p>No matching records found.</p>
                        <span>Try another keyword.</span>
                      </div>
                    )}

                    {resultGroups.map((group) =>
                      group.items.length > 0 ? (
                        <div
                          className="search-results-group"
                          key={group.title}
                        >
                          <h5>{group.title}</h5>

                          {group.items.map((item) => (
                            <button
                              type="button"
                              className="search-result-item"
                              key={item._id}
                              onClick={() =>
                                openSearchResult(group.path)
                              }
                            >
                              <div>
                                <strong>
                                  {group.getTitle(item)}
                                </strong>

                                <span>
                                  {group.getSubtitle(item)}
                                </span>
                              </div>
                            </button>
                          ))}
                        </div>
                      ) : null
                    )}
                  </>
                )}
            </div>
          )}
        </div>

        {/* NOTIFICATIONS */}
        <div
          className="header-dropdown-wrapper"
          ref={notificationRef}
        >
          <button
            className="notification-btn"
            type="button"
            aria-label="Notifications"
            onClick={() => {
              const willOpen = !showNotifications;

              setShowNotifications(willOpen);
              setShowProfile(false);

              if (willOpen) {
                setNotificationLoading(true);

                fetchNotifications().finally(() => {
                  setNotificationLoading(false);
                });
              }
            }}
          >
            <Bell size={20} />

            {unreadCount > 0 && (
              <span className="notification-count">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="header-dropdown notification-dropdown">
              <div className="notification-header">
                <div>
                  <h4>Notifications</h4>

                  <span>
                    {unreadCount} unread notification
                    {unreadCount !== 1 ? "s" : ""}
                  </span>
                </div>

                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="mark-all-read-btn"
                    onClick={handleMarkAllAsRead}
                    disabled={markingAll}
                  >
                    <CheckCheck size={15} />
                    {markingAll ? "Updating..." : "Mark all read"}
                  </button>
                )}
              </div>

              {notificationLoading && (
                <div className="notification-status">
                  Loading notifications...
                </div>
              )}

              {notificationError && (
                <div className="notification-status notification-error">
                  {notificationError}
                </div>
              )}

              {!notificationLoading &&
                !notificationError &&
                notifications.length === 0 && (
                  <div className="empty-notifications">
                    <Bell size={26} />
                    <p>No notifications yet</p>
                    <span>
                      Your project activity will appear here.
                    </span>
                  </div>
                )}

              {!notificationLoading &&
                !notificationError &&
                notifications.length > 0 && (
                  <div className="notification-list">
                    {notifications.map((notification) => (
                      <button
                        type="button"
                        key={notification._id}
                        className={`notification-item ${
                          notification.isRead ? "read" : "unread"
                        }`}
                        onClick={() =>
                          handleNotificationClick(notification)
                        }
                      >
                        <div className="notification-item-top">
                          <strong>
                            {notification.title}
                          </strong>

                          {!notification.isRead && (
                            <span className="notification-unread-dot"></span>
                          )}
                        </div>

                        <p>{notification.message}</p>

                        <span className="notification-date">
                          {formatNotificationDate(
                            notification.createdAt
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
            </div>
          )}
        </div>

        {/* PROFILE */}
        <div
          className="header-dropdown-wrapper"
          ref={profileRef}
        >
          <button
            className="profile-section"
            type="button"
            onClick={() => {
              setShowProfile(!showProfile);
              setShowNotifications(false);
            }}
          >
            <div className="profile-avatar">
              {initials || "U"}
            </div>

            <div className="profile-info">
              <h4>{userName}</h4>
              <span>{user.role || "QA Tester"}</span>
            </div>

            <ChevronDown
              size={17}
              className={
                showProfile
                  ? "profile-chevron rotated"
                  : "profile-chevron"
              }
            />
          </button>

          {showProfile && (
            <div className="header-dropdown profile-dropdown">
              <div className="dropdown-user-info">
                <div className="profile-avatar">
                  {initials || "U"}
                </div>

                <div>
                  <h4>{userName}</h4>
                  <span>{userEmail}</span>
                </div>
              </div>

              <div className="dropdown-divider"></div>

              <button
                type="button"
                className="dropdown-item"
                onClick={() => setShowProfile(false)}
              >
                <User size={17} />
                <span>My Account</span>
              </button>

              <button
                type="button"
                className="dropdown-item logout-dropdown-item"
                onClick={handleLogout}
              >
                <LogOut size={17} />
                <span>Log out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
