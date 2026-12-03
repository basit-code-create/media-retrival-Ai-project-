"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";

export default function VoiceInput({
  onTranscript,
  onListeningChange,
  disabled = false,
}) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);

  const recognitionRef = useRef(null);
  const isListeningRef = useRef(false);

  // Keep latest callbacks without recreating SpeechRecognition
  const onTranscriptRef = useRef(onTranscript);
  const onListeningChangeRef = useRef(onListeningChange);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    onListeningChangeRef.current = onListeningChange;
  }, [onListeningChange]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      isListeningRef.current = true;
      setIsListening(true);

      onListeningChangeRef.current?.(true);
    };

    recognition.onresult = (event) => {
      let interimTranscript = "";
      let finalTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];

        const transcript = result?.[0]?.transcript || "";

        if (result.isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      onTranscriptRef.current?.({
        interim: interimTranscript.trim(),
        final: finalTranscript.trim(),
      });
    };

    recognition.onerror = (event) => {
      console.error("Speech Recognition Error:", event.error);

      // Permission denied
      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        isListeningRef.current = false;
        setIsListening(false);

        onListeningChangeRef.current?.(false);
      }
    };

    recognition.onend = () => {
      isListeningRef.current = false;
      setIsListening(false);

      onListeningChangeRef.current?.(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.onstart = null;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;

      try {
        recognition.stop();
      } catch (error) {
        // Ignore if recognition was already stopped
      }

      recognitionRef.current = null;
    };
  }, []);

  const startListening = () => {
    if (!recognitionRef.current || disabled || isListeningRef.current) {
      return;
    }

    try {
      recognitionRef.current.start();
    } catch (error) {
      console.error("Unable to start speech recognition:", error);
    }
  };

  const stopListening = () => {
    if (!recognitionRef.current) return;

    try {
      recognitionRef.current.stop();
    } catch (error) {
      console.error("Unable to stop speech recognition:", error);
    }
  };

  const toggleListening = () => {
    if (disabled) return;

    if (isListeningRef.current) {
      stopListening();
    } else {
      startListening();
    }
  };

  if (!isSupported) {
    return (
      <button
        type="button"
        disabled
        title="Speech recognition is not supported in this browser"
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400 cursor-not-allowed"
      >
        <Mic size={17} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleListening}
      disabled={disabled}
      title={isListening ? "Stop listening" : "Start voice input"}
      aria-label={isListening ? "Stop voice input" : "Start voice input"}
      className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-200 ${
        isListening
          ? "bg-red-500 text-white shadow-md shadow-red-500/30 animate-pulse"
          : "bg-purple-100 text-purple-600 hover:bg-purple-200"
      } disabled:cursor-not-allowed disabled:opacity-50`}
    >
      {isListening ? <MicOff size={17} /> : <Mic size={17} />}
    </button>
  );
}
