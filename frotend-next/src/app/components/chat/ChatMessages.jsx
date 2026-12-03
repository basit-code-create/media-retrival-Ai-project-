"use client";

import { useEffect, useRef } from "react";
import { Bot, User, Sparkles } from "lucide-react";
import ImageResult from "./ImageResult";

// ============================================================
// LINE-AWARE MARKDOWN RENDERER
// ------------------------------------------------------------
// Splits content into LINES, not blank-line blocks, so that
// headings followed by bullet lists (no blank line between)
// render correctly. Handles:
//   ## Heading / # H1 / ### H3
//   - bullet / * bullet
//   **bold**
//   ![alt](image)     → <img>  (image) OR PDF card (pdf)
//   [label](href)     → <a>    (external) / PDF card / image
//   ---               → <hr>
// Everything is React elements — no dangerouslySetInnerHTML.
// ============================================================

// ============================================================
// URL TYPE DETECTION
// ============================================================

const stripUrlQuery = (url) => {
  if (typeof url !== "string") return "";
  return url.split("?")[0].split("#")[0].toLowerCase();
};

const isPdfUrl = (url) => {
  if (typeof url !== "string") return false;
  return stripUrlQuery(url).endsWith(".pdf");
};

const isImageUrl = (url) => {
  if (typeof url !== "string") return false;
  return /\.(jpg|jpeg|png|webp|gif|bmp|svg|avif)$/.test(stripUrlQuery(url));
};

// ============================================================
// INLINE FILE ICON
// ============================================================

const PdfFileIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
  </svg>
);

// ============================================================
// INLINE MARKDOWN RENDERER
// ============================================================

const INLINE_REGEX =
  /(!\[[^\]]*\]\([^)]+\))|(\[[^\]]+\]\([^)]+\))|(\*\*[^*]+\*\*)|(https?:\/\/[^\s)]+)/g;

