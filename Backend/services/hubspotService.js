// import fetch from "node-fetch";
// import { withCache, invalidateAdminApplications } from "../utils/cache.js";
// // ============================================================
// // CONFIGURATION
// // ============================================================

// const HUBSPOT_BASE_URL = "https://api.hubapi.com";

// const ADMISSION_PIPELINE_LABEL = "Admission Pipeline";

// const ADMISSION_STAGES = {
//   rejected: "closedlost",
//   accepted: "4322180847",
//   underReview: "4322180848",
//   newSubmission: "4322180849",
// };

// const DEAL_TO_CONTACT_ASSOCIATION_TYPE_ID = Number(
//   process.env.HUBSPOT_DEAL_CONTACT_ASSOCIATION_TYPE_ID || 3,
// );

// let cachedAdmissionPipeline = null;

// // ============================================================
// // REQUEST HELPER
// // ============================================================

// const hubspotRequest = async (endpoint, options = {}) => {
//   if (!process.env.HUBSPOT_ACCESS_TOKEN) {
//     throw new Error("HUBSPOT_ACCESS_TOKEN is not configured.");
//   }

//   const response = await fetch(`${HUBSPOT_BASE_URL}${endpoint}`, {
//     ...options,

//     headers: {
//       Authorization: `Bearer ${process.env.HUBSPOT_ACCESS_TOKEN}`,
//       "Content-Type": "application/json",
//       Accept: "application/json",
//       ...(options.headers || {}),
//     },
//   });

//   const rawText = await response.text();

//   let data = null;

//   if (rawText) {
//     try {
//       data = JSON.parse(rawText);
//     } catch {
//       data = rawText;
//     }
//   }

//   if (!response.ok) {
//     console.error("[HubSpot API Error]", {
//       status: response.status,
//       data,
//     });

//     const error = new Error(
//       data?.message ||
//         (typeof data === "string" ? data : "") ||
//         "HubSpot API request failed.",
//     );

//     error.status = response.status;
//     error.response = data;

//     throw error;
//   }

//   return data;
// };

// // ============================================================
// // GET ADMISSION PIPELINE
// // ============================================================

// export const getAdmissionPipeline = async () => {
//   if (cachedAdmissionPipeline) {
//     return cachedAdmissionPipeline;
//   }

//   const data = await hubspotRequest("/crm/v3/pipelines/deals", {
//     method: "GET",
//   });

//   const pipelines = Array.isArray(data?.results)
//     ? data.results
//     : Array.isArray(data?.pipelines)
//       ? data.pipelines
//       : [];

//   const pipeline = pipelines.find(
//     (item) =>
//       String(item.label || "")
//         .trim()
//         .toLowerCase() ===
//       ADMISSION_PIPELINE_LABEL.trim().toLowerCase(),
//   );

//   if (!pipeline) {
//     throw new Error(
//       `HubSpot pipeline "${ADMISSION_PIPELINE_LABEL}" was not found.`,
//     );
//   }

//   cachedAdmissionPipeline = pipeline;

//   return pipeline;
// };

// // ============================================================
// // FIND CONTACT BY EMAIL
// // ============================================================

// const findContactByEmail = async (email) => {
//   const data = await hubspotRequest("/crm/v3/objects/contacts/search", {
//     method: "POST",

//     body: JSON.stringify({
//       filterGroups: [
//         {
//           filters: [
//             {
//               propertyName: "email",
//               operator: "EQ",
//               value: email,
//             },
//           ],
//         },
//       ],

//       properties: [
//         "firstname",
//         "lastname",
//         "email",
//         "ai_score",
//         "ai_summary",
//         "cnic_url",
//         "fsc_result_url",
//         "matric_result_url",
//       ],

//       limit: 1,
//     }),
//   });

//   return data?.results?.[0] || null;
// };

// // ============================================================
// // CREATE CONTACT
// // ============================================================

// const createContact = async ({ name, email }) => {
//   const nameParts = name.trim().split(/\s+/);
//   const firstname = nameParts.shift() || "";
//   const lastname = nameParts.join(" ");

//   return hubspotRequest("/crm/v3/objects/contacts", {
//     method: "POST",

//     body: JSON.stringify({
//       properties: { firstname, lastname, email },
//     }),
//   });
// };

// // ============================================================
// // UPDATE CONTACT
// // ============================================================

// const updateContact = async ({ contactId, properties }) => {
//   return hubspotRequest(`/crm/v3/objects/contacts/${contactId}`, {
//     method: "PATCH",
//     body: JSON.stringify({ properties }),
//   });
// };

