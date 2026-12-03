
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Paperclip,
  Send,
  X,
  Loader2,
  Sparkles,
  Image as ImageIcon,
  MessageSquarePlus,
} from "lucide-react";

import VoiceInput from "./VoiceInput";

export default function ChatInput({
  onUploadGallery,
  onUploadChat,
  onSend,
  disabled = false,
  uploading = false,
}) {
  const [message, setMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [showMenu, setShowMenu] = useState(false);
  const [uploadMode, setUploadMode] = useState("gallery");
  const [isListening, setIsListening] = useState(false);

  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const menuRef = useRef(null);

  // Voice state
  const voiceBaseRef = useRef("");
  const voiceFinalRef = useRef("");

  // --------------------------------------------------
  // Close upload menu when clicking outside
  // --------------------------------------------------

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setShowMenu(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleClickOutside
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, []);

  // --------------------------------------------------
  // Resize textarea
  // --------------------------------------------------

  const resizeTextarea = useCallback(() => {
    if (!textareaRef.current) return;

    textareaRef.current.style.height = "auto";

    textareaRef.current.style.height = `${Math.min(
      textareaRef.current.scrollHeight,
      180
    )}px`;
  }, []);

  // --------------------------------------------------
  // Send message
  // --------------------------------------------------

  const handleSend = useCallback(async () => {
    const trimmedMessage = message.trim();

    if (
      !trimmedMessage ||
      disabled ||
      uploading ||
      isListening
    ) {
      return;
    }

    try {
      await onSend(trimmedMessage);

      setMessage("");

      voiceBaseRef.current = "";
      voiceFinalRef.current = "";

      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    } catch (error) {
      console.error("Send message error:", error);
    }
  }, [
    message,
    disabled,
    uploading,
    isListening,
    onSend,
  ]);

  // --------------------------------------------------
  // Enter key
  // --------------------------------------------------

  const handleKeyDown = async (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();

      await handleSend();
    }
  };

  // --------------------------------------------------
  // Upload menu
  // --------------------------------------------------

  const handleTriggerFileSelect = (mode) => {
    setUploadMode(mode);
    setShowMenu(false);

    fileInputRef.current?.click();
  };

  // --------------------------------------------------
  // File selection
  // --------------------------------------------------

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setSelectedFile(file);

    try {
      if (uploadMode === "gallery") {
        await onUploadGallery(file);
      } else {
        await onUploadChat(file);
      }
    } catch (error) {
      console.error("Upload failed:", error);
    } finally {
      setSelectedFile(null);

      event.target.value = "";
    }
  };

  // --------------------------------------------------
  // Manual typing
  // --------------------------------------------------

  const handleTextareaChange = (event) => {
    const value = event.target.value;

    setMessage(value);

    // If user manually types,
    // reset voice base state.
    if (!isListening) {
      voiceBaseRef.current = value;
      voiceFinalRef.current = "";
    }

    event.target.style.height = "auto";

    event.target.style.height = `${Math.min(
      event.target.scrollHeight,
      180
    )}px`;
  };

  // --------------------------------------------------
  // Voice listening state
  // --------------------------------------------------

  const handleListeningChange = useCallback(
    (listening) => {
      setIsListening(listening);

      if (listening) {
        // Save whatever user already typed
        voiceBaseRef.current = message.trimEnd();

        // Start a fresh voice session
        voiceFinalRef.current = "";
      } else {
        // Keep final text inside textarea
        voiceBaseRef.current = message.trimEnd();
      }
    },
    [message]
  );

  // --------------------------------------------------
  // Live voice transcript
  // --------------------------------------------------

  const handleVoiceTranscript = useCallback(
    ({ interim, final }) => {
      // Add finalized speech
      if (final) {
        voiceFinalRef.current = `${voiceFinalRef.current} ${final}`
          .trim();
      }

      const baseText =
        voiceBaseRef.current.trim();

      const finalVoice =
        voiceFinalRef.current.trim();

      const liveVoice =
        interim.trim();

      const combinedParts = [
        baseText,
        finalVoice,
        liveVoice,
      ].filter(Boolean);

      const combinedMessage =
        combinedParts.join(" ");

      setMessage(combinedMessage);

      requestAnimationFrame(() => {
        resizeTextarea();
      });
    },
    [resizeTextarea]
  );

  // --------------------------------------------------
  // Remove selected file
  // --------------------------------------------------

  const removeSelectedFile = () => {
    setSelectedFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="relative bg-transparent px-4 py-3 md:px-6">
      <div className="mx-auto w-full max-w-5xl">

        {/* Selected File */}
        {selectedFile && (
          <div className="mb-3 flex items-center justify-between rounded-2xl border border-purple-200/85 bg-white/85 px-4 py-3 shadow-sm backdrop-blur-md">
            <div className="flex min-w-0 items-center gap-3">

              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
                <Paperclip size={15} />
              </div>

              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-800">
                  {selectedFile.name}
                </p>

                <p className="text-[10px] font-medium text-slate-400">
                  {(selectedFile.size / (1024 * 1024)).toFixed(
                    2
                  )}{" "}
                  MB · Uploading to{" "}
                  {uploadMode === "gallery"
                    ? "Gallery"
                    : "Chat & Search"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={removeSelectedFile}
              className="rounded-xl p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Main Input */}
        <div
          className={`relative rounded-2xl border bg-white/75 backdrop-blur-2xl shadow-[0_10px_30px_rgba(110,80,160,0.08)] transition-all duration-300 ${
            isListening
              ? "border-red-300 ring-4 ring-red-100"
              : "border-white/80 focus-within:border-purple-400 focus-within:bg-white/95 focus-within:ring-4 focus-within:ring-purple-100"
          }`}
        >

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={message}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={disabled || uploading}
            placeholder={
              isListening
                ? "Listening..."
                : "Ask about your uploaded images or search semantically..."
            }
            className="max-h-[180px] min-h-[52px] w-full resize-none bg-transparent px-4 py-4 text-sm font-semibold tracking-tight text-slate-800 outline-none placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
          />

          {/* Bottom Controls */}
          <div className="relative flex items-center justify-between px-3 pb-3 pt-1">

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Left controls */}
            <div className="flex items-center gap-2">

              {/* Upload */}
              <div
                ref={menuRef}
                className="relative"
              >
                <button
                  type="button"
                  onClick={() =>
                    setShowMenu((prev) => !prev)
                  }
                  disabled={
                    disabled ||
                    uploading ||
                    isListening
                  }
                  className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-600 transition hover:bg-purple-100/60 hover:text-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {uploading ? (
                    <Loader2
                      size={16}
                      className="animate-spin text-purple-600"
                    />
                  ) : (
                    <Paperclip
                      size={16}
                      className="text-purple-600"
                    />
                  )}

                  <span>
                    {uploading
                      ? "Processing..."
                      : "Upload image"}
                  </span>
                </button>

                {/* Upload Menu */}
                {showMenu && (
                  <div className="absolute bottom-full left-0 z-50 mb-2 w-56 rounded-2xl border border-white bg-white/95 p-1.5 shadow-xl backdrop-blur-2xl">

                    {/* Gallery */}
                    <button
                      type="button"
                      onClick={() =>
                        handleTriggerFileSelect(
                          "gallery"
                        )
                      }
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-purple-50 hover:text-purple-700"
                    >
                      <ImageIcon
                        size={15}
                        className="text-purple-600"
                      />

                      <div className="text-left">
                        <p className="font-bold">
                          Upload to Gallery
                        </p>

                        <p className="text-[10px] text-slate-400">
                          Save and index directly
                        </p>
                      </div>
                    </button>

                    {/* Chat */}
                    <button
                      type="button"
                      onClick={() =>
                        handleTriggerFileSelect(
                          "chat"
                        )
                      }
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-purple-50 hover:text-purple-700"
                    >
                      <MessageSquarePlus
                        size={15}
                        className="text-indigo-600"
                      />

                      <div className="text-left">
                        <p className="font-bold">
                          Upload & Search in Chat
                        </p>

                        <p className="text-[10px] text-slate-400">
                          Index & trigger chat query
                        </p>
                      </div>
                    </button>
                  </div>
                )}
              </div>

              {/* Voice */}
              <VoiceInput
                disabled={
                  disabled || uploading
                }
                onListeningChange={
                  handleListeningChange
                }
                onTranscript={
                  handleVoiceTranscript
                }
              />
            </div>

            {/* Send */}
            <button
              type="button"
              onClick={handleSend}
              disabled={
                !message.trim() ||
                disabled ||
                uploading ||
                isListening
              }
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/25 transition-all hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100"
              aria-label="Send message"
            >
              <Send size={16} />
            </button>
          </div>
        </div>

        {/* Helper text */}
        <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-[10px] font-medium text-slate-400">
          {isListening ? (
            <>
              <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
              Listening... speak naturally
            </>
          ) : (
            <>
              <Sparkles
                size={11}
                className="text-purple-500"
              />
              Press Enter to send · Shift + Enter for a new line ·
              Click the microphone to speak
            </>
          )}
        </p>
      </div>
    </div>
  );
}
