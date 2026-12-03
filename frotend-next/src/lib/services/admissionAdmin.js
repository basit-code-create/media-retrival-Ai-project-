import API from "../api";

// ============================================================
// GET ALL ADMISSION APPLICATIONS
// ============================================================

export const getAdmissionApplications = async () => {
  const response = await API.get("/admission/admin/applications");

  return response.data;
};

// ============================================================
// GET ONE APPLICATION
// ============================================================

export const getAdmissionApplication = async (dealId) => {
  const response = await API.get(`/admission/admin/applications/${dealId}`);

  return response.data;
};

// ============================================================
// UPDATE STATUS
// ============================================================

export const updateAdmissionStatus = async (dealId, status) => {
  const response = await API.patch(
    `/admission/admin/applications/${dealId}/status`,
    {
      status,
    },
  );

  return response.data;
};

// ============================================================
// DELETE / PERMANENTLY REMOVE APPLICATION
// ============================================================

export const deleteAdmissionApplication = async (dealId, contactId) => {
  const response = await API.delete(`/admission/admin/applications/${dealId}`, {
    data: {
      contactId,
    },
  });

  return response.data;
};
