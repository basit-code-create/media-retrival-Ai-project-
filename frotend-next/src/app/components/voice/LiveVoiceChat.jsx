"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import API from "@/lib/api";

export default function LiveVoiceChat() {
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [lastUserMessage, setLastUserMessage] = useState("");
  const [lastAssistantMessage, setLastAssistantMessage] = useState("");

  const recognitionRef = useRef(null);
  const conversationRef = useRef([]);
  const shouldContinueRef = useRef(false);
  const isProcessingRef = useRef(false);

  // =========================================================
  // Browser Speech Recognition
  // =========================================================
  const SpeechRecognition =
    typeof window !== "undefined"
      ? window.SpeechRecognition ||
        window.webkitSpeechRecognition
      : null;

  // =========================================================
  // Speak AI response
  // =========================================================
  const speak = useCallback((text) => {
    if (typeof window === "undefined") return;

    if (!("speechSynthesis" in window)) {
      console.warn("Speech synthesis is not supported.");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.lang = "en-US";
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
      setStatus("speaking");
    };

    utterance.onend = () => {
      if (shouldContinueRef.current) {
        setStatus("listening");

        setTimeout(() => {
          startListening();
        }, 300);
      } else {
        setStatus("idle");
      }
    };

    utterance.onerror = (event) => {
      console.error("Speech synthesis error:", event);

      if (shouldContinueRef.current) {
        setStatus("listening");

        setTimeout(() => {
          startListening();
        }, 300);
      } else {
        setStatus("idle");
      }
    };

    window.speechSynthesis.speak(utterance);
  }, []);

  // =========================================================
  // Send message to Live Voice backend
  // =========================================================
  const sendToAI = useCallback(
    async (message) => {
      if (!message?.trim()) return;

      if (isProcessingRef.current) return;

      isProcessingRef.current = true;

      setStatus("thinking");
      setError("");
      setLastUserMessage(message);

      try {
        console.log("Sending Live Voice message:", message);

        const response = await API.post("/live-voice", {
          message: message.trim(),
          conversation: conversationRef.current,
        });

        console.log("Live Voice API response:", response.data);

        if (!response.data?.success) {
          throw new Error(
            response.data?.message ||
              "Live voice request failed."
          );
        }

        const answer = response.data?.answer?.trim();

        if (!answer) {
          throw new Error(
            "Live voice AI returned an empty response."
          );
        }

        // =====================================================
        // Update conversation context
        // =====================================================
        conversationRef.current = [
          ...conversationRef.current,
          {
            role: "user",
            content: message.trim(),
          },
          {
            role: "assistant",
            content: answer,
          },
        ];

        setLastAssistantMessage(answer);

        console.log("AI answer:", answer);

        // =====================================================
        // Speak AI response
        // =====================================================
        speak(answer);
      } catch (error) {
        console.error(
          "Live AI conversation error:",
          error
        );

        let errorMessage =
          "Live AI conversation failed.";

        if (error?.response) {
          console.error(
            "Backend status:",
            error.response.status
          );

          console.error(
            "Backend response:",
            error.response.data
          );

          errorMessage =
            error.response.data?.message ||
            `Request failed with status ${error.response.status}`;
        } else if (error?.request) {
          errorMessage =
            "Backend server did not respond.";
        } else if (error?.message) {
          errorMessage = error.message;
        }

        setError(errorMessage);
        setStatus("error");
      } finally {
        isProcessingRef.current = false;
      }
    },
    [speak]
  );

  // =========================================================
  // Handle speech recognition result
  // =========================================================
  const handleRecognitionResult = useCallback(
    (event) => {
      let finalTranscript = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        const transcript =
          event.results[i][0].transcript;

        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        }
      }

      finalTranscript = finalTranscript.trim();

      if (!finalTranscript) return;

      console.log(
        "User speech recognized:",
        finalTranscript
      );

      // Stop recognition before sending to AI
      try {
        recognitionRef.current?.stop();
      } catch (error) {
        console.warn(
          "Could not stop recognition:",
          error
        );
      }

      // Small delay so browser can finish recognition cleanly
      setTimeout(() => {
        sendToAI(finalTranscript);
      }, 300);
    },
    [sendToAI]
  );

  // =========================================================
  // Start listening
  // =========================================================
  const startListening = useCallback(() => {
    if (!SpeechRecognition) {
      setError(
        "Speech recognition is not supported in this browser. Please use Google Chrome."
      );
      setStatus("error");
      return;
    }

    if (isProcessingRef.current) return;

    setError("");
    setStatus("listening");

    const recognition =
      new SpeechRecognition();

    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      console.log("Speech recognition started.");
      setStatus("listening");
    };

    recognition.onresult =
      handleRecognitionResult;

    recognition.onerror = (event) => {
      console.error(
        "Speech recognition error:",
        event.error
      );

      if (
        event.error === "no-speech" ||
        event.error === "aborted"
      ) {
        if (shouldContinueRef.current) {
          setStatus("listening");

          setTimeout(() => {
            startListening();
          }, 500);
        } else {
          setStatus("idle");
        }

        return;
      }

      setError(
        `Speech recognition error: ${event.error}`
      );

      setStatus("error");
    };

    recognition.onend = () => {
      console.log("Speech recognition ended.");
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch (error) {
      console.warn(
        "Speech recognition could not start:",
        error
      );
    }
  }, [SpeechRecognition, handleRecognitionResult]);

  // =========================================================
  // Stop listening
  // =========================================================
  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch (error) {
      console.warn(
        "Could not stop speech recognition:",
        error
      );
    }

    recognitionRef.current = null;
  }, []);

  // =========================================================
  // Start Live Conversation
  // =========================================================
  const startConversation = useCallback(() => {
    if (!SpeechRecognition) {
      setError(
        "Speech recognition is not supported in this browser. Please use Google Chrome."
      );
      setStatus("error");
      return;
    }

    shouldContinueRef.current = true;

    setError("");
    setLastUserMessage("");
    setLastAssistantMessage("");

    conversationRef.current = [];

    startListening();
  }, [SpeechRecognition, startListening]);

  // =========================================================
  // Stop Live Conversation
  // =========================================================
  const stopConversation = useCallback(() => {
    shouldContinueRef.current = false;
    isProcessingRef.current = false;

    stopListening();

    if (
      typeof window !== "undefined" &&
      "speechSynthesis" in window
    ) {
      window.speechSynthesis.cancel();
    }

    setStatus("idle");
  }, [stopListening]);

  // =========================================================
  // Toggle conversation
  // =========================================================
  const handleMainButton = useCallback(() => {
    if (status === "idle" || status === "error") {
      startConversation();
      return;
    }

    if (status === "speaking") {
      if (
        typeof window !== "undefined" &&
        "speechSynthesis" in window
      ) {
        window.speechSynthesis.cancel();
      }

      setStatus("listening");

      setTimeout(() => {
        if (shouldContinueRef.current) {
          startListening();
        }
      }, 300);

      return;
    }

    stopConversation();
  }, [
    status,
    startConversation,
    stopConversation,
    startListening,
  ]);

  // =========================================================
  // Cleanup
  // =========================================================
  useEffect(() => {
    return () => {
      shouldContinueRef.current = false;

      try {
        recognitionRef.current?.stop();
      } catch (error) {
        // Ignore cleanup errors
      }

      if (
        typeof window !== "undefined" &&
        "speechSynthesis" in window
      ) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // =========================================================
  // Status text
  // =========================================================
  const getStatusText = () => {
    switch (status) {
      case "listening":
        return "Listening...";

      case "thinking":
        return "Thinking...";

      case "speaking":
        return "AI is speaking...";

      case "error":
        return "Something went wrong";

      default:
        return "Start Live Conversation";
    }
  };

  // =========================================================
  // UI
  // =========================================================
  return (
    <div className="flex min-h-full w-full items-center justify-center p-6">
      <div className="w-full max-w-2xl rounded-3xl border bg-background p-8 shadow-sm">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold">
            Live Conversation
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Talk naturally with your AI assistant.
          </p>
        </div>

        {/* Status */}
        <div className="mb-8 text-center">
          <p className="text-lg font-medium">
            {getStatusText()}
          </p>

          {status === "listening" && (
            <p className="mt-2 text-sm text-muted-foreground">
              Speak now...
            </p>
          )}

          {status === "thinking" && (
            <p className="mt-2 text-sm text-muted-foreground">
              Processing your question...
            </p>
          )}

          {status === "speaking" && (
            <p className="mt-2 text-sm text-muted-foreground">
              Listen to the AI response...
            </p>
          )}
        </div>

        {/* Main Button */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleMainButton}
            className="flex h-32 w-32 items-center justify-center rounded-full border-2 text-4xl transition hover:scale-105"
          >
            {status === "listening" && "🎤"}

            {status === "thinking" && "🧠"}

            {status === "speaking" && "🔊"}

            {(status === "idle" ||
              status === "error") &&
              "🎙️"}
          </button>
        </div>

        {/* Stop button */}
        {status !== "idle" && (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={stopConversation}
              className="rounded-lg border px-5 py-2 text-sm"
            >
              Stop Conversation
            </button>
          </div>
        )}

        {/* Last user message */}
        {lastUserMessage && (
          <div className="mt-8 rounded-xl border p-4">
            <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">
              You
            </p>

            <p className="text-sm">
              {lastUserMessage}
            </p>
          </div>
        )}

        {/* Last AI response */}
        {lastAssistantMessage && (
          <div className="mt-4 rounded-xl border p-4">
            <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">
              AI
            </p>

            <p className="text-sm">
              {lastAssistantMessage}
            </p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mt-6 rounded-xl border p-4">
            <p className="text-sm text-red-500">
              {error}
            </p>
          </div>
        )}

        {/* Browser note */}
        <div className="mt-8 text-center">
          <p className="text-xs text-muted-foreground">
            For the best experience, use Google Chrome
            and allow microphone access.
          </p>
        </div>
      </div>
    </div>
  );
}