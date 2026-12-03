"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  X,
  Loader2,
  Trash2,
  Image as ImageIcon,
  Plus,
  ZoomIn,
  ExternalLink,
  Clock3,
} from "lucide-react";
import {
  uploadMediaApi,
  getMediaApi,
  deleteMediaApi,
} from "@/lib/services/media";

const PROCESSING_STATES = new Set(["pending", "processing"]);

export default function MediaGallery() {
  const [galleryImages, setGalleryImages] = useState([]);
  const [loadingGallery, setLoadingGallery] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  const galleryFileInputRef = useRef(null);
  const pollIntervalRef = useRef(null);
  const previousProcessingIdsRef = useRef(new Set());

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const getFriendlyError = (err, fallback) =>
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback;

  const fetchGallery = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setLoadingGallery(true);

      const response = await getMediaApi();
      const mediaList = response?.data?.media || response?.media || [];
      const nextMedia = Array.isArray(mediaList) ? mediaList : [];

      setGalleryImages(nextMedia);

      setPreviewImage((current) => {
        if (!current) return null;
        const currentId = current._id || current.id;
        return (
          nextMedia.find(
            (item) => String(item._id || item.id) === String(currentId),
          ) || null
        );
      });

      return nextMedia;
    } catch (err) {
      console.error("Failed to fetch gallery media:", err);
      return [];
    } finally {
      if (showLoader) setLoadingGallery(false);
    }
  }, []);

  useEffect(() => {
    fetchGallery(true);
  }, [fetchGallery]);

  useEffect(() => {
    const processingIds = new Set(
      galleryImages
        .filter((item) => PROCESSING_STATES.has(item.processingStatus))
        .map((item) => String(item._id || item.id)),
    );

    if (processingIds.size === 0) {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
      previousProcessingIdsRef.current = new Set();
      return undefined;
    }

    previousProcessingIdsRef.current = processingIds;

    if (!pollIntervalRef.current) {
      pollIntervalRef.current = setInterval(async () => {
        const updatedMedia = await fetchGallery(false);
        const updatedProcessingIds = new Set(
          updatedMedia
            .filter((item) => PROCESSING_STATES.has(item.processingStatus))
            .map((item) => String(item._id || item.id)),
        );

        const completedSomething = [...previousProcessingIdsRef.current].some(
          (id) => !updatedProcessingIds.has(id),
        );

        if (completedSomething) {
          window.dispatchEvent(new Event("chatUpdated"));
        }

        previousProcessingIdsRef.current = updatedProcessingIds;
      }, 2000);
    }

    return undefined;
  }, [galleryImages, fetchGallery]);

  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, []);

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

  const insertUploadedMedia = (uploadedMedia) => {
    const id = uploadedMedia?._id || uploadedMedia?.id;
    if (!id) return;

    setGalleryImages((prev) => [
      uploadedMedia,
      ...prev.filter((item) => String(item._id || item.id) !== String(id)),
    ]);
  };

  const handleUploadToGallery = async (file) => {
    if (!file || uploading) return;

    try {
      setError("");
      setSuccessMessage("");
      validateImage(file);
      setUploading(true);

      const response = await uploadMediaApi(file);
      const uploadedMedia = response?.data?.media || response?.media;
      if (!uploadedMedia) throw new Error("Media data was not returned.");

      insertUploadedMedia(uploadedMedia);
      await fetchGallery(false);

      setSuccessMessage(
        `"${file.name}" uploaded successfully. AI analysis is processing in the background.`,
      );
      setTimeout(() => setSuccessMessage(""), 5000);
      window.dispatchEvent(new Event("chatUpdated"));
    } catch (err) {
      console.error("Gallery upload failed:", err);
      setError(
        getFriendlyError(err, "Gallery upload failed. Please try again."),
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteMedia = async (id) => {
    if (!id || deletingId) return;

    try {
      setDeletingId(id);
      await deleteMediaApi(id);

      setGalleryImages((prev) =>
        prev.filter((item) => String(item._id || item.id) !== String(id)),
      );

      setPreviewImage((current) => {
        if (!current) return null;
        return String(current._id || current.id) === String(id)
          ? null
          : current;
      });

      setSuccessMessage("Image deleted successfully.");
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      console.error("Failed to delete media:", err);
      setError(getFriendlyError(err, "Failed to delete image."));
    } finally {
      setDeletingId(null);
    }
  };

  const hasProcessingMedia = galleryImages.some((item) =>
    PROCESSING_STATES.has(item.processingStatus),
  );

  return (
    <div className="flex h-full w-full overflow-hidden flex-col bg-transparent">
      {/* Top Banners */}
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

      {/* Ultra-Smooth Hardware-Accelerated Scrolling Container */}
      <div
        className="flex-1 overflow-y-auto min-h-0 overscroll-contain p-6 bg-slate-50/50 flex flex-col transform-gpu"
        style={{
          WebkitOverflowScrolling: "touch",
          willChange: "scroll-position",
        }}
      >
        <input
          ref={galleryFileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleUploadToGallery(file);
            e.target.value = "";
          }}
          className="hidden"
        />

        <div className="flex items-center justify-between mb-6 shrink-0">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Media Gallery</h3>
            <p className="text-xs text-slate-500">
              Uploaded media and AI-generated knowledge. ({galleryImages.length}
              )
            </p>
          </div>

          <button
            onClick={() => galleryFileInputRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-purple-600/25 hover:opacity-95 transition active:scale-95 disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Plus size={15} />
            )}
            Upload to Gallery
          </button>
        </div>

        {hasProcessingMedia && (
          <div className="mb-5 rounded-xl border border-purple-100 bg-purple-50/80 px-4 py-3 flex items-center gap-3 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-purple-600">
              <Loader2 size={15} className="animate-spin" />
            </div>
            <div>
              <p className="text-xs font-semibold text-purple-800">
                AI analysis in progress
              </p>
              <p className="text-[10px] text-purple-600">
                The gallery will update automatically when analysis finishes.
              </p>
            </div>
          </div>
        )}

        {loadingGallery ? (
          <div className="flex flex-1 items-center justify-center min-h-[200px]">
            <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
          </div>
        ) : galleryImages.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 text-slate-400 text-xs gap-2 min-h-[200px]">
            <ImageIcon size={36} className="text-slate-300" />
            <p>No images found in your gallery.</p>
            <p className="text-[10px]">
              Click "Upload to Gallery" above to add your first image.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pb-4">
            {galleryImages.map((img) => {
              const imgId = img._id || img.id;
              const isProcessing = PROCESSING_STATES.has(img.processingStatus);
              const isFailed = img.processingStatus === "failed";
              const summary = img.aiSummary || img.description || "";

              return (
                <div
                  key={imgId}
                  onClick={() => setPreviewImage(img)}
                  style={{
                    contentVisibility: "auto",
                    containIntrinsicSize: "auto 240px",
                  }}
                  className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col group relative cursor-pointer transform-gpu"
                >
                  <div className="h-40 w-full bg-slate-100 relative overflow-hidden">
                    <img
                      src={img.cloudinaryUrl}
                      alt={img.originalName || "Uploaded media"}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 transform-gpu"
                    />

                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                      <div className="bg-white/90 text-purple-700 p-2 rounded-xl shadow-md">
                        <ZoomIn size={16} />
                      </div>
                    </div>

                    {isProcessing && (
                      <div className="absolute top-2 left-2 flex items-center gap-1.5 rounded-lg bg-black/60 backdrop-blur-sm px-2 py-1 text-white">
                        <Loader2 size={11} className="animate-spin" />
                        <span className="text-[9px] font-semibold">
                          AI processing
                        </span>
                      </div>
                    )}

                    {isFailed && (
                      <div className="absolute top-2 left-2 flex items-center gap-1.5 rounded-lg bg-red-600/80 backdrop-blur-sm px-2 py-1 text-white">
                        <AlertCircle size={11} />
                        <span className="text-[9px] font-semibold">
                          AI failed
                        </span>
                      </div>
                    )}

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteMedia(imgId);
                      }}
                      disabled={deletingId === imgId}
                      className="absolute top-2 right-2 bg-red-600/85 hover:bg-red-600 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm z-10"
                      title="Delete image"
                    >
                      {deletingId === imgId ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Trash2 size={13} />
                      )}
                    </button>
                  </div>

                  <div className="p-3 flex flex-col gap-1.5 flex-1 justify-between">
                    <p
                      className="text-xs font-semibold text-slate-800 truncate"
                      title={img.originalName}
                    >
                      {img.originalName}
                    </p>

                    {summary && (
                      <p className="text-[10px] text-slate-500 line-clamp-3 leading-relaxed">
                        {summary}
                      </p>
                    )}

                    {isProcessing && !summary && (
                      <div className="flex items-center gap-1.5 text-[10px] text-purple-500">
                        <Clock3 size={11} />
                        <span>AI is reading this media...</span>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1 mt-1">
                      {img.tags?.slice(0, 4).map((tag, idx) => {
                        const formattedTag = tag.startsWith("#")
                          ? tag
                          : `#${tag}`;
                        return (
                          <span
                            key={idx}
                            className="bg-purple-50 text-purple-600 text-[9px] px-1.5 py-0.5 rounded-md font-medium"
                          >
                            {formattedTag}
                          </span>
                        );
                      })}
                    </div>

                    {img.processingStatus === "completed" && (
                      <div className="flex items-center gap-1 mt-1 text-[9px] text-emerald-600 font-semibold">
                        <CheckCircle2 size={10} /> AI analysis ready
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-5xl w-full max-h-[92vh] bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate">
                  {previewImage.originalName}
                </p>
                {previewImage.processingStatus && (
                  <p className="text-[9px] text-slate-400 mt-0.5">
                    Status: {previewImage.processingStatus}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={previewImage.cloudinaryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-xl text-slate-500 hover:bg-purple-50 hover:text-purple-600 transition"
                  title="Open original"
                >
                  <ExternalLink size={16} />
                </a>
                <button
                  onClick={() => setPreviewImage(null)}
                  className="p-2 rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-950 flex items-center justify-center overflow-hidden p-4 max-h-[58vh]">
              <img
                src={previewImage.cloudinaryUrl}
                alt={previewImage.originalName}
                className="max-h-full max-w-full object-contain rounded-xl"
              />
            </div>

            <div className="px-6 py-4 bg-white border-t border-slate-100 flex flex-col gap-3 max-h-[32vh] overflow-y-auto overscroll-contain">
              {(previewImage.aiSummary || previewImage.description) && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-purple-600 mb-1">
                    AI Summary
                  </p>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">
                    {previewImage.aiSummary || previewImage.description}
                  </p>
                </div>
              )}

              {previewImage.extractedText && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-purple-600 mb-1">
                    Extracted Text
                  </p>
                  <p className="text-[11px] text-slate-500 leading-relaxed whitespace-pre-wrap">
                    {previewImage.extractedText}
                  </p>
                </div>
              )}

              {previewImage.aiDetails?.documentType && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-purple-600 mb-1">
                    Type
                  </p>
                  <span className="inline-flex bg-slate-100 text-slate-600 text-[10px] px-2 py-1 rounded-lg font-medium">
                    {previewImage.aiDetails.documentType}
                  </span>
                </div>
              )}

              {previewImage.aiDetails?.skills?.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-purple-600 mb-1">
                    Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {previewImage.aiDetails.skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="bg-purple-50 text-purple-600 text-[10px] px-2 py-1 rounded-lg font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {previewImage.aiDetails?.technologies?.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-purple-600 mb-1">
                    Technologies
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {previewImage.aiDetails.technologies.map(
                      (technology, idx) => (
                        <span
                          key={idx}
                          className="bg-indigo-50 text-indigo-600 text-[10px] px-2 py-1 rounded-lg font-medium"
                        >
                          {technology}
                        </span>
                      ),
                    )}
                  </div>
                </div>
              )}

              {previewImage.aiDetails?.keyFacts?.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-purple-600 mb-1">
                    Key Facts
                  </p>
                  <div className="space-y-1">
                    {previewImage.aiDetails.keyFacts
                      .slice(0, 10)
                      .map((fact, idx) => (
                        <p
                          key={idx}
                          className="text-[10px] text-slate-500 leading-relaxed"
                        >
                          • {fact}
                        </p>
                      ))}
                  </div>
                </div>
              )}

              {previewImage.tags?.length > 0 && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-purple-600 mb-1">
                    Tags
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {previewImage.tags.map((tag, idx) => {
                      const formattedTag = tag.startsWith("#")
                        ? tag
                        : `#${tag}`;
                      return (
                        <span
                          key={idx}
                          className="bg-purple-50 text-purple-600 text-[10px] px-2 py-0.5 rounded-lg font-semibold"
                        >
                          {formattedTag}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {PROCESSING_STATES.has(previewImage.processingStatus) && (
                <div className="flex items-center gap-2 rounded-xl bg-purple-50 px-3 py-2">
                  <Loader2 size={13} className="animate-spin text-purple-600" />
                  <p className="text-[10px] text-purple-700 font-medium">
                    AI is still analyzing this media. The information will
                    update automatically.
                  </p>
                </div>
              )}

              {previewImage.processingStatus === "failed" && (
                <div className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2">
                  <AlertCircle size={13} className="text-red-500" />
                  <p className="text-[10px] text-red-600 font-medium">
                    AI analysis failed:{" "}
                    {previewImage.processingError ||
                      "Unknown processing error."}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
