import API from "../api";

// ============================================================
// PUBLIC ADMISSION FORM
// ============================================================

export const submitAdmissionForm =
  async (formData) => {
    const response = await API.post("/admission/submit", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return response.data;
  };