const renderInline = (text, keyPrefix) => {
  if (typeof text !== "string" || !text) return null;

  const parts = [];
  let lastIndex = 0;
  let match;
  let idx = 0;

  INLINE_REGEX.lastIndex = 0;

  while ((match = INLINE_REGEX.exec(text)) !== null) {
    const [full, imageMd, linkMd, boldMd, bareUrl] = match;
    const start = match.index;

    if (start > lastIndex) {
      parts.push(text.slice(lastIndex, start));
    }

    const key = `${keyPrefix}-i-${idx++}`;

    // ------------------------------------------------------
    // IMAGE MARKDOWN — render image OR PDF card
    // ------------------------------------------------------
    if (imageMd) {
      const m = imageMd.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);

      if (m) {
        const [, alt, url] = m;
        const isPdf = isPdfUrl(url);
        const isImg = isImageUrl(url);

        // Safety net: LLM used ![]() for a PDF or unknown URL
        // → render as a clean document card instead of a
        // broken <img> icon in the browser.
        if (isPdf || !isImg) {
          parts.push(
            <a
              key={key}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="my-2 inline-flex max-w-full items-center gap-2.5 rounded-xl border border-purple-100 bg-white px-3 py-2.5 text-xs font-semibold text-purple-700 shadow-sm transition hover:border-purple-200 hover:bg-purple-50 hover:text-purple-800"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
                <PdfFileIcon />
              </span>
              <span className="truncate">{alt || "Open document"}</span>
              <span className="ml-1 shrink-0 rounded-md bg-purple-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-purple-700">
                PDF
              </span>
            </a>,
          );
        } else {
          parts.push(
            <a
              key={key}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="my-2 inline-block max-w-full overflow-hidden rounded-xl border border-purple-100/70 bg-white shadow-sm transition-shadow hover:shadow-md"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={alt || "document"}
                loading="lazy"
                className="block max-h-72 w-auto max-w-full object-contain"
              />
            </a>,
          );
        }
      } else {
        parts.push(imageMd);
      }
    }
    // ------------------------------------------------------
    // LINK MARKDOWN — PDF card / embedded image / plain link
    // ------------------------------------------------------
    else if (linkMd) {
      const m = linkMd.match(/^\[([^\]]+)\]\(([^)]+)\)$/);

      if (m) {
        const [, label, url] = m;
        const isPdf = isPdfUrl(url);
        const isImg = isImageUrl(url);

        if (isPdf) {
          // Clickable PDF card with file icon
          parts.push(
            <a
              key={key}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="my-2 inline-flex max-w-full items-center gap-2.5 rounded-xl border border-purple-100 bg-white px-3 py-2.5 text-xs font-semibold text-purple-700 shadow-sm transition hover:border-purple-200 hover:bg-purple-50 hover:text-purple-800"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
                <PdfFileIcon />
              </span>
              <span className="truncate">{label}</span>
              <span className="ml-1 shrink-0 rounded-md bg-purple-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-purple-700">
                PDF
              </span>
            </a>,
          );
        } else if (isImg) {
          // LLM linked an image URL → embed it inline
          parts.push(
            <a
              key={key}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="my-2 inline-block max-w-full overflow-hidden rounded-xl border border-purple-100/70 bg-white shadow-sm transition-shadow hover:shadow-md"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={label}
                loading="lazy"
                className="block max-h-72 w-auto max-w-full object-contain"
              />
            </a>,
          );
        } else {
          // Regular external link
          parts.push(
            <a
              key={key}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all font-medium text-purple-600 underline decoration-purple-300 hover:text-purple-700 hover:decoration-purple-600"
            >
              {label}
            </a>,
          );
        }
      } else {
        parts.push(linkMd);
      }
    }
    // ------------------------------------------------------
    // BOLD
    // ------------------------------------------------------
    else if (boldMd) {
      parts.push(
        <strong key={key} className="font-bold text-slate-900">
          {boldMd.slice(2, -2)}
        </strong>,
      );
    }
    // ------------------------------------------------------
    // BARE URL
    // ------------------------------------------------------
    else if (bareUrl) {
      parts.push(
        <a
          key={key}
          href={bareUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all text-purple-600 underline decoration-purple-300 hover:decoration-purple-600 hover:text-purple-700"
        >
          {bareUrl}
        </a>,
      );
    } else {
      parts.push(full);
    }

    lastIndex = start + full.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length ? parts : text;
};

// ============================================================
// LINE-AWARE MARKDOWN BLOCK RENDERER
// ============================================================

const renderMarkdown = (content) => {
  if (typeof content !== "string" || !content.trim()) return null;

  const lines = content.split(/\r?\n/);
  const elements = [];

  let listBuffer = [];
  let paraBuffer = [];
  let key = 0;

  const flushList = () => {
    if (listBuffer.length === 0) return;

    const k = key++;

    elements.push(
      <ul
        key={`ul-${k}`}
        className="list-disc pl-5 space-y-1.5 text-slate-700"
      >
        {listBuffer.map((item, i) => (
          <li key={`li-${k}-${i}`} className="leading-relaxed">
            {renderInline(item, `li-${k}-${i}`)}
          </li>
        ))}
      </ul>,
    );

    listBuffer = [];
  };

  const flushPara = () => {
    if (paraBuffer.length === 0) return;

    const text = paraBuffer.join(" ").trim();

    if (text) {
      const k = key++;
      elements.push(
        <p key={`p-${k}`} className="leading-relaxed">
          {renderInline(text, `p-${k}`)}
        </p>,
      );
    }

    paraBuffer = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    // Blank line
    if (!trimmed) {
      flushList();
      flushPara();
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      flushList();
      flushPara();
      elements.push(
        <hr key={`hr-${key++}`} className="my-3 border-slate-200" />,
      );
      continue;
    }

    // Heading: ## xyz
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      flushList();
      flushPara();

      const level = headingMatch[1].length;
      const text = headingMatch[2].trim();

      const cls =
        level <= 2
          ? "text-sm font-extrabold text-slate-900 mt-4 mb-2"
          : "text-xs font-bold text-slate-800 mt-3 mb-1.5";

      const k = key++;
      elements.push(
        <p key={`h-${k}`} className={cls}>
          {renderInline(text, `h-${k}`)}
        </p>,
      );
      continue;
    }

    // Bullet: - xyz
    const bulletMatch = trimmed.match(/^[-*]\s+(.*)$/);
    if (bulletMatch) {
      flushPara();
      listBuffer.push(bulletMatch[1]);
      continue;
    }

    // Indented continuation of previous bullet (e.g. image on next line)
    if (listBuffer.length > 0 && /^\s{2,}/.test(rawLine)) {
      listBuffer[listBuffer.length - 1] += " " + trimmed;
      continue;
    }

    // Plain paragraph line
    flushList();
    paraBuffer.push(trimmed);
  }

  flushList();
  flushPara();

  return elements;
};

