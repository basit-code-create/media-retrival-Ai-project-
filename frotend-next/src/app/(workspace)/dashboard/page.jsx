"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  X,
  Loader2,
  Sparkles,
  MessageSquare,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { createChatApi, getChatApi, sendMessageApi } from "@/lib/services/chat";
import { uploadMediaApi } from "@/lib/services/media";
import ChatMessages from "@/app/components/chat/ChatMessages";
import ChatInput from "@/app/components/chat/ChatInput";

/**
 * Skeleton Placeholder for when chat content is loading
 */
function ChatSkeleton() {
  return (
    <div className="flex-1 flex flex-col p-6 space-y-6 animate-pulse overflow-hidden">
      {/* Incoming Message Skeleton */}
      <div className="flex items-start gap-3 max-w-[70%]">
        <div className="w-8 h-8 rounded-full bg-slate-200 shrink-0" />
        <div className="space-y-2 flex-1">
          <div className="h-4 bg-slate-200 rounded-lg w-3/4" />
          <div className="h-4 bg-slate-200 rounded-lg w-1/2" />
        </div>
      </div>

      {/* Outgoing Message Skeleton */}
      <div className="flex items-start gap-3 max-w-[70%] ml-auto flex-row-reverse">
        <div className="w-8 h-8 rounded-full bg-purple-200 shrink-0" />
        <div className="space-y-2 flex-1">
          <div className="h-4 bg-purple-100 rounded-lg w-2/3 ml-auto" />
        </div>
      </div>

      {/* Another Incoming Message Skeleton */}
      <div className="flex items-start gap-3 max-w-[60%]">
        <div className="w-8 h-8 rounded-full bg-slate-200 shrink-0" />
        <div className="space-y-2 flex-1">
          <div className="h-4 bg-slate-200 rounded-lg w-full" />
          <div className="h-4 bg-slate-200 rounded-lg w-5/6" />
        </div>
      </div>
    </div>
  );
}

function DashboardContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeChatId = searchParams.get("chat");

  const [messages, setMessages] = useState([]);

  // FIX: Initialize loadingChat as true if activeChatId exists initially
  const [loadingChat, setLoadingChat] = useState(Boolean(activeChatId));

  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const getFriendlyError = (err, fallback) =>
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback;

  const loadChat = useCallback(async (chatId) => {
    if (!chatId) {
      setLoadingChat(false);
      return;
    }

    try {
      setLoadingChat(true);
      setError("");
      const response = await getChatApi(chatId);
      const chatMessages = Array.isArray(response?.data?.messages)
        ? response.data.messages
        : [];
      setMessages(chatMessages);
    } catch (err) {
      console.error("Failed to load chat:", err);
      setError(getFriendlyError(err, "Unable to open this conversation."));
    } finally {
      setLoadingChat(false);
    }
  }, []);

  useEffect(() => {
    if (activeChatId) {
      loadChat(activeChatId);
    } else {
      setMessages([]);
      setLoadingChat(false);
    }
  }, [activeChatId, loadChat]);

  const handleSendMessage = async (content) => {
    const trimmed = content?.trim();
    if (!trimmed || sending) return;

    try {
      setError("");
      setSuccessMessage("");

      let chatId = activeChatId;

      if (!chatId) {
        const newChatRes = await createChatApi({});
        const newChat = newChatRes?.data?.chat;
        chatId = newChat?._id || newChat?.id;
        if (!chatId) throw new Error("Could not create chat session.");
        window.history.replaceState(null, "", `/dashboard?chat=${chatId}`);
      }

      const tempId = `temp-user-${Date.now()}`;
      const tempUserMsg = {
        _id: tempId,
        id: tempId,
        role: "user",
        content: trimmed,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, tempUserMsg]);
      setSending(true);

      const response = await sendMessageApi(chatId, trimmed);
      const userMessage = response?.data?.userMessage;
      const assistantMessage = response?.data?.assistantMessage;

      if (!assistantMessage)
        throw new Error("Backend did not return response.");

      setMessages((prev) => [
        ...prev.filter((m) => !String(m._id || "").startsWith("temp-user-")),
        ...(userMessage ? [userMessage] : [tempUserMsg]),
        assistantMessage,
      ]);

      window.dispatchEvent(new Event("chatUpdated"));
    } catch (err) {
      console.error("Failed to send message:", err);
      setError(
        getFriendlyError(err, "Unable to process message. Please try again."),
      );
      setMessages((prev) =>
        prev.filter((m) => !String(m._id || "").startsWith("temp-user-")),
      );
    } finally {
      setSending(false);
    }
  };

  const validateImage = (file) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];

    if (!allowed.includes(file.type)) {
      throw new Error(
        "Only JPEG, PNG, WebP, and GIF images are currently allowed.",
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      throw new Error("Image size must be 10 MB or less.");
    }
  };

  const handleUploadToGallery = async (file) => {
    return handleUploadAndSearch(file);
  };

  const handleUploadAndSearch = async (file) => {
    if (!file || uploading) return;

    try {
      setError("");
      setSuccessMessage("");
      validateImage(file);
      setUploading(true);

      let chatId = activeChatId;

      if (!chatId) {
        const newChatRes = await createChatApi({});
        const newChat = newChatRes?.data?.chat;
        chatId = newChat?._id || newChat?.id;
        if (!chatId) throw new Error("Could not create chat session.");
        router.replace(`/dashboard?chat=${chatId}`);
      }

      const response = await uploadMediaApi(file);
      const uploadedMedia = response?.data?.media || response?.media;
      if (!uploadedMedia) throw new Error("Media data was not returned.");

      const tempId = `temp-upload-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          _id: tempId,
          id: tempId,
          role: "user",
          content: `Uploaded image: ${uploadedMedia.originalName}`,
          createdAt: new Date().toISOString(),
        },
      ]);

      const promptText = `I have uploaded an image named "${uploadedMedia.originalName}".`;
      const chatResponse = await sendMessageApi(chatId, promptText);
      const assistantMessage = chatResponse?.data?.assistantMessage;

      if (assistantMessage) {
        setMessages((prev) => [...prev, assistantMessage]);
      }

      setSuccessMessage(
        `"${file.name}" uploaded successfully and analyzed by AI.`,
      );
      setTimeout(() => setSuccessMessage(""), 5000);
      window.dispatchEvent(new Event("chatUpdated"));
    } catch (err) {
      console.error("Chat upload failed:", err);
      setError(
        getFriendlyError(err, "Upload & search failed. Please try again."),
      );
      throw err;
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex h-full w-full overflow-hidden flex-col bg-transparent">
      <div className="px-6 py-2.5 border-b border-purple-100/40 bg-white/40 backdrop-blur-md flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600">
            <Sparkles size={16} />
          </div>
          <div>
            <h2 className="text-xs font-bold text-slate-800">
              Welcome back, {user?.name || "Explorer"}! 👋
            </h2>
            <p className="text-[10px] text-slate-500">
              AI Vector Semantic Search & Chat Hub
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl border border-slate-200/60">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white text-purple-600 shadow-sm">
            <MessageSquare size={13} />
            Chat & Search
          </div>
        </div>
      </div>

      {error && (
        <div className="border-b border-red-100 bg-red-50/90 px-4 py-2.5 shrink-0">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <AlertCircle size={16} className="shrink-0 text-red-500" />
              <p className="truncate text-xs font-medium text-red-600">
                {error}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setError("")}
              className="rounded-lg p-1 text-red-500 hover:bg-red-100"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="border-b border-emerald-100 bg-emerald-50/90 px-4 py-2.5 shrink-0">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <CheckCircle2 size={16} className="shrink-0 text-emerald-500" />
              <p className="truncate text-xs font-medium text-emerald-700">
                {successMessage}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSuccessMessage("")}
              className="rounded-lg p-1 text-emerald-500 hover:bg-emerald-100"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-hidden flex flex-col min-h-0">
          {loadingChat ? (
            <ChatSkeleton />
          ) : (
            <ChatMessages
              messages={messages}
              currentUser={user}
              isLoading={sending}
            />
          )}
        </div>
        <div className="shrink-0 bg-transparent">
          <ChatInput
            onUploadGallery={handleUploadToGallery}
            onUploadChat={handleUploadAndSearch}
            onSend={handleSendMessage}
            disabled={sending || loadingChat}
            uploading={uploading}
          />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full w-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
