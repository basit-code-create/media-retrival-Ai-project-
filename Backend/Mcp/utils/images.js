import { log } from "./log.js";

// ============================================================
// THUMBNAIL URL
// ============================================================
//
// Cloudinary transformations URL mein add kar sakte hain.
// Full image base64 mein ~500KB hoti hai. 400px wide + 50%
// quality = ~30KB — Claude Desktop ke limits mein comfortably
// fit hoti hai.
//
// Input:  .../image/upload/v123/file.jpg
// Output: .../image/upload/w_400,q_50,f_auto/v123/file.jpg

const toThumbnailUrl = (url) => {
  if (!url || typeof url !== "string") return url;

  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) {
    return url;
  }

  // Transformation already applied — leave it alone
  if (/\/upload\/w_\d+/.test(url)) return url;

  return url.replace("/upload/", "/upload/w_400,q_50,f_auto/");
};

// ============================================================
// FETCH IMAGE AS BASE64
// ============================================================
//
// MCP supports `image` content blocks (base64). We download the
// THUMBNAIL (not the full-resolution image) to keep the response
// small enough for Claude Desktop.

const fetchImageAsBase64 = async (url) => {
  try {
    if (!url || typeof url !== "string") return null;

    const thumbnailUrl = toThumbnailUrl(url);
    const response = await fetch(thumbnailUrl);

    if (!response.ok) {
      log(`Image fetch failed (${response.status}) for ${url}`);
      return null;
    }

    const contentType = response.headers.get("content-type") || "";
    const mimeType = contentType.split(";")[0].trim().toLowerCase();

    // Only render actual images — skip PDFs, videos, etc.
    if (!mimeType.startsWith("image/")) {
      return null;
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Tighter limit — thumbnails should be < 500KB.
    if (buffer.length > 500 * 1024) {
      log(`Thumbnail still large (${buffer.length} bytes) — skipping ${url}`);
      return null;
    }

    return {
      data: buffer.toString("base64"),
      mimeType,
    };
  } catch (err) {
    log(`fetchImageAsBase64 error: ${err.message}`);
    return null;
  }
};

// ============================================================
// MEDIA RESULT — text + rendered image previews
// ============================================================
//
// Returns a text summary PLUS base64 image blocks.
// Images are fetched in parallel to keep total latency low.

export const mediaResult = async ({
  text,
  mediaItems,
  maxImages = 3,
}) => {
  const content = [];

  if (text) {
    content.push({ type: "text", text });
  }

  const items = Array.isArray(mediaItems) ? mediaItems : [];
  const toRender = items.slice(0, maxImages);

  const fetched = await Promise.all(
    toRender.map(async (item) => {
      const url = item?.cloudinaryUrl;
      if (!url) return null;

      const img = await fetchImageAsBase64(url);
      if (!img) return null;

      return {
        ...img,
        name: item.originalName || "",
      };
    }),
  );

  for (const img of fetched) {
    if (!img) continue;

    content.push({
      type: "image",
      data: img.data,
      mimeType: img.mimeType,
    });
  }

  return { content };
};