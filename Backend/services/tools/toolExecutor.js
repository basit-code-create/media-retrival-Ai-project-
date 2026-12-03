import {
  searchUserDocuments,
  listUserMedia,
  findExactMedia,
} from "../documentSearchService.js";

import {
  checkAndAutoApplyAdmission,
  previewAdmissionApplication,
} from "../admissionAutoApplyService.js";

import { getHubSpotContact } from "../hubspotService.js";

import { getAllAdmissionApplications } from "./admissionAdminTool.js";

// ============================================================
// SAFE HELPERS
// ============================================================

const safeString = (value) => {
  return typeof value === "string" ? value.trim() : "";
};

const normalizeLimit = (value) => {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return 5;
  }

  return Math.max(1, Math.min(5, Math.floor(number)));
};

// ============================================================
// SEARCH DOCUMENTS
// ============================================================

const searchDocuments = async ({ query, limit = 5, userId }) => {
  const cleanQuery = safeString(query);

  if (!cleanQuery) {
    return {
      success: false,
      error: "missing_parameter",
      message:
        "A search query is required — ask the user what they're looking for.",
    };
  }

  if (!userId) {
    return {
      success: false,
      error: "missing_context",
      message: "Authenticated user context is missing.",
    };
  }

  try {
    const results = await searchUserDocuments({
      query: cleanQuery,
      userId,
      limit: normalizeLimit(limit),
    });

    return {
      success: true,

      query: cleanQuery,

      count: Array.isArray(results) ? results.length : 0,

      results: Array.isArray(results)
        ? results.map((item) => ({
            id: item.id || "",
            originalName: item.originalName || "",
            mimeType: item.mimeType || "",
            mediaType: item.mediaType || "",
            cloudinaryUrl: item.cloudinaryUrl || "",
            aiSummary: item.aiSummary || item.description || "",
            extractedText: item.extractedText || "",
            tags: Array.isArray(item.tags) ? item.tags : [],
            aiDetails: item.aiDetails || {},
            imageScore:
              typeof item.imageScore === "number" ? item.imageScore : null,
            contentScore:
              typeof item.contentScore === "number" ? item.contentScore : null,
            hybridScore:
              typeof item.hybridScore === "number" ? item.hybridScore : null,
            createdAt: item.createdAt || null,
          }))
        : [],
    };
  } catch (error) {
    console.error("[search_documents Error]", error);

    return {
      success: false,
      error: "lookup_failed",
      message: error?.message || "Document search failed.",
    };
  }
};

// ============================================================
// LIST ALL MEDIA
// ============================================================

const listAllMedia = async ({ limit = 20, userId }) => {
  if (!userId) {
    return {
      success: false,
      error: "missing_context",
      message: "Authenticated user context is missing.",
    };
  }

  try {
    const results = await listUserMedia({
      userId,
      limit,
    });

    return {
      success: true,
      count: results.length,
      results,
    };
  } catch (error) {
    console.error("[list_all_media Error]", error);

    return {
      success: false,
      error: "lookup_failed",
      message: error?.message || "Could not list media right now.",
    };
  }
};

// ============================================================
// ADMISSION REQUIREMENTS (READ-ONLY)
// ============================================================

const getAdmissionRequirementsTool = async () => {
  return {
    success: true,

    requiredFields: [
      {
        name: "name",
        description: "Full name, 3 to 100 characters.",
      },
      {
        name: "email",
        description: "A valid email address.",
      },
      {
        name: "message",
        description:
          "A 3 to 4 line self-introduction, up to 500 characters.",
      },
    ],

    requiredDocuments: [
      {
        type: "cnic",
        accepts: "PDF or JPG/PNG, max 10MB.",
      },
      {
        type: "matric",
        accepts: "PDF or JPG/PNG, max 10MB.",
      },
      {
        type: "fsc",
        accepts: "PDF or JPG/PNG, max 10MB.",
      },
    ],

    submitVia:
      "Either the admission form at /admission, or by chatting: say 'apply for admission' and I will prepare a preview, then you confirm to submit. Files must first be uploaded to your Media Gallery.",
  };
};

// ============================================================
// FIND HUBSPOT CONTACT BY EMAIL
// ============================================================

const findHubSpotContactByEmail = async (email) => {
  const cleanEmail = safeString(email);

  if (!cleanEmail) {
    throw new Error("A valid email address is required.");
  }

  if (!process.env.HUBSPOT_ACCESS_TOKEN) {
    throw new Error("HUBSPOT_ACCESS_TOKEN is not configured.");
  }

  const response = await fetch(
    "https://api.hubapi.com/crm/v3/objects/contacts/search",
    {
      method: "POST",

      headers: {
        Authorization: `Bearer ${process.env.HUBSPOT_ACCESS_TOKEN}`,

        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        filterGroups: [
          {
            filters: [
              {
                propertyName: "email",
                operator: "EQ",
                value: cleanEmail,
              },
            ],
          },
        ],

        properties: [
          "firstname",
          "lastname",
          "email",
          "ai_score",
          "ai_summary",
          "cnic_url",
          "matric_result_url",
          "fsc_result_url",
          "createdate",
        ],

        limit: 1,
      }),
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data?.message ||
        `HubSpot search failed with status ${response.status}.`,
    );
  }

  return data?.results?.[0] || null;
};

// ============================================================
// GET HUBSPOT CONTACT
// ============================================================

const getHubSpotContactTool = async ({ contactId, email }) => {
  const cleanContactId = safeString(contactId);
  const cleanEmail = safeString(email);

  if (!cleanContactId && !cleanEmail) {
    return {
      success: false,
      error: "missing_parameter",
      message: "Either contactId or email is required.",
    };
  }

  try {
    // --------------------------------------------------------
    // CONTACT ID
    // --------------------------------------------------------

    if (cleanContactId) {
      const contact = await getHubSpotContact(cleanContactId);

      return {
        success: true,
        found: Boolean(contact),
        contact: contact || null,
      };
    }

    // --------------------------------------------------------
    // EMAIL
    // --------------------------------------------------------

    const contact = await findHubSpotContactByEmail(cleanEmail);

    if (!contact) {
      return {
        success: true,
        found: false,
        message: "No HubSpot contact was found.",
      };
    }

    return {
      success: true,
      found: true,
      contact: {
        id: contact.id,
        properties: contact.properties || {},
        createdAt: contact.createdAt || null,
        updatedAt: contact.updatedAt || null,
      },
    };
  } catch (error) {
    console.error("[get_hubspot_contact Error]", error);

    return {
      success: false,
      error: "lookup_failed",
      message:
        error?.message || "Could not retrieve the HubSpot contact.",
    };
  }
};

// ============================================================
// SUPER ADMIN APPLICATION TOOL
// ============================================================

const getAllAdmissionApplicationsTool = async ({
  status = "all",
  limit = 4,
  search = "",
  after = "",
  includeDocuments = false,
  superAdminMode = false,
}) => {
  if (!superAdminMode) {
    return {
      success: false,
      mode: "normal",
      error: "Super Admin Mode is not active.",
    };
  }

  // In Super Admin Mode we ALWAYS include document URLs.
  const resolvedIncludeDocuments = true;

  const cleanAfter =
    after !== null && after !== undefined && after !== ""
      ? String(after).trim()
      : undefined;

  try {
    return await getAllAdmissionApplications({
      status,
      limit,
      search,
      after: cleanAfter,
      includeDocuments: resolvedIncludeDocuments,
    });
  } catch (error) {
    console.error("[Super Admin Tool Error]", error);

    return {
      success: false,
      error: "upstream_error",
      message: "Could not reach HubSpot right now. Try again shortly.",
    };
  }
};

// ============================================================
// GET SPECIFIC PHOTO (strict single-item lookup)
// ============================================================

