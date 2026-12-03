import API from "../api";

/**
 * Upload an image
 * Backend:
 * POST /api/media
 */
export const uploadMediaApi = (file) => {
  const formData = new FormData();
  formData.append("image", file);

  return API.post("/media", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

/**
 * Search uploaded media using semantic/vector search
 * Backend:
 * POST /api/media/search
 */
export const searchMediaApi = (query) => {
  return API.post("/media/search", {
    query,
  });
};

/**
 * Get all media for gallery view
 * Backend:
 * GET /api/media
 */
export const getMediaApi = () => {
  return API.get("/media");
};

/**
 * Delete media by ID
 * Backend:
 * DELETE /api/media/:id
 */
export const deleteMediaApi = (id) => {
  return API.delete(`/media/${id}`);
};