// // ============================================================
// // CREATE ADMISSION DEAL
// // ============================================================

// const createAdmissionDeal = async ({ contactId, name, message }) => {
//   const pipeline = await getAdmissionPipeline();

//   return hubspotRequest("/crm/v3/objects/deals", {
//     method: "POST",

//     body: JSON.stringify({
//       properties: {
//         dealname: `Admission Application - ${name}`,
//         pipeline: pipeline.id,
//         dealstage: ADMISSION_STAGES.newSubmission,
//         description: message || "New admission application submitted.",
//       },

//       associations: [
//         {
//           to: { id: String(contactId) },
//           types: [
//             {
//               associationCategory: "HUBSPOT_DEFINED",
//               associationTypeId: DEAL_TO_CONTACT_ASSOCIATION_TYPE_ID,
//             },
//           ],
//         },
//       ],
//     }),
//   });
// };

// // ============================================================
// // CREATE / UPDATE COMPLETE HUBSPOT APPLICATION
// // ============================================================

// export const createHubSpotAdmissionApplication = async ({
//   name,
//   email,
//   message,
//   profile,
//   documents,
// }) => {
//   let contact = await findContactByEmail(email);

//   if (!contact) {
//     contact = await createContact({ name, email });
//   }

//   const cnicUrls = documents
//     .filter((doc) => doc.documentType === "cnic")
//     .map((doc) => doc.cloudinaryUrl)
//     .filter(Boolean);

//   const matricUrls = documents
//     .filter((doc) => doc.documentType === "matric")
//     .map((doc) => doc.cloudinaryUrl)
//     .filter(Boolean);

//   const fscUrls = documents
//     .filter((doc) => doc.documentType === "fsc")
//     .map((doc) => doc.cloudinaryUrl)
//     .filter(Boolean);

//   const aiSummaryPayload = {
//     applicationType: "admission_evaluation",
//     submittedAt: new Date().toISOString(),

//     profile: {
//       score: profile.aiScore,
//       summary: profile.aiSummary,
//       strengths: profile.strengths,
//       concerns: profile.concerns,
//     },

//     documents: documents.map((document) => ({
//       type: document.documentType,
//       fileName: document.originalName,
//       validityStatus: document.validityStatus,
//       confidence: document.confidence,
//       summary: document.summary,
//       details: document.details,
//     })),
//   };

//   const aiSummary = JSON.stringify(aiSummaryPayload, null, 2);

//   await updateContact({
//     contactId: contact.id,

//     properties: {
//       ai_score: String(profile.aiScore),
//       ai_summary: aiSummary,
//       cnic_url: cnicUrls.join(" | "),
//       matric_result_url: matricUrls.join(" | "),
//       fsc_result_url: fscUrls.join(" | "),
//     },
//   });

//   const deal = await createAdmissionDeal({
//     contactId: contact.id,
//     name,
//     message,
//   });

//   return {
//     contact,
//     deal,
//     pipeline: await getAdmissionPipeline(),
//     stage: ADMISSION_STAGES.newSubmission,
//   };
// };

// // ============================================================
// // GET DEAL
// // ============================================================
// //
// // The `?associations=contacts` query param on the object read
// // endpoint is unreliable on the current HubSpot v3 API. We use
// // the dedicated associations sub-endpoint in parallel instead.
// // ============================================================

// export const getHubSpotDeal = async (dealId) => {
//   const encodedId = encodeURIComponent(dealId);

//   const [dealResponse, associationsResponse] = await Promise.all([
//     hubspotRequest(
//       `/crm/v3/objects/deals/${encodedId}?properties=dealname,dealstage,pipeline,description,createdate`,
//       { method: "GET" },
//     ),
//     hubspotRequest(
//       `/crm/v3/objects/deals/${encodedId}/associations/contacts`,
//       { method: "GET" },
//     ).catch((error) => {
//       console.error(
//         `[HubSpot] Association fetch failed for deal ${dealId}:`,
//         error.message,
//       );
//       return { results: [] };
//     }),
//   ]);

//   return {
//     ...dealResponse,
//     associations: {
//       contacts: {
//         results: Array.isArray(associationsResponse?.results)
//           ? associationsResponse.results
//           : [],
//       },
//     },
//   };
// };

// // ============================================================
// // GET CONTACT
// // ============================================================

// export const getHubSpotContact = async (contactId) => {
//   return hubspotRequest(
//     `/crm/v3/objects/contacts/${contactId}?properties=firstname,lastname,email,ai_score,ai_summary,cnic_url,matric_result_url,fsc_result_url,createdate`,
//     { method: "GET" },
//   );
// };