// ============================================================
// CHAT MESSAGES
// ============================================================

export default function ChatMessages({
  messages = [],
  currentUser = null,
  isLoading = false,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isLoading]);

  const getMessageId = (message, index) =>
    message._id || message.id || `${message.role}-${index}`;

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-6">
        {messages.length === 0 ? (
          <div className="flex min-h-[calc(100vh-280px)] items-center justify-center">
            <div className="max-w-md text-center px-4">
              <div className="relative mx-auto mb-6 group w-fit">
                <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-purple-500 to-indigo-500 opacity-30 blur-xl"></div>
                <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-xl shadow-purple-600/30">
                  <Sparkles size={28} className="animate-pulse" />
                </div>
              </div>

              <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-800 mb-2">
                What&apos;s on your mind,{" "}
                {currentUser?.name?.split(" ")[0] || "Explorer"}? ✨
              </h1>

              <p className="text-xs md:text-sm text-slate-500 font-medium leading-relaxed">
                Search through your indexed visual assets using natural
                language or upload new memories to your gallery.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {messages.map((message, index) => {
              const isUser =
                message.role === "user" || message.sender === "user";

              const results = Array.isArray(message.results)
                ? message.results
                : [];

              return (
                <div
                  key={getMessageId(message, index)}
                  className={`flex gap-3 md:gap-4 animate-in fade-in duration-300 ${
                    isUser ? "justify-end" : "justify-start"
                  }`}
                >
                  {!isUser && (
                    <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/25">
                      <Bot size={17} />
                    </div>
                  )}

                  <div
                    className={`
                      max-w-[90%] md:max-w-[78%]
                      ${
                        isUser
                          ? "rounded-2xl rounded-br-md bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-3 text-white shadow-md shadow-purple-600/20"
                          : "w-full"
                      }
                    `}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap text-xs leading-relaxed font-medium">
                        {message.content}
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {message.content && (
                          <div className="rounded-2xl rounded-bl-md bg-white/90 backdrop-blur-md px-4 py-3 shadow-sm border border-purple-100/60 text-xs text-slate-800 space-y-3">
                            {renderMarkdown(message.content)}
                          </div>
                        )}

                        {results.length > 0 && (
                          <div className="space-y-4">
                            {results.map((result, resultIndex) => (
                              <ImageResult
                                key={
                                  result._id ||
                                  result.media?._id ||
                                  `${getMessageId(
                                    message,
                                    index,
                                  )}-${resultIndex}`
                                }
                                result={result}
                                index={resultIndex}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white border border-purple-100 text-purple-700 shadow-sm font-bold text-xs">
                      <User size={16} />
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="flex gap-3 md:gap-4 animate-in fade-in">
                <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/25">
                  <Bot size={17} />
                </div>

                <div className="rounded-2xl rounded-bl-md bg-white/90 backdrop-blur-md px-5 py-4 shadow-sm border border-purple-100/60">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-purple-600 [animation-delay:-0.3s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-purple-600 [animation-delay:-0.15s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-purple-600" />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}