const getSpecificPhoto = async ({ name, tag, id, userId }) => {
  if (!userId) {
    return {
      success: false,
      error: "missing_context",
      message: "Authenticated user context is missing.",
    };
  }

  if (!name && !tag && !id) {
    return {
      success: false,
      error: "missing_parameter",
      message:
        "Provide a name, tag, or ID to identify the specific item.",
    };
  }

  try {
    const item = await findExactMedia({ userId, name, tag, id });

    if (!item) {
      return {
        success: true,
        found: false,
        message: "The requested photo is not available.",
      };
    }

    return {
      success: true,
      found: true,
      result: {
        id: item._id.toString(),
        originalName: item.originalName || "",
        cloudinaryUrl: item.cloudinaryUrl || "",
        aiSummary: item.aiSummary || item.description || "",
        tags: item.tags || [],
      },
    };
  } catch (error) {
    console.error("[get_specific_photo Error]", error);
    return {
      success: false,
      error: "lookup_failed",
      message: error?.message,
    };
  }
};

// ============================================================
// PREVIEW ADMISSION APPLICATION (read-only, no HubSpot write)
// ============================================================

const previewApplication = async ({
  userId,
  name,
  email,
  introduction,
}) => {
  return previewAdmissionApplication({
    userId,
    name,
    email,
    introduction,
  });
};

// ============================================================
// APPLY SELF (actual HubSpot submit)
// ============================================================

const applySelf = async ({
  userId,
  name,
  email,
  introduction,
}) => {
  return checkAndAutoApplyAdmission({
    userId,
    name,
    email,
    introduction,
  });
};

// ============================================================
// TOOL REGISTRY
// ============================================================

const TOOL_REGISTRY = {
  search_documents: searchDocuments,

  list_all_media: listAllMedia,

  get_admission_requirements: getAdmissionRequirementsTool,

  get_hubspot_contact: getHubSpotContactTool,

  get_all_admission_applications: getAllAdmissionApplicationsTool,

  preview_admission_application: previewApplication,

  apply_self: applySelf,

  get_specific_photo: getSpecificPhoto,
};

// ============================================================
// EXECUTE TOOL
// ============================================================

export const executeAgentTool = async ({
  toolCall,
  userId,
  superAdminMode = false,
  seenCalls = null,
}) => {
  if (!toolCall) {
    throw new Error("Tool call is required.");
  }

  const functionName = toolCall?.function?.name;

  if (!functionName) {
    throw new Error("Tool function name is missing.");
  }

  const toolFunction = TOOL_REGISTRY[functionName];

  if (!toolFunction) {
    throw new Error(`Unknown agent tool: ${functionName}`);
  }

  let argumentsObject = {};

  try {
    argumentsObject = toolCall?.function?.arguments
      ? JSON.parse(toolCall.function.arguments)
      : {};
  } catch {
    throw new Error(
      `Invalid arguments for tool "${functionName}".`,
    );
  }

  // --------------------------------------------------------
  // REPEAT-CALL GUARD
  // --------------------------------------------------------

  if (seenCalls) {
    const callSignature = `${functionName}:${JSON.stringify(
      argumentsObject,
    )}`;

    if (seenCalls.has(callSignature)) {
      return {
        success: false,
        error: "repeated_call",
        message:
          "This exact tool call was already attempted this turn. Ask the user for clarification instead of retrying.",
      };
    }

    seenCalls.add(callSignature);
  }

  // --------------------------------------------------------
  // SUPER ADMIN SECURITY GATE
  // --------------------------------------------------------

  if (
    functionName === "get_all_admission_applications" &&
    !superAdminMode
  ) {
    return {
      success: false,
      mode: "normal",
      error: "Super Admin Mode is not active.",
    };
  }

  // --------------------------------------------------------
  // NEVER TRUST userId FROM GROQ
  // --------------------------------------------------------

  return toolFunction({
    ...argumentsObject,
    userId,
    superAdminMode,
  });
};

// ============================================================
// EXPORTS
// ============================================================

export {
  searchDocuments,
  listAllMedia,
  getSpecificPhoto,
  getAdmissionRequirementsTool,
  getHubSpotContactTool,
  previewApplication,
  applySelf,
  getAllAdmissionApplicationsTool,
  TOOL_REGISTRY,
};