// // ============================================================
// // SEARCH ADMISSION DEALS
// // ============================================================

// const searchAdmissionDeals = async () => {
//   const pipeline = await getAdmissionPipeline();

//   const results = [];

//   let after = undefined;

//   while (true) {
//     const body = {
//       filterGroups: [
//         {
//           filters: [
//             {
//               propertyName: "pipeline",
//               operator: "EQ",
//               value: String(pipeline.id),
//             },
//           ],
//         },
//       ],

//       properties: [
//         "dealname",
//         "dealstage",
//         "pipeline",
//         "description",
//         "createdate",
//       ],

//       sorts: [
//         {
//           propertyName: "createdate",
//           direction: "DESCENDING",
//         },
//       ],

//       limit: 100,
//     };

//     if (after !== undefined) {
//       body.after = after;
//     }

//     const response = await hubspotRequest("/crm/v3/objects/deals/search", {
//       method: "POST",
//       body: JSON.stringify(body),
//     });

//     results.push(...(response?.results || []));

//     const nextAfter = response?.paging?.next?.after;

//     if (!nextAfter) {
//       break;
//     }

//     after = nextAfter;
//   }

//   return results;
// };

// // ============================================================
// // PARSE AI SUMMARY
// // ============================================================

// const parseAiSummary = (value) => {
//   if (typeof value !== "string" || !value.trim()) {
//     return null;
//   }

//   try {
//     return JSON.parse(value);
//   } catch {
//     return {
//       profile: {
//         score: null,
//         summary: value,
//         strengths: [],
//         concerns: [],
//       },
//       documents: [],
//     };
//   }
// };

// // ============================================================
// // BUILD ONE ADMIN APPLICATION
// // ============================================================

// const buildAdminApplication = async (deal) => {
//   const dealDetails = await getHubSpotDeal(deal.id);

//   const contactAssociations =
//     dealDetails?.associations?.contacts?.results || [];

//   const contactId = contactAssociations[0]?.id;

//   if (!contactId) {
//     return null;
//   }

//   let contact = null;

//   try {
//     contact = await getHubSpotContact(contactId);
//   } catch (error) {
//     if (error?.status === 404) {
//       console.warn(
//         `[Admission Sync] Contact ${contactId} no longer exists in HubSpot. Hiding deal ${deal.id}.`,
//       );
//       return null;
//     }

//     throw error;
//   }

//   if (!contact) {
//     return null;
//   }

//   const contactProperties = contact.properties || {};
//   const dealProperties = dealDetails?.properties || {};

//   const parsedSummary = parseAiSummary(contactProperties.ai_summary);

//   return {
//     dealId: deal.id,
//     contactId: contact.id,

//     name:
//       [contactProperties.firstname, contactProperties.lastname]
//         .filter(Boolean)
//         .join(" ") || "",

//     email: contactProperties.email || "",

//     score: contactProperties.ai_score
//       ? Number(contactProperties.ai_score)
//       : null,

//     aiSummary: parsedSummary,

//     cnicUrls: contactProperties.cnic_url
//       ? contactProperties.cnic_url.split(" | ").filter(Boolean)
//       : [],

//     matricUrls: contactProperties.matric_result_url
//       ? contactProperties.matric_result_url.split(" | ").filter(Boolean)
//       : [],

//     fscUrls: contactProperties.fsc_result_url
//       ? contactProperties.fsc_result_url.split(" | ").filter(Boolean)
//       : [],

//     dealName: dealProperties.dealname || "",
//     dealStage: dealProperties.dealstage || "",
//     pipeline: dealProperties.pipeline || "",
//     description: dealProperties.description || "",

//     createdAt:
//       dealProperties.createdate || contactProperties.createdate || null,
//   };
// };

// // ============================================================
// // RETRIEVE ALL ADMISSION APPLICATIONS
// // ============================================================

// // export const getAdmissionApplications = async () => {
// //   const deals = await searchAdmissionDeals();

// //   const applications = await Promise.all(
// //     deals.map((deal) => buildAdminApplication(deal)),
// //   );

// //   return applications
// //     .filter(Boolean)
// //     .sort(
// //       (a, b) =>
// //         new Date(b.createdAt || 0).getTime() -
// //         new Date(a.createdAt || 0).getTime(),
// //     );
// // };

// const ADMIN_APPS_CACHE_TTL = 60 * 3; // 3 minutes

// export const getAdmissionApplications = async () => {
//   const { value, hit } = await withCache({
//     key: "hubspot:applications:all",
//     ttlSeconds: ADMIN_APPS_CACHE_TTL,
//     producer: async () => {
//       console.log("[Cache MISS] HubSpot applications");

