"use client";

import { useState } from "react";
import {
  ExternalLink,
  Image as ImageIcon,
  X,
  ZoomIn,
  Sparkles,
  Maximize2,
} from "lucide-react";

export default function ImageResult({ result, index = 0 }) {
  const [isOpen, setIsOpen] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  if (!result) return null;

  // =========================================================
  // IMAGE DATA
  // =========================================================

  const imageUrl =
    result.cloudinaryUrl ||
    result.url ||
    result.imageUrl ||
    result.media?.cloudinaryUrl ||
    result.media?.url;

  const originalName =
    result.originalName || result.media?.originalName || `Image ${index + 1}`;

  const description = result.description || result.media?.description || "";

  const rawTags = result.tags || result.media?.tags || [];

  const tags = Array.isArray(rawTags) ? rawTags : [];

  const width = result.width || result.media?.width;

  const height = result.height || result.media?.height;

  // =========================================================
  // SCORE
  // =========================================================

  const score =
    typeof result.finalScore === "number"
      ? result.finalScore
      : typeof result.groqRelevance === "number"
        ? result.groqRelevance
        : typeof result.clipScore === "number"
          ? result.clipScore
          : typeof result.score === "number"
            ? result.score
            : null;

  const normalizedScore =
    score !== null ? Math.max(0, Math.min(1, score)) : null;

  const scorePercentage =
    normalizedScore !== null ? Math.round(normalizedScore * 100) : null;

  // =========================================================
  // NO IMAGE URL
  // =========================================================

  if (!imageUrl) {
    return (
      <div className="rounded-3xl border border-rose-200/70 bg-white/70 p-5 shadow-sm backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
            <ImageIcon size={18} />
          </div>

          <div>
            <p className="text-sm font-bold text-slate-800">
              Image unavailable
            </p>

            <p className="mt-0.5 text-xs text-slate-500">
              The image URL was not returned by the server.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // IMAGE ERROR
  // =========================================================

  if (imageError) {
    return (
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white/70 shadow-sm backdrop-blur-xl">
        <div className="flex min-h-[240px] flex-col items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 p-6 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-purple-600">
            <ImageIcon size={20} />
          </div>

          <p className="text-sm font-bold text-slate-800">
            Unable to load image
          </p>

          <p className="mt-1 max-w-sm text-xs text-slate-500">
            Please check the Cloudinary image URL.
          </p>
        </div>

        <div className="border-t border-purple-100/60 bg-white/70 px-4 py-3">
          <p className="truncate text-xs font-semibold text-slate-700">
            {originalName}
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* =====================================================
          MAIN RESULT CARD
      ====================================================== */}

      <article
        className="
          group relative overflow-hidden
          rounded-[28px]
          border border-white/80
          bg-white/65
          backdrop-blur-2xl
          shadow-[0_12px_40px_rgba(110,80,160,0.08)]
          transition-all duration-300
          hover:-translate-y-1
          hover:border-purple-200/80
          hover:shadow-[0_20px_55px_rgba(110,80,160,0.14)]
        "
      >
        {/* Soft decorative glow */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-purple-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 h-40 w-40 rounded-full bg-indigo-400/10 blur-3xl" />

        {/* ===================================================
            TOP BAR
        ==================================================== */}

        <div className="relative flex items-center justify-between border-b border-purple-100/50 bg-white/45 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/20">
              <Sparkles size={16} />
            </div>

            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-purple-500">
                AI Match
              </p>

              <p className="truncate text-xs font-bold text-slate-800">
                Result {index + 1}
              </p>
            </div>
          </div>

          {scorePercentage !== null && (
            <div
              className="
                flex shrink-0 items-center gap-1.5
                rounded-full
                border border-purple-200/70
                bg-purple-50/80
                px-2.5 py-1.5
                shadow-sm
              "
            >
              <span className="h-1.5 w-1.5 rounded-full bg-purple-500 animate-pulse" />

              <span className="text-[10px] font-extrabold text-purple-700">
                {scorePercentage}% match
              </span>
            </div>
          )}
        </div>

        {/* ===================================================
            IMAGE
        ==================================================== */}

        <div className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-white to-purple-50/40">
          {/* Loading placeholder */}
          {!imageLoaded && (
            <div className="absolute inset-0 z-10 flex min-h-[260px] animate-pulse items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50">
              <div className="flex flex-col items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/80 text-purple-400 shadow-sm">
                  <ImageIcon size={20} />
                </div>

                <span className="text-xs font-medium text-slate-400">
                  Loading image...
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="block w-full cursor-zoom-in text-left"
            aria-label={`View ${originalName}`}
          >
            <div className="relative flex min-h-[260px] items-center justify-center p-2 sm:min-h-[320px] sm:p-3">
              <img
                src={imageUrl}
                alt={originalName}
                onLoad={() => setImageLoaded(true)}
                onError={() => {
                  setImageLoaded(true);
                  setImageError(true);
                }}
                loading="lazy"
                className="
                  max-h-[460px]
                  w-full
                  rounded-2xl
                  object-contain
                  transition-all duration-500
                  group-hover:scale-[1.015]
                "
              />

              {/* Hover overlay */}
              <div
                className="
                  pointer-events-none absolute inset-0
                  flex items-center justify-center
                  rounded-2xl
                  bg-slate-950/20
                  opacity-0
                  transition-opacity duration-300
                  group-hover:opacity-100
                "
              >
                <div className="flex items-center gap-2 rounded-2xl border border-white/50 bg-white/90 px-4 py-3 text-purple-700 shadow-xl backdrop-blur-md">
                  <ZoomIn size={17} />

                  <span className="text-xs font-bold">View image</span>
                </div>
              </div>
            </div>
          </button>

          {/* Image number */}
          <div className="absolute bottom-4 left-4 rounded-xl border border-white/50 bg-slate-900/65 px-2.5 py-1.5 text-[9px] font-bold text-white shadow-lg backdrop-blur-md">
            #{index + 1}
          </div>

          {/* Open original */}
          <a
            href={imageUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(event) => event.stopPropagation()}
            aria-label="Open original image"
            className="
              absolute right-4 top-4
              flex h-9 w-9 items-center justify-center
              rounded-xl
              border border-white/30
              bg-slate-900/65
              text-white
              opacity-0
              shadow-lg
              backdrop-blur-md
              transition-all duration-300
              group-hover:opacity-100
              hover:bg-purple-600
            "
          >
            <ExternalLink size={15} />
          </a>
        </div>

        {/* ===================================================
            INFORMATION
        ==================================================== */}

        <div className="relative border-t border-purple-100/50 bg-white/55 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            {/* Icon */}
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-50 to-indigo-50 text-purple-600 ring-1 ring-purple-100">
              <ImageIcon size={17} />
            </div>

            {/* Name + dimension */}
            <div className="min-w-0 flex-1">
              <h3
                className="truncate text-sm font-bold text-slate-800"
                title={originalName}
              >
                {originalName}
              </h3>

              {width && height ? (
                <p className="mt-1 text-[10px] font-medium text-slate-400">
                  {width} × {height} px
                </p>
              ) : (
                <p className="mt-1 text-[10px] font-medium text-slate-400">
                  Uploaded media
                </p>
              )}
            </div>
          </div>

          {/* Description */}
          {description && (
            <div className="mt-4 rounded-2xl border border-purple-100/50 bg-purple-50/35 p-3.5">
              <div className="mb-1.5 flex items-center gap-1.5">
                <Sparkles size={12} className="text-purple-500" />

                <span className="text-[9px] font-bold uppercase tracking-wider text-purple-500">
                  AI Description
                </span>
              </div>

              <p className="text-xs font-medium leading-5 text-slate-600">
                {description}
              </p>
            </div>
          )}

          {/* Tags */}
          {tags.length > 0 && (
            <div className="mt-3">
              <div className="mb-2 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                Detected Tags
              </div>

              <div className="flex flex-wrap gap-1.5">
                {tags.slice(0, 8).map((tag, tagIndex) => {
                  const tagText =
                    typeof tag === "string"
                      ? tag
                      : tag?.name || tag?.label || String(tag);

                  return (
                    <span
                      key={`${tagText}-${tagIndex}`}
                      className="
                        rounded-lg
                        border border-purple-100/70
                        bg-white/80
                        px-2
                        py-1
                        text-[9px]
                        font-semibold
                        text-purple-600
                        shadow-sm
                        transition
                        hover:border-purple-200
                        hover:bg-purple-50
                      "
                    >
                      #{tagText}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom action */}
          <div className="mt-4 flex items-center justify-between border-t border-purple-100/50 pt-3">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />

              <span className="text-[9px] font-semibold text-slate-500">
                Search result
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="
                flex items-center gap-1.5
                rounded-xl
                bg-purple-50
                px-3
                py-2
                text-[9px]
                font-bold
                text-purple-600
                transition
                hover:bg-purple-100
              "
            >
              <Maximize2 size={12} />
              View
            </button>
          </div>
        </div>
      </article>

      {/* =====================================================
          FULLSCREEN LIGHTBOX
      ====================================================== */}

      {isOpen && (
        <div
          className="
            fixed inset-0 z-[100]
            flex items-center justify-center
            bg-slate-950/85
            p-3
            backdrop-blur-md
            sm:p-5
          "
          onClick={() => setIsOpen(false)}
        >
          <div
            className="
              flex
              h-[94vh]
              w-full
              max-w-6xl
              flex-col
              overflow-hidden
              rounded-[28px]
              border border-white/20
              bg-white
              shadow-2xl
            "
            onClick={(event) => event.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between gap-3 border-b border-purple-100 bg-gradient-to-r from-white via-purple-50/50 to-indigo-50/50 px-4 py-3 sm:px-6 sm:py-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-md">
                  <ImageIcon size={15} />
                </div>

                <div className="min-w-0">
                  <p
                    className="truncate text-xs font-bold text-slate-800 sm:text-sm"
                    title={originalName}
                  >
                    {originalName}
                  </p>

                  <p className="text-[9px] font-medium text-slate-400">
                    AI Media Retrieval
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {scorePercentage !== null && (
                  <span className="hidden rounded-full border border-purple-200 bg-purple-50 px-3 py-1.5 text-[10px] font-bold text-purple-700 sm:block">
                    {scorePercentage}% match
                  </span>
                )}

                <a
                  href={imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="
                    flex h-9 w-9
                    items-center justify-center
                    rounded-xl
                    text-slate-500
                    transition
                    hover:bg-purple-50
                    hover:text-purple-600
                  "
                  title="Open original"
                >
                  <ExternalLink size={15} />
                </a>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="
                    flex h-9 w-9
                    items-center justify-center
                    rounded-xl
                    text-slate-500
                    transition
                    hover:bg-rose-50
                    hover:text-rose-600
                  "
                  aria-label="Close image"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            {/* Modal image */}
            <div className="flex min-h-0 flex-1 items-center justify-center bg-slate-950 p-3 sm:p-6">
              <img
                src={imageUrl}
                alt={originalName}
                className="
                  max-h-full
                  max-w-full
                  rounded-2xl
                  object-contain
                "
              />
            </div>

            {/* Modal footer */}
            {(description || tags.length > 0) && (
              <div className="max-h-[190px] overflow-y-auto border-t border-purple-100 bg-white px-4 py-4 sm:px-6">
                {description && (
                  <div>
                    <div className="mb-1.5 flex items-center gap-1.5">
                      <Sparkles size={12} className="text-purple-500" />

                      <span className="text-[9px] font-bold uppercase tracking-wider text-purple-500">
                        AI Description
                      </span>
                    </div>

                    <p className="text-xs font-medium leading-5 text-slate-600">
                      {description}
                    </p>
                  </div>
                )}

                {tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {tags.map((tag, tagIndex) => {
                      const tagText =
                        typeof tag === "string"
                          ? tag
                          : tag?.name || tag?.label || String(tag);

                      return (
                        <span
                          key={`${tagText}-modal-${tagIndex}`}
                          className="rounded-lg border border-purple-100 bg-purple-50 px-2.5 py-1 text-[9px] font-semibold text-purple-600"
                        >
                          #{tagText}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
