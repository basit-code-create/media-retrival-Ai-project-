"use client";

import {
  MessageSquare,
  Plus,
  Trash2,
  X,
  Image as ImageIcon,
} from "lucide-react";

export default function ChatSidebar({
  chats = [],
  activeChatId,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  isLoading = false,
  mobileOpen = false,
  onCloseMobile,
}) {
  return (
    <>
      {/* Mobile Overlay */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`
          fixed left-0 top-0 z-50 flex h-screen w-[280px] flex-col
          border-r border-white/30 bg-white/70 backdrop-blur-2xl
          shadow-xl transition-transform duration-300
          lg:relative lg:z-auto lg:translate-x-0
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/30 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg">
              <ImageIcon size={20} />
            </div>

            <div>
              <h2 className="text-sm font-bold text-gray-900">
                Media Retrieval
              </h2>
              <p className="text-xs text-gray-500">AI Image Search</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* New Chat */}
        <div className="p-4">
          <button
            type="button"
            onClick={onNewChat}
            disabled={isLoading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={18} />
            New Chat
          </button>
        </div>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Recent Chats
          </div>

          {isLoading && chats.length === 0 ? (
            <div className="space-y-2">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-12 animate-pulse rounded-xl bg-gray-200/60"
                />
              ))}
            </div>
          ) : chats.length === 0 ? (
            <div className="px-3 py-8 text-center">
              <MessageSquare size={28} className="mx-auto mb-3 text-gray-300" />

              <p className="text-sm font-medium text-gray-500">
                No conversations yet
              </p>

              <p className="mt-1 text-xs text-gray-400">
                Start a new chat to search your images.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {chats.map((chat) => {
                const isActive =
                  activeChatId === chat._id || activeChatId === chat.id;

                const chatId = chat._id || chat.id;

                return (
                  <div
                    key={chatId}
                    className={`
                      group flex items-center gap-2 rounded-xl px-3 py-2
                      transition
                      ${
                        isActive
                          ? "bg-indigo-100/80 text-indigo-700"
                          : "text-gray-700 hover:bg-white/80"
                      }
                    `}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectChat(chatId)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <MessageSquare
                          size={16}
                          className={
                            isActive
                              ? "shrink-0 text-indigo-600"
                              : "shrink-0 text-gray-400"
                          }
                        />

                        <span className="truncate text-sm font-medium">
                          {chat.title || "New Chat"}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      aria-label="Delete chat"
                      onClick={(event) => {
                        event.stopPropagation();
                        onDeleteChat(chatId);
                      }}
                      className="rounded-lg p-1.5 text-gray-400 opacity-0 transition hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-white/30 p-4">
          <p className="text-center text-[11px] text-gray-400">
            Search your uploaded media with natural language
          </p>
        </div>
      </aside>
    </>
  );
}