//       const deals = await searchAdmissionDeals();

//       const applications = await Promise.all(
//         deals.map((deal) => buildAdminApplication(deal)),
//       );

//       return applications
//         .filter(Boolean)
//         .sort(
//           (a, b) =>
//             new Date(b.createdAt || 0).getTime() -
//             new Date(a.createdAt || 0).getTime(),
//         );
//     },
//   });

//   if (hit) console.log("[Cache HIT] HubSpot applications");

//   return value;
// };
// // ============================================================
// // RETRIEVE ONE APPLICATION
// // ============================================================

// export const getAdmissionApplication = async (dealId) => {
//   const deal = await getHubSpotDeal(dealId);
//   return buildAdminApplication(deal);
// };

// // ============================================================
// // UPDATE DEAL STAGE
// // ============================================================

// // export const updateAdmissionDealStage = async ({ dealId, stage }) => {
// //   const validStages = new Set(Object.values(ADMISSION_STAGES));

// //   if (!validStages.has(stage)) {
// //     throw new Error("Invalid admission stage.");
// //   }

// //   return hubspotRequest(`/crm/v3/objects/deals/${dealId}`, {
// //     method: "PATCH",
// //     body: JSON.stringify({ properties: { dealstage: stage } }),
// //   });
// // };
// export const updateAdmissionDealStage = async ({ dealId, stage }) => {
//   const validStages = new Set(Object.values(ADMISSION_STAGES));

//   if (!validStages.has(stage)) {
//     throw new Error("Invalid admission stage.");
//   }

//   const result = await hubspotRequest(`/crm/v3/objects/deals/${dealId}`, {
//     method: "PATCH",
//     body: JSON.stringify({ properties: { dealstage: stage } }),
//   });

//   // 🧹 INVALIDATE admin cache
//   await invalidateAdminApplications();

//   return result;
// };
// // ============================================================
// // DELETE ADMISSION APPLICATION
// // ============================================================

// const permanentlyDeleteHubSpotContact = async (contactId) => {
//   if (!contactId) return null;

//   try {
//     return await hubspotRequest("/crm/v3/objects/contacts/gdpr-delete", {
//       method: "POST",
//       body: JSON.stringify({ objectId: String(contactId) }),
//     });
//   } catch (error) {
//     if (error?.status === 404) {
//       return null;
//     }
//     throw error;
//   }
// };

// const archiveHubSpotDeal = async (dealId) => {
//   if (!dealId) return null;

//   try {
//     return await hubspotRequest(
//       `/crm/v3/objects/deals/${encodeURIComponent(dealId)}`,
//       { method: "DELETE" },
//     );
//   } catch (error) {
//     if (error?.status === 404) {
//       return null;
//     }
//     throw error;
//   }
// };

// // export const deleteAdmissionApplication = async ({ dealId, contactId }) => {
// //   if (!dealId && !contactId) {
// //     throw new Error("dealId or contactId is required.");
// //   }

// //   if (contactId) {
// //     await permanentlyDeleteHubSpotContact(contactId);
// //   }

// //   if (dealId) {
// //     await archiveHubSpotDeal(dealId);
// //   }

// //   return {
// //     deleted: true,
// //     dealId: dealId || null,
// //     contactId: contactId || null,
// //   };
// // };

// export const deleteAdmissionApplication = async ({ dealId, contactId }) => {
//   if (!dealId && !contactId) {
//     throw new Error("dealId or contactId is required.");
//   }

//   if (contactId) {
//     await permanentlyDeleteHubSpotContact(contactId);
//   }

//   if (dealId) {
//     await archiveHubSpotDeal(dealId);
//   }

//   // 🧹 INVALIDATE admin cache
//   await invalidateAdminApplications();

//   return {
//     deleted: true,
//     dealId: dealId || null,
//     contactId: contactId || null,
//   };
// };
// export { ADMISSION_STAGES, findContactByEmail };

// // ============================================================
// // CHECK IF CONTACT ALREADY HAS AN ASSOCIATED DEAL
// // ============================================================

// export const getContactAssociatedDeals = async (contactId) => {
//   if (!contactId) {
//     return [];
//   }

//   const data = await hubspotRequest(
//     `/crm/v3/objects/contacts/${contactId}/associations/deals`,
//     { method: "GET" },
//   );

//   return Array.isArray(data?.results) ? data.results : [];
// };








import fetch from "node-fetch";
import {
  withCache,
  invalidateAdminApplications,
  ADMIN_APPS_KEY,
} from "../utils/cache.js";

// ============================================================
// CONFIGURATION
// ============================================================

