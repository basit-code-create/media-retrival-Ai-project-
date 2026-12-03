"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  User,
  LogOut,
  ShieldCheck,
  MessageSquare,
  Plus,
  Trash2,
  Bell,
  Sparkles,
  X,
  Loader2,
  Image as ImageIcon,
  ClipboardPenLine,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getChatsApi, createChatApi, deleteChatApi } from "@/lib/services/chat";
import API from "@/lib/api"; // Your custom axios instance

export default function Sidebar() {
  const { logout, user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeChatId = searchParams.get("chat");

  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(false);

  // Live Notification States
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const notifRef = useRef(null);

  // Close notifications dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch Live Notifications from Backend API
  const fetchNotifications = useCallback(async () => {
    try {
      setLoadingNotifs(true);
      const response = await API.get("/notifications");
      const list = Array.isArray(response?.data?.notifications)
        ? response.data.notifications
        : Array.isArray(response?.data)
          ? response.data
          : [];
      setNotifications(list);
    } catch (err) {
      console.error("Failed to load notifications from API:", err);
    } finally {
      setLoadingNotifs(false);
    }
  }, []);

  // Mark a single notification as read
  const handleMarkAsRead = async (notifId) => {
    try {
      await API.put(`/notifications/${notifId}/read`);
      setNotifications((prev) =>
        prev.map((n) =>
          n._id === notifId || n.id === notifId
            ? { ...n, read: true, unread: false }
            : n,
        ),
      );
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  };

  // Mark all notifications as read
  const markAllRead = async () => {
    try {
      await API.put("/notifications/read-all");
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, read: true, unread: false })),
      );
    } catch (err) {
      console.error("Failed to mark all notifications read:", err);
    }
  };

  const fetchSidebarChats = useCallback(async () => {
    try {
      const response = await getChatsApi();
      const chatList = Array.isArray(response?.data?.chats)
        ? response.data.chats
        : [];
      setChats(chatList);
    } catch (err) {
      console.error("Failed to load sidebar chats:", err);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchSidebarChats();
      fetchNotifications();
    }

    const handleChatUpdate = () => fetchSidebarChats();
    window.addEventListener("chatUpdated", handleChatUpdate);
    return () => window.removeEventListener("chatUpdated", handleChatUpdate);
  }, [user, activeChatId, fetchSidebarChats, fetchNotifications]);

  const handleNewChat = async () => {
    try {
      setLoading(true);
      const response = await createChatApi({});
      const newChat = response?.data?.chat;
      const newChatId = newChat?._id || newChat?.id;
      if (newChatId) {
        await fetchSidebarChats();
        router.push(`/dashboard?chat=${newChatId}`);
      }
    } catch (err) {
      console.error("Failed to create new chat:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteChat = async (e, chatId) => {
    e.stopPropagation();
    try {
      await deleteChatApi(chatId);
      setChats((prev) => prev.filter((c) => (c._id || c.id) !== chatId));
      if (activeChatId === chatId) {
        router.push("/dashboard");
      }
    } catch (err) {
      console.error("Failed to delete chat:", err);
    }
  };

  const isDashboard = pathname === "/dashboard";
  const isGallery =
    pathname === "/dashboard/gallery" || pathname === "/gallery";
  const isProfile = pathname === "/profile";

  const isAdmissionForm = pathname === "/admission";
  const isSuperAdmin = pathname.startsWith("/super-admin");
  // Calculate unread count safely checking both unread property or read === false
  const unreadCount = notifications.filter(
    (n) =>
      n.unread === true ||
      n.read === false ||
      (n.unread === undefined && n.read === undefined),
  ).length;

  return (
    <aside className="w-72 bg-white/60 backdrop-blur-2xl border-r border-white/80 hidden lg:flex flex-col justify-between h-screen sticky top-0 z-30 shadow-[5px_0_30px_rgba(110,80,160,0.06)] shrink-0">
      <div className="flex flex-col min-h-0 h-full">
        {/* Header / Brand & Live Notifications Module */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-purple-100/40 shrink-0 bg-white/40 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-purple-600/30 shrink-0">
              <ShieldCheck className="w-5 h-5 stroke-[2]" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-xs text-slate-900 tracking-tight block truncate">
                AI Media <span className="text-purple-600">Search</span>
              </span>
              <span className="text-[10px] text-slate-400 font-medium block truncate flex items-center gap-1">
                <Sparkles
                  size={10}
                  className="text-purple-500 animate-spin"
                  style={{ animationDuration: "6s" }}
                />{" "}
                Pro Workspace
              </span>
            </div>
          </div>

          {/* Notification Button & Popup Container */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2.5 rounded-xl bg-white/85 hover:bg-white border border-white/90 text-slate-600 hover:text-purple-700 transition-all shadow-sm group"
              title="Notifications"
            >
              <Bell
                size={16}
                className="group-hover:rotate-12 transition-transform"
              />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-purple-600 animate-ping" />
              )}
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-purple-600" />
              )}
            </button>

            {/* Professional Live Floating Notifications Popup */}
            {showNotifications && (
              <div className="absolute left-0 lg:left-full lg:ml-3 top-0 w-80 rounded-2xl bg-white/95 backdrop-blur-2xl border border-white shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Notifications
                    </h4>
                    <span className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-bold">
                      {unreadCount} New
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        className="text-[10px] text-purple-600 hover:underline font-semibold px-1"
                      >
                        Mark read
                      </button>
                    )}
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>

                <div className="mt-3 space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-1">
                  {loadingNotifs ? (
                    <div className="flex items-center justify-center py-6">
                      <Loader2
                        size={20}
                        className="animate-spin text-purple-600"
                      />
                    </div>
                  ) : notifications.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">
                      No notifications available.
                    </p>
                  ) : (
                    notifications.map((n) => {
                      const notifId = n._id || n.id;
                      const isUnread = n.unread === true || n.read === false;

                      return (
                        <div
                          key={notifId}
                          onClick={() => isUnread && handleMarkAsRead(notifId)}
                          className={`p-3 rounded-xl border transition text-xs cursor-pointer ${
                            isUnread
                              ? "bg-purple-50/60 border-purple-100/80 text-slate-800 shadow-sm"
                              : "bg-slate-50/50 border-slate-100 text-slate-600"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <p className="font-bold text-slate-900">
                              {n.title || n.subject || "Notification"}
                            </p>
                            <span className="text-[9px] text-slate-400">
                              {n.time ||
                                (n.createdAt
                                  ? new Date(n.createdAt).toLocaleTimeString(
                                      [],
                                      { hour: "2-digit", minute: "2-digit" },
                                    )
                                  : "")}
                            </span>
                          </div>
                          <p className="text-slate-500 mt-1 leading-relaxed">
                            {n.desc || n.message || n.content}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Core Navigation Links */}
        <nav className="p-4 space-y-1.5 shrink-0">
          <p className="px-3.5 mb-2 text-[10px] uppercase tracking-wider font-extrabold text-slate-400">
            Workspace
          </p>

          <Link
            href="/dashboard"
            className={`group flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-bold transition-all duration-300 ${
              isDashboard
                ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/25"
                : "text-slate-600 hover:bg-white/80 hover:text-purple-700"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all shrink-0 ${
                isDashboard
                  ? "bg-white/20 text-white"
                  : "bg-white/70 text-purple-600 group-hover:bg-purple-100/60"
              }`}
            >
              <LayoutDashboard className="w-4 h-4 stroke-[2]" />
            </div>
            <span className="truncate">AI Chat & Search</span>
          </Link>

          <Link
            href="/dashboard/gallery"
            className={`group flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-bold transition-all duration-300 ${
              isGallery
                ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/25"
                : "text-slate-600 hover:bg-white/80 hover:text-purple-700"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all shrink-0 ${
                isGallery
                  ? "bg-white/20 text-white"
                  : "bg-white/70 text-purple-600 group-hover:bg-purple-100/60"
              }`}
            >
              <ImageIcon className="w-4 h-4 stroke-[2]" />
            </div>
            <span className="truncate">Media Gallery</span>
          </Link>

          <Link
            href="/profile"
            className={`group flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-bold transition-all duration-300 ${
              isProfile
                ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/25"
                : "text-slate-600 hover:bg-white/80 hover:text-purple-700"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all shrink-0 ${
                isProfile
                  ? "bg-white/20 text-white"
                  : "bg-white/70 text-purple-600 group-hover:bg-purple-100/60"
              }`}
            >
              <User className="w-4 h-4 stroke-[2]" />
            </div>
            <span className="truncate">Profile Settings</span>
          </Link>

          {/* ================= ADMISSION FORM ================= */}
          <Link
            href="/admission"
            className={`group flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-bold transition-all duration-300 ${
              isAdmissionForm
                ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/25"
                : "text-slate-600 hover:bg-white/80 hover:text-purple-700"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all shrink-0 ${
                isAdmissionForm
                  ? "bg-white/20 text-white"
                  : "bg-white/70 text-purple-600 group-hover:bg-purple-100/60"
              }`}
            >
              <ClipboardPenLine className="w-4 h-4 stroke-[2]" />
            </div>

            <span className="truncate">Admission Form</span>
          </Link>

          {/* ================= SUPER ADMIN ================= */}
          <Link
            href="/super-admin"
            className={`group flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-bold transition-all duration-300 ${
              isSuperAdmin
                ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/25"
                : "text-slate-600 hover:bg-white/80 hover:text-purple-700"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all shrink-0 ${
                isSuperAdmin
                  ? "bg-white/20 text-white"
                  : "bg-white/70 text-purple-600 group-hover:bg-purple-100/60"
              }`}
            >
              <ShieldCheck className="w-4 h-4 stroke-[2]" />
            </div>

            <span className="truncate">Super Admin</span>
          </Link>
        </nav>

        {/* Permanent Chat Actions & History (Ab ye Gallery aur Profile par bhi dikhega!) */}
        <div className="px-4 pb-3 shrink-0">
          <button
            type="button"
            onClick={handleNewChat}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-3 text-xs font-bold text-white shadow-md shadow-purple-600/25 transition hover:opacity-95 disabled:opacity-50 active:scale-[0.98]"
          >
            <Plus size={16} />
            New Chat Session
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-1 custom-scrollbar min-h-0">
          <p className="px-2 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Recent Chats
          </p>

          {chats.length === 0 ? (
            <div className="px-3 py-6 text-center rounded-2xl bg-white/40 border border-white/60">
              <p className="text-xs text-slate-400 font-medium">
                No active conversations found. Start a new chat above!
              </p>
            </div>
          ) : (
            chats.map((chat) => {
              const chatId = chat._id || chat.id;
              const isActive = activeChatId === chatId && isDashboard;

              return (
                <div
                  key={chatId}
                  onClick={() => router.push(`/dashboard?chat=${chatId}`)}
                  className={`group flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 transition cursor-pointer ${
                    isActive
                      ? "bg-purple-100/80 text-purple-800 font-bold shadow-sm border border-purple-200/50"
                      : "text-slate-600 hover:bg-white/80 hover:text-slate-900 border border-transparent"
                  }`}
                >
                  <MessageSquare
                    size={15}
                    className={
                      isActive
                        ? "text-purple-600 shrink-0"
                        : "text-slate-400 shrink-0"
                    }
                  />
                  <span className="truncate text-xs flex-1 font-medium">
                    {chat.title || "New Chat"}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteChat(e, chatId)}
                    className="rounded-lg p-1 text-slate-400 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 group-hover:opacity-100"
                    title="Delete Chat"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer User Info & Sign Out */}
        <div className="p-4 border-t border-purple-100/50 bg-white/40 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-3 px-3 py-2.5 mb-2 rounded-2xl bg-white/80 border border-white shadow-sm">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-sm">
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </div>
            <div className="truncate min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-800 truncate">
                {user?.name || "User"}
              </p>
              <p className="text-[10px] text-slate-400 truncate">
                {user?.email || "user@email.com"}
              </p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50/80 rounded-xl transition-all"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </aside>
  );
}
