"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Search,
  Trash2,
  X,
  CheckCheck,
  ShieldAlert,
  CheckCircle2,
  Info,
  UserCheck,
} from "lucide-react";
import axios from "axios";

export default function Navbar({ search, setSearch }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [token, setToken] = useState(null);

  const dropdownRef = useRef(null);
  const router = useRouter();

  // Sync token state on client-side mount
  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    if (storedToken) {
      setToken(storedToken);
      setIsAuthenticated(true);
    }
  }, []);

  // Helper function for Authorization Header
  const getAuthHeader = () => {
    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };
  };

  // Fetch Notifications from Backend if authenticated
  const fetchNotifications = async () => {
    if (!token) return;

    try {
      const { data } = await axios.get(
        "http://localhost:5000/api/notifications",
        getAuthHeader(),
      );

      if (data.success) {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  // Polling every 15 seconds
  useEffect(() => {
    if (!isAuthenticated || !token) return;

    fetchNotifications();

    const interval = setInterval(() => {
      fetchNotifications();
    }, 15000);

    return () => clearInterval(interval);
  }, [isAuthenticated, token]);

  // Bell click handler
  const toggleDropdown = () => {
    if (!isOpen) {
      fetchNotifications();
    }

    setIsOpen(!isOpen);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Mark single notification as read
  const handleMarkAsRead = async (id, isRead) => {
    if (isRead) return;

    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)),
    );

    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      await axios.put(
        `http://localhost:5000/api/notifications/${id}/read`,
        {},
        getAuthHeader(),
      );
    } catch (error) {
      console.error("Error marking as read:", error);
      fetchNotifications();
    }
  };

  // Mark all notifications as read
  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;

    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);

    try {
      await axios.put(
        "http://localhost:5000/api/notifications/read-all",
        {},
        getAuthHeader(),
      );
    } catch (error) {
      console.error("Error marking all as read:", error);
      fetchNotifications();
    }
  };

  // Delete single notification
  const handleDeleteNotification = async (id, e) => {
    e.stopPropagation();

    const target = notifications.find((n) => n._id === id);

    setNotifications((prev) => prev.filter((n) => n._id !== id));

    if (target && !target.isRead) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }

    try {
      await axios.delete(
        `http://localhost:5000/api/notifications/${id}`,
        getAuthHeader(),
      );
    } catch (error) {
      console.error("Error deleting notification:", error);
      fetchNotifications();
    }
  };

  // Clear all notifications
  const handleClearAll = async () => {
    setNotifications([]);
    setUnreadCount(0);

    try {
      await axios.delete(
        "http://localhost:5000/api/notifications/clear-all",
        getAuthHeader(),
      );
    } catch (error) {
      console.error("Error clearing notifications:", error);
      fetchNotifications();
    }
  };

  // Format relative timestamp
  const formatTimeAgo = (dateString) => {
    if (!dateString) return "";

    const date = new Date(dateString);
    const now = new Date();

    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return "Just now";

    const minutes = Math.floor(seconds / 60);

    if (minutes < 60) return `${minutes}m ago`;

    const hours = Math.floor(minutes / 60);

    if (hours < 24) return `${hours}h ago`;

    const days = Math.floor(hours / 24);

    return `${days}d ago`;
  };

  // Notification icon
  const getNotificationIcon = (type) => {
    switch (type) {
      case "AUTH":
        return (
          <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-4 h-4 text-amber-500" />
          </div>
        );

      case "TASK":
        return (
          <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
        );

      default:
        return (
          <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center shrink-0">
            <Info className="w-4 h-4 text-purple-500" />
          </div>
        );
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full h-16 bg-white/60 backdrop-blur-2xl border-b border-white/80 px-4 sm:px-6 flex items-center justify-between shrink-0 shadow-[0_5px_30px_rgba(110,80,160,0.04)]">
      {/* ================= LEFT SECTION ================= */}
      <div className="flex items-center gap-4 sm:gap-6 min-w-0">
        {/* Search */}
        {isAuthenticated && setSearch && (
          <div className="relative w-40 sm:w-56 lg:w-72">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />

            <input
              type="text"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm text-slate-800 bg-white/70 border border-white/80 rounded-2xl focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/10 focus:bg-white placeholder:text-slate-400 transition-all duration-300 font-medium shadow-sm/5"
            />
          </div>
        )}
      </div>

      {/* ================= RIGHT SECTION ================= */}
      <div className="flex items-center gap-3 sm:gap-4">
        {isAuthenticated ? (
          <>
            {/* Notification */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={toggleDropdown}
                className="relative w-9 h-9 rounded-2xl bg-white/70 border border-white/80 text-slate-600 hover:text-purple-600 hover:bg-purple-50/60 hover:border-purple-200/60 transition-all duration-300 flex items-center justify-center focus:outline-none shadow-sm"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4 stroke-[2]" />

                {unreadCount > 0 && (
                  <>
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-purple-600 rounded-full animate-pulse" />

                    <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 bg-purple-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center border-2 border-white shadow-sm">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  </>
                )}
              </button>

              {/* ================= NOTIFICATION DROPDOWN ================= */}
              {isOpen && (
                <div className="absolute right-0 mt-3 w-[340px] max-w-[calc(100vw-32px)] bg-white/90 backdrop-blur-2xl border border-white/80 rounded-3xl shadow-2xl shadow-purple-900/10 overflow-hidden z-50 animate-[fadeIn_.2s_ease-out]">
                  {/* Header */}
                  <div className="px-4 py-3 border-b border-purple-100/50 bg-white/50 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-purple-100/80 flex items-center justify-center">
                        <Bell className="w-4 h-4 text-purple-600" />
                      </div>

                      <div>
                        <h4 className="text-sm font-bold text-slate-900">
                          Notifications
                        </h4>

                        {unreadCount > 0 && (
                          <p className="text-[10px] text-purple-600 font-medium mt-0.5">
                            {unreadCount} unread notification
                            {unreadCount > 1 ? "s" : ""}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllAsRead}
                          title="Mark all as read"
                          className="w-8 h-8 rounded-xl text-slate-400 hover:text-purple-600 hover:bg-purple-50 transition-all flex items-center justify-center"
                        >
                          <CheckCheck className="w-4 h-4" />
                        </button>
                      )}

                      {notifications.length > 0 && (
                        <button
                          onClick={handleClearAll}
                          title="Clear all"
                          className="w-8 h-8 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        onClick={() => setIsOpen(false)}
                        className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100/60 transition-all flex items-center justify-center"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Notifications List */}
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="px-6 py-12 text-center">
                        <div className="w-12 h-12 rounded-2xl bg-purple-50/80 flex items-center justify-center mx-auto mb-3">
                          <Bell className="w-5 h-5 text-purple-400" />
                        </div>

                        <p className="text-sm font-semibold text-slate-700">
                          No notifications
                        </p>

                        <p className="text-xs text-slate-400 mt-1">
                          You&apos;re all caught up.
                        </p>
                      </div>
                    ) : (
                      notifications.map((item) => (
                        <div
                          key={item._id}
                          onClick={() =>
                            handleMarkAsRead(item._id, item.isRead)
                          }
                          className={`px-4 py-3.5 flex items-start gap-3 cursor-pointer border-b border-purple-100/30 last:border-b-0 transition-all duration-200 hover:bg-purple-50/50 ${
                            item.isRead
                              ? "bg-white/40 opacity-60"
                              : "bg-purple-50/30"
                          }`}
                        >
                          {/* Icon */}
                          {getNotificationIcon(item.type)}

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-bold text-slate-800 truncate">
                                {item.title}
                              </p>

                              <span className="text-[9px] text-slate-400 shrink-0 mt-0.5">
                                {formatTimeAgo(item.createdAt)}
                              </span>
                            </div>

                            <p className="text-[11px] text-slate-500 leading-relaxed mt-1 line-clamp-2">
                              {item.message}
                            </p>

                            {!item.isRead && (
                              <div className="flex items-center gap-1 mt-2">
                                <span className="w-1.5 h-1.5 bg-purple-600 rounded-full" />

                                <span className="text-[9px] font-semibold text-purple-600">
                                  Unread
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Delete */}
                          <button
                            onClick={(e) =>
                              handleDeleteNotification(item._id, e)
                            }
                            className="w-7 h-7 rounded-lg text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-all flex items-center justify-center shrink-0"
                            title="Delete notification"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Divider */}
            <div className="hidden sm:block h-6 w-px bg-purple-200/40" />

            {/* Workspace */}
            <div className="hidden sm:flex items-center gap-2">
              <span className="text-xs text-slate-400">Workspace:</span>

              <span className="text-[11px] font-semibold text-purple-700 bg-white/70 border border-purple-100/80 px-3 py-1 rounded-full shadow-sm/5">
                Personal
              </span>
            </div>
          </>
        ) : (
          /* ================= UNAUTHENTICATED ================= */
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="text-xs sm:text-sm font-semibold text-slate-600 hover:text-purple-600 px-3 py-2 rounded-full hover:bg-purple-50/60 transition-all duration-300"
            >
              Sign In
            </Link>

            <Link
              href="/signup"
              className="text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 px-4 py-2 rounded-full transition-all duration-300 shadow-md shadow-purple-600/25 flex items-center gap-1.5 hover:-translate-y-0.5"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Sign Up</span>
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