const HUBSPOT_BASE_URL = "https://api.hubapi.com";

const ADMISSION_PIPELINE_LABEL = "Admission Pipeline";

const ADMISSION_STAGES = {
  rejected: "closedlost",
  accepted: "4322180847",
  underReview: "4322180848",
  newSubmission: "4322180849",
};

const DEAL_TO_CONTACT_ASSOCIATION_TYPE_ID = Number(
  process.env.HUBSPOT_DEAL_CONTACT_ASSOCIATION_TYPE_ID || 3,
);

const CONTACT_PROPERTIES = [
  "firstname",
  "lastname",
  "email",
  "ai_score",
  "ai_summary",
  "cnic_url",
  "matric_result_url",
  "fsc_result_url",
  "createdate",
];

let cachedAdmissionPipeline = null;

// ============================================================
// REQUEST HELPER
// ============================================================

const hubspotRequest = async (endpoint, options = {}) => {
  if (!process.env.HUBSPOT_ACCESS_TOKEN) {
    throw new Error("HUBSPOT_ACCESS_TOKEN is not configured.");
  }

  const response = await fetch(`${HUBSPOT_BASE_URL}${endpoint}`, {
    ...options,

    headers: {
      Authorization: `Bearer ${process.env.HUBSPOT_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(options.headers || {}),
    },
  });

  const rawText = await response.text();

  let data = null;

  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = rawText;
    }
  }

  if (!response.ok) {
    console.error("[HubSpot API Error]", {
      status: response.status,
      data,
    });

    const error = new Error(
      data?.message ||
        (typeof data === "string" ? data : "") ||
        "HubSpot API request failed.",
    );

    error.status = response.status;
    error.response = data;

    throw error;
  }

  return data;
};

// ============================================================
// GET ADMISSION PIPELINE
// ============================================================

export const getAdmissionPipeline = async () => {
  if (cachedAdmissionPipeline) {
    return cachedAdmissionPipeline;
  }

  const data = await hubspotRequest("/crm/v3/pipelines/deals", {
    method: "GET",
  });

  const pipelines = Array.isArray(data?.results)
    ? data.results
    : Array.isArray(data?.pipelines)
      ? data.pipelines
      : [];

  const pipeline = pipelines.find(
    (item) =>
      String(item.label || "")
        .trim()
        .toLowerCase() === ADMISSION_PIPELINE_LABEL.trim().toLowerCase(),
  );

  if (!pipeline) {
    throw new Error(
      `HubSpot pipeline "${ADMISSION_PIPELINE_LABEL}" was not found.`,
    );
  }

  cachedAdmissionPipeline = pipeline;

  return pipeline;
};

// ============================================================
// FIND CONTACT BY EMAIL
// ============================================================

const findContactByEmail = async (email) => {
  const data = await hubspotRequest("/crm/v3/objects/contacts/search", {
    method: "POST",

    body: JSON.stringify({
      filterGroups: [
        {
          filters: [
            {
              propertyName: "email",
              operator: "EQ",
              value: email,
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
        "fsc_result_url",
        "matric_result_url",
      ],

      limit: 1,
    }),
  });

  return data?.results?.[0] || null;
};

// ============================================================
// CREATE CONTACT
// ============================================================

const createContact = async ({ name, email }) => {
  const nameParts = name.trim().split(/\s+/);
  const firstname = nameParts.shift() || "";
  const lastname = nameParts.join(" ");

  return hubspotRequest("/crm/v3/objects/contacts", {
    method: "POST",

    body: JSON.stringify({
      properties: { firstname, lastname, email },
    }),
  });
};

// ============================================================
// UPDATE CONTACT
// ============================================================

const updateContact = async ({ contactId, properties }) => {
  return hubspotRequest(`/crm/v3/objects/contacts/${contactId}`, {
    method: "PATCH",
    body: JSON.stringify({ properties }),
  });
};

// ============================================================
// CREATE ADMISSION DEAL
// ============================================================

const createAdmissionDeal = async ({ contactId, name, message }) => {
  const pipeline = await getAdmissionPipeline();

  return hubspotRequest("/crm/v3/objects/deals", {
    method: "POST",

    body: JSON.stringify({
      properties: {
        dealname: `Admission Application - ${name}`,
        pipeline: pipeline.id,
        dealstage: ADMISSION_STAGES.newSubmission,
        description: message || "New admission application submitted.",
      },

      associations: [
        {
          to: { id: String(contactId) },
          types: [
            {
              associationCategory: "HUBSPOT_DEFINED",
              associationTypeId: DEAL_TO_CONTACT_ASSOCIATION_TYPE_ID,
            },
          ],
        },
      ],
    }),
  });
};

// ============================================================
// CREATE / UPDATE COMPLETE HUBSPOT APPLICATION
// ============================================================

export const createHubSpotAdmissionApplication = async ({
  name,
  email,
  message,
  profile,
  documents,
}) => {
  let contact = await findContactByEmail(email);

  if (!contact) {
    contact = await createContact({ name, email });
  }

  const cnicUrls = documents
    .filter((doc) => doc.documentType === "cnic")
    .map((doc) => doc.cloudinaryUrl)
    .filter(Boolean);

  const matricUrls = documents
    .filter((doc) => doc.documentType === "matric")
    .map((doc) => doc.cloudinaryUrl)
    .filter(Boolean);

  const fscUrls = documents
    .filter((doc) => doc.documentType === "fsc")
    .map((doc) => doc.cloudinaryUrl)
    .filter(Boolean);

  const aiSummaryPayload = {
    applicationType: "admission_evaluation",
    submittedAt: new Date().toISOString(),

    profile: {
      score: profile.aiScore,
      summary: profile.aiSummary,
      strengths: profile.strengths,
      concerns: profile.concerns,
    },

    documents: documents.map((document) => ({
      type: document.documentType,
      fileName: document.originalName,
      validityStatus: document.validityStatus,
      confidence: document.confidence,
      summary: document.summary,
      details: document.details,
    })),
  };

  const aiSummary = JSON.stringify(aiSummaryPayload, null, 2);

  await updateContact({
    contactId: contact.id,

    properties: {
      ai_score: String(profile.aiScore),
      ai_summary: aiSummary,
      cnic_url: cnicUrls.join(" | "),
      matric_result_url: matricUrls.join(" | "),
      fsc_result_url: fscUrls.join(" | "),
    },
  });

  const deal = await createAdmissionDeal({
    contactId: contact.id,
    name,
    message,
  });

  // 🧹 New application → admin list is stale. Clear it now so the
  // admin page shows it on the next load (not after the TTL).
  await invalidateAdminApplications();

  return {
    contact,
    deal,
    pipeline: await getAdmissionPipeline(),
    stage: ADMISSION_STAGES.newSubmission,
  };
};

// ============================================================
// GET DEAL
// ============================================================
//
// The `?associations=contacts` query param on the object read
// endpoint is unreliable on the current HubSpot v3 API. We use
// the dedicated associations sub-endpoint in parallel instead.
// ============================================================

export const getHubSpotDeal = async (dealId) => {
  const encodedId = encodeURIComponent(dealId);

  const [dealResponse, associationsResponse] = await Promise.all([
    hubspotRequest(
      `/crm/v3/objects/deals/${encodedId}?properties=dealname,dealstage,pipeline,description,createdate`,
      { method: "GET" },
    ),
    hubspotRequest(
      `/crm/v3/objects/deals/${encodedId}/associations/contacts`,
      { method: "GET" },
    ).catch((error) => {
      console.error(
        `[HubSpot] Association fetch failed for deal ${dealId}:`,
        error.message,
      );
      return { results: [] };
    }),
  ]);

  return {
    ...dealResponse,
    associations: {
      contacts: {
        results: Array.isArray(associationsResponse?.results)
          ? associationsResponse.results
          : [],
      },
    },
  };
};

// ============================================================
// GET CONTACT
// ============================================================

export const getHubSpotContact = async (contactId) => {
  return hubspotRequest(
    `/crm/v3/objects/contacts/${contactId}?properties=firstname,lastname,email,ai_score,ai_summary,cnic_url,matric_result_url,fsc_result_url,createdate`,
    { method: "GET" },
  );
};

// ============================================================
// SEARCH ADMISSION DEALS
// ============================================================

const searchAdmissionDeals = async () => {
  const pipeline = await getAdmissionPipeline();

  const results = [];

  let after = undefined;

  while (true) {
    const body = {
      filterGroups: [
        {
          filters: [
            {
              propertyName: "pipeline",
              operator: "EQ",
              value: String(pipeline.id),
            },
          ],
        },
      ],

      properties: [
        "dealname",
        "dealstage",
        "pipeline",
        "description",
        "createdate",
      ],

      sorts: [
        {
          propertyName: "createdate",
          direction: "DESCENDING",
        },
      ],

      limit: 100,
    };

    if (after !== undefined) {
      body.after = after;
    }

    const response = await hubspotRequest("/crm/v3/objects/deals/search", {
      method: "POST",
      body: JSON.stringify(body),
    });

    results.push(...(response?.results || []));

    const nextAfter = response?.paging?.next?.after;

    if (!nextAfter) {
      break;
    }

    after = nextAfter;
  }

  return results;
};

// ============================================================
// PARSE AI SUMMARY
// ============================================================

const parseAiSummary = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  try {
    return JSON.parse(value);
  } catch {
    return {
      profile: {
        score: null,
        summary: value,
        strengths: [],
        concerns: [],
      },
      documents: [],
    };
  }
};

// ============================================================
// MAP (deal + contact) → ADMIN APPLICATION OBJECT
// ============================================================
//
// Shared by the batch builder and the per-deal fallback so the
// output shape is IDENTICAL in both paths.
// ============================================================

const mapAdminApplication = ({ dealId, dealProperties, contact }) => {
  const contactProperties = contact.properties || {};

  const parsedSummary = parseAiSummary(contactProperties.ai_summary);

  return {
    dealId,
    contactId: contact.id,

    name:
      [contactProperties.firstname, contactProperties.lastname]
        .filter(Boolean)
        .join(" ") || "",

    email: contactProperties.email || "",

    score: contactProperties.ai_score
      ? Number(contactProperties.ai_score)
      : null,

    aiSummary: parsedSummary,

    cnicUrls: contactProperties.cnic_url
      ? contactProperties.cnic_url.split(" | ").filter(Boolean)
      : [],

    matricUrls: contactProperties.matric_result_url
      ? contactProperties.matric_result_url.split(" | ").filter(Boolean)
      : [],

    fscUrls: contactProperties.fsc_result_url
      ? contactProperties.fsc_result_url.split(" | ").filter(Boolean)
      : [],

    dealName: dealProperties.dealname || "",
    dealStage: dealProperties.dealstage || "",
    pipeline: dealProperties.pipeline || "",
    description: dealProperties.description || "",

    createdAt: dealProperties.createdate || contactProperties.createdate || null,
  };
};

// ============================================================
// BUILD ONE ADMIN APPLICATION (per-deal, used for single GET
// and as a fallback if the batch path fails)
// ============================================================

const buildAdminApplication = async (deal) => {
  const dealDetails = await getHubSpotDeal(deal.id);

  const contactAssociations =
    dealDetails?.associations?.contacts?.results || [];

  const contactId = contactAssociations[0]?.id;

  if (!contactId) {
    return null;
  }

  let contact = null;

  try {
    contact = await getHubSpotContact(contactId);
  } catch (error) {
    if (error?.status === 404) {
      console.warn(
        `[Admission Sync] Contact ${contactId} no longer exists in HubSpot. Hiding deal ${deal.id}.`,
      );
      return null;
    }

    throw error;
  }

  if (!contact) {
    return null;
  }

  return mapAdminApplication({
    dealId: deal.id,
    dealProperties: dealDetails?.properties || {},
    contact,
  });
};

// ============================================================
// BUILD MANY ADMIN APPLICATIONS (BATCH — few HubSpot calls)
// ============================================================
//
// Old way: 3 HubSpot calls PER deal (deal, associations, contact).
// New way: 1 call for all associations + 1 call per 100 contacts.
// The search step already gave us the deal properties.
// ============================================================

const chunk = (arr, size) =>
  Array.from({ length: Math.ceil(arr.length / size) }, (_, i) =>
    arr.slice(i * size, i * size + size),
  );

const buildAdminApplicationsBatch = async (deals) => {
  if (!deals.length) return [];

  // 1) deal → contact associations (100 inputs max per request)
  const dealToContact = new Map();

  for (const dealChunk of chunk(deals, 100)) {
    const assoc = await hubspotRequest(
      "/crm/v4/associations/deals/contacts/batch/read",
      {
        method: "POST",
        body: JSON.stringify({
          inputs: dealChunk.map((d) => ({ id: String(d.id) })),
        }),
      },
    );

    for (const row of assoc?.results || []) {
      const contactId = row?.to?.[0]?.toObjectId;

      if (row?.from?.id && contactId) {
        dealToContact.set(String(row.from.id), String(contactId));
      }
    }
  }

  // 2) contacts in batches of 100
  const contactIds = [...new Set(dealToContact.values())];
  const contacts = new Map();

  for (const idChunk of chunk(contactIds, 100)) {
    const res = await hubspotRequest("/crm/v3/objects/contacts/batch/read", {
      method: "POST",
      body: JSON.stringify({
        inputs: idChunk.map((id) => ({ id })),
        properties: CONTACT_PROPERTIES,
      }),
    });

    for (const contact of res?.results || []) {
      contacts.set(String(contact.id), contact);
    }
  }

  // 3) build objects (skip deals with no contact / deleted contact)
  const applications = [];

  for (const deal of deals) {
    const contactId = dealToContact.get(String(deal.id));
    if (!contactId) continue;

    const contact = contacts.get(contactId);
    if (!contact) continue;

    applications.push(
      mapAdminApplication({
        dealId: deal.id,
        dealProperties: deal.properties || {},
        contact,
      }),
    );
  }

  return applications;
};

// ============================================================
// RETRIEVE ALL ADMISSION APPLICATIONS (cached, stale-while-revalidate)
// ============================================================

const ADMIN_APPS_CACHE_TTL = 60 * 2; // fresh for 2 minutes
const ADMIN_APPS_STALE_TTL = 60 * 10; // then serve stale for 10 min while refreshing

const sortNewestFirst = (applications) =>
  applications
    .filter(Boolean)
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime(),
    );

export const getAdmissionApplications = async () => {
  const { value, hit, stale } = await withCache({
    key: ADMIN_APPS_KEY,
    ttlSeconds: ADMIN_APPS_CACHE_TTL,
    staleSeconds: ADMIN_APPS_STALE_TTL,

    producer: async () => {
      console.log("[Cache MISS] HubSpot applications — rebuilding");

      const deals = await searchAdmissionDeals();

      let applications;

      try {
        applications = await buildAdminApplicationsBatch(deals);
      } catch (batchError) {
        // Safety net: if the batch endpoints fail for any reason,
        // fall back to the original (slower but proven) path.
        console.warn(
          `[HubSpot] Batch build failed (${batchError.message}) — falling back to per-deal build.`,
        );

        applications = await Promise.all(
          deals.map((deal) => buildAdminApplication(deal)),
        );
      }

      return sortNewestFirst(applications);
    },
  });

  if (hit) {
    console.log(
      `[Cache HIT] HubSpot applications${stale ? " (stale, refreshing)" : ""}`,
    );
  }

  return value;
};

// ============================================================
// RETRIEVE ONE APPLICATION
// ============================================================

export const getAdmissionApplication = async (dealId) => {
  const deal = await getHubSpotDeal(dealId);
  return buildAdminApplication(deal);
};

// ============================================================
// UPDATE DEAL STAGE
// ============================================================

export const updateAdmissionDealStage = async ({ dealId, stage }) => {
  const validStages = new Set(Object.values(ADMISSION_STAGES));

  if (!validStages.has(stage)) {
    throw new Error("Invalid admission stage.");
  }

  const result = await hubspotRequest(`/crm/v3/objects/deals/${dealId}`, {
    method: "PATCH",
    body: JSON.stringify({ properties: { dealstage: stage } }),
  });

  // 🧹 INVALIDATE admin cache
  await invalidateAdminApplications();

  return result;
};

// ============================================================
// DELETE ADMISSION APPLICATION
// ============================================================

const permanentlyDeleteHubSpotContact = async (contactId) => {
  if (!contactId) return null;

  try {
    return await hubspotRequest("/crm/v3/objects/contacts/gdpr-delete", {
      method: "POST",
      body: JSON.stringify({ objectId: String(contactId) }),
    });
  } catch (error) {
    if (error?.status === 404) {
      return null;
    }
    throw error;
  }
};

const archiveHubSpotDeal = async (dealId) => {
  if (!dealId) return null;

  try {
    return await hubspotRequest(
      `/crm/v3/objects/deals/${encodeURIComponent(dealId)}`,
      { method: "DELETE" },
    );
  } catch (error) {
    if (error?.status === 404) {
      return null;
    }
    throw error;
  }
};

export const deleteAdmissionApplication = async ({ dealId, contactId }) => {
  if (!dealId && !contactId) {
    throw new Error("dealId or contactId is required.");
  }

  if (contactId) {
    await permanentlyDeleteHubSpotContact(contactId);
  }

  if (dealId) {
    await archiveHubSpotDeal(dealId);
  }

  // 🧹 INVALIDATE admin cache
  await invalidateAdminApplications();

  return {
    deleted: true,
    dealId: dealId || null,
    contactId: contactId || null,
  };
};

export { ADMISSION_STAGES, findContactByEmail };

// ============================================================
// CHECK IF CONTACT ALREADY HAS AN ASSOCIATED DEAL
// ============================================================

export const getContactAssociatedDeals = async (contactId) => {
  if (!contactId) {
    return [];
  }

  const data = await hubspotRequest(
    `/crm/v3/objects/contacts/${contactId}/associations/deals`,
    { method: "GET" },
  );

  return Array.isArray(data?.results) ? data.results : [];
};