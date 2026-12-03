// ============================================================
// SUPER ADMIN ADMISSION TOOL
// ============================================================
//
// Reads admission applications directly from HubSpot.
//
// IMPORTANT:
// - No MongoDB.
// - No frontend dependency.
// - No new route.
// - Compact response to prevent Groq payload errors.
// - AI summary is PARSED before sending to the LLM so the
//   full structured object is available (not truncated JSON).
// - Deals without an associated contact are SKIPPED so the
//   LLM never renders "(No applicant name)" / "(none)" rows.
// ============================================================

const HUBSPOT_BASE_URL = "https://api.hubapi.com";

// ============================================================
// ADMISSION STAGES
// ============================================================

const ADMISSION_STAGES = {
  rejected: "closedlost",
  accepted: "4322180847",
  underReview: "4322180848",
  newSubmission: "4322180849",
};

// ============================================================
// COMPACT TEXT
// ============================================================

const compactText = (value, max = 250) => {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim().slice(0, max);
};

// ============================================================
// SPLIT PIPE-SEPARATED URL STRING
// ============================================================

const splitPipeUrls = (value) => {
  if (typeof value !== "string") {
    return [];
  }

  return value
    .split("|")
    .map((item) => item.trim())
    .filter(Boolean);
};

// ============================================================
// PARSE AI SUMMARY JSON
// ============================================================
//
// HubSpot stores ai_summary as a JSON string. Truncating it
// to a fixed character count destroyed the middle of the
// object, which caused the LLM to only see the first and
// last fragments of each field. We parse it here so the
// AI receives the full structured object.
// ============================================================

const parseAiSummary = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

// ============================================================
// HUBSPOT REQUEST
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
      ...(options.headers || {}),
    },
  });

  const text = await response.text();

  let data = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(
      data?.message ||
        data?.error ||
        `HubSpot request failed with status ${response.status}.`,
    );
  }

  return data;
};

// ============================================================
// GET ADMISSION PIPELINE ID
// ============================================================

const getAdmissionPipelineId = async () => {
  const envPipelineId = process.env.HUBSPOT_ADMISSION_PIPELINE_ID;

  if (envPipelineId) {
    return envPipelineId;
  }

  const data = await hubspotRequest("/crm/v3/pipelines/deals", {
    method: "GET",
  });

  const pipelines = Array.isArray(data?.results) ? data.results : [];

  const admissionPipeline = pipelines.find((pipeline) => {
    const label = String(pipeline?.label || "").toLowerCase();
    const displayName = String(pipeline?.displayName || "").toLowerCase();
    const value = String(pipeline?.id || "").toLowerCase();

    return (
      label.includes("admission") ||
      displayName.includes("admission") ||
      value.includes("admission")
    );
  });

  return admissionPipeline?.id || null;
};

// ============================================================
// STAGE LABEL
// ============================================================

const getStageLabel = (stageId) => {
  if (stageId === ADMISSION_STAGES.accepted) return "Accepted";
  if (stageId === ADMISSION_STAGES.underReview) return "Under Review";
  if (stageId === ADMISSION_STAGES.newSubmission) return "New Submission";
  if (stageId === ADMISSION_STAGES.rejected) return "Rejected";
  return "Unknown";
};

// ============================================================
// GET DEAL WITH CONTACT ASSOCIATION
// ============================================================
//
// The `?associations=contacts` query param on the object read
// endpoint is unreliable on the current HubSpot v3 API. We use
// the dedicated associations sub-endpoint in parallel instead.
// ============================================================

const getDealWithContacts = async (dealId) => {
  const encodedId = encodeURIComponent(dealId);

  const [dealResponse, associationsResponse] = await Promise.all([
    hubspotRequest(
      `/crm/v3/objects/deals/${encodedId}?properties=dealname,dealstage,pipeline,createdate,hs_lastmodifieddate`,
      { method: "GET" },
    ),
    hubspotRequest(
      `/crm/v3/objects/deals/${encodedId}/associations/contacts`,
      { method: "GET" },
    ).catch((error) => {
      console.error(
        `[Super Admin] Association fetch failed for deal ${dealId}:`,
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
// GET CONTACTS IN BATCH
// ============================================================

const getContactsByIds = async (contactIds) => {
  if (!Array.isArray(contactIds) || contactIds.length === 0) {
    return new Map();
  }

  const uniqueIds = [
    ...new Set(contactIds.filter(Boolean).map(String).slice(0, 100)),
  ];

  if (uniqueIds.length === 0) {
    return new Map();
  }

  const data = await hubspotRequest(
    "/crm/v3/objects/contacts/batch/read",
    {
      method: "POST",

      body: JSON.stringify({
        inputs: uniqueIds.map((id) => ({ id })),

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
      }),
    },
  );

  const map = new Map();

  for (const contact of data?.results || []) {
    map.set(String(contact.id), contact);
  }

  return map;
};

// ============================================================
// STATUS FILTERS
// ============================================================

const buildStageFilterGroups = (status, pipelineId) => {
  const stageIds =
    status === "all"
      ? Object.values(ADMISSION_STAGES)
      : [ADMISSION_STAGES[status]].filter(Boolean);

  return stageIds.map((stageId) => {
    const filters = [
      {
        propertyName: "dealstage",
        operator: "EQ",
        value: stageId,
      },
    ];

    if (pipelineId) {
      filters.push({
        propertyName: "pipeline",
        operator: "EQ",
        value: pipelineId,
      });
    }

    return { filters };
  });
};

// ============================================================
// GET ALL ADMISSION APPLICATIONS
// ============================================================

export const getAllAdmissionApplications = async ({
  status = "all",
  limit = 20,
  search = "",
  after = "",
  includeDocuments = false,
} = {}) => {
  const allowedStatuses = [
    "all",
    "newSubmission",
    "underReview",
    "accepted",
    "rejected",
  ];

  const normalizedStatus = allowedStatuses.includes(status)
    ? status
    : "all";

  const normalizedLimit = Math.max(
    1,
    Math.min(20, Number(limit) || 20),
  );

  // --------------------------------------------------------
  // PIPELINE
  // --------------------------------------------------------

  const pipelineId = await getAdmissionPipelineId();

  // --------------------------------------------------------
  // SEARCH BODY
  // --------------------------------------------------------

  const body = {
    filterGroups: buildStageFilterGroups(normalizedStatus, pipelineId),

    sorts: [
      {
        propertyName: "createdate",
        direction: "DESCENDING",
      },
    ],

    properties: [
      "dealname",
      "dealstage",
      "pipeline",
      "createdate",
      "hs_lastmodifieddate",
    ],

    limit: normalizedLimit,
  };

  if (after !== undefined && after !== null && after !== "") {
    const numericAfter = Number(after);
    if (!isNaN(numericAfter)) {
      body.after = numericAfter;
    }
  }

  if (typeof search === "string" && search.trim()) {
    body.query = search.trim().slice(0, 100);
  }

  // --------------------------------------------------------
  // SEARCH DEALS
  // --------------------------------------------------------

  const searchResult = await hubspotRequest(
    "/crm/v3/objects/deals/search",
    {
      method: "POST",
      body: JSON.stringify(body),
    },
  );

  const deals = Array.isArray(searchResult?.results)
    ? searchResult.results
    : [];

  // --------------------------------------------------------
  // GET ASSOCIATED CONTACTS
  // --------------------------------------------------------

  const detailedDeals = await Promise.all(
    deals.map(async (deal) => {
      try {
        return await getDealWithContacts(deal.id);
      } catch (error) {
        console.error(
          `[Super Admin] Could not load deal ${deal.id}:`,
          error.message,
        );

        return deal;
      }
    }),
  );

  // --------------------------------------------------------
  // COLLECT CONTACT IDS
  // --------------------------------------------------------

  const contactIds = [];

  for (const deal of detailedDeals) {
    const associations = deal?.associations?.contacts?.results;

    if (!Array.isArray(associations)) {
      continue;
    }

    for (const association of associations) {
      if (association?.id) {
        contactIds.push(String(association.id));
      }
    }
  }

  // Diagnostic log so you can verify the fix in the terminal
  console.log(
    `[Super Admin] Fetched ${detailedDeals.length} deals, ` +
      `collected ${contactIds.length} contact IDs`,
  );

  // --------------------------------------------------------
  // BATCH CONTACTS
  // --------------------------------------------------------

  const contacts = await getContactsByIds(contactIds);

  // --------------------------------------------------------
  // BUILD APPLICATIONS
  // --------------------------------------------------------
  //
  // IMPORTANT:
  // Deals without an associated contact are "orphaned".
  // They exist in the admission pipeline but have no applicant
  // info at all. We skip them here for the exact same reason
  // the /super-admin page skips them in buildAdminApplication
  // (hubspotService.js) — otherwise the LLM renders them as
  // "(No applicant name)" with "(none)" for every field.
  // --------------------------------------------------------

  const applications = [];

  let skippedOrphaned = 0;

  for (const deal of detailedDeals) {
    const dealProperties = deal?.properties || {};

    const association = deal?.associations?.contacts?.results?.[0];

    const contactId = association?.id ? String(association.id) : "";

    // ------------------------------------------------------
    // SKIP ORPHANED DEAL
    // ------------------------------------------------------

    if (!contactId) {
      skippedOrphaned += 1;

      console.log(
        `[Super Admin] Skipping orphaned deal ${deal.id} — no associated contact.`,
      );

      continue;
    }

    const contact = contacts.get(contactId);

    // ------------------------------------------------------
    // SKIP IF CONTACT LOOKUP RETURNED NOTHING
    // (e.g. contact was deleted but the association still exists)
    // ------------------------------------------------------

    if (!contact) {
      skippedOrphaned += 1;

      console.log(
        `[Super Admin] Skipping deal ${deal.id} — contact ${contactId} not found in HubSpot.`,
      );

      continue;
    }

    const contactProperties = contact?.properties || {};

    const firstName = compactText(contactProperties.firstname, 80);
    const lastName = compactText(contactProperties.lastname, 80);
    const fullName = `${firstName} ${lastName}`.trim();

    // ------------------------------------------------------
    // PARSE THE AI SUMMARY JSON
    // ------------------------------------------------------

    const parsed = parseAiSummary(contactProperties.ai_summary);

    const parsedSummary = parsed
      ? {
          score: parsed.profile?.score ?? null,

          summary: compactText(parsed.profile?.summary, 600),

          strengths: Array.isArray(parsed.profile?.strengths)
            ? parsed.profile.strengths.slice(0, 6)
            : [],

          concerns: Array.isArray(parsed.profile?.concerns)
            ? parsed.profile.concerns.slice(0, 6)
            : [],

          documents: Array.isArray(parsed.documents)
            ? parsed.documents.map((doc) => ({
                type: doc.type || "",
                fileName: doc.fileName || "",
                validityStatus: doc.validityStatus || "",
                confidence: doc.confidence ?? null,
                summary: compactText(doc.summary, 300),
              }))
            : [],
        }
      : null;

    const application = {
      applicationId: String(deal.id),

      dealName: compactText(dealProperties.dealname, 100),

      status: getStageLabel(dealProperties.dealstage),

      statusId: dealProperties.dealstage || "",

      createdAt: dealProperties.createdate || deal.createdAt || null,

      contact: {
        id: contactId,

        name: fullName,

        email: compactText(contactProperties.email, 120),

        aiScore: contactProperties.ai_score ?? "",

        aiSummary: parsedSummary,
      },
    };

    // ------------------------------------------------------
    // DOCUMENT URLS
    // ------------------------------------------------------

       if (includeDocuments) {
      // Turn each URL into a structured object so the LLM (and
      // the frontend) know exactly whether to render an image or
      // a PDF document card. No guessing from URL suffixes.
      const toDocObject = (url) => {
        const cleanUrl = String(url || "");
        const pathOnly = cleanUrl.split("?")[0].split("#")[0].toLowerCase();
        const isPdf = pathOnly.endsWith(".pdf");

        return {
          url: cleanUrl,
          isPdf,
          kind: isPdf ? "pdf" : "image",
        };
      };

      const cnicDocs = splitPipeUrls(contactProperties.cnic_url).map(
        toDocObject,
      );
      const matricDocs = splitPipeUrls(
        contactProperties.matric_result_url,
      ).map(toDocObject);
      const fscDocs = splitPipeUrls(
        contactProperties.fsc_result_url,
      ).map(toDocObject);

      application.contact.documents = {
        cnicUrls: cnicDocs,
        matricUrls: matricDocs,
        fscUrls: fscDocs,

        summary: {
          cnicCount: cnicDocs.length,
          matricCount: matricDocs.length,
          fscCount: fscDocs.length,
          totalCount: cnicDocs.length + matricDocs.length + fscDocs.length,
        },
      };
    }

    applications.push(application);
  }

  // --------------------------------------------------------
  // RESULT
  // --------------------------------------------------------

  return {
    success: true,

    mode: "super_admin",

    status: normalizedStatus,

    search: compactText(search, 100),

    count: applications.length,

    skippedOrphaned,

    total: Number(searchResult?.total) || applications.length,

    applications,

    hasMore: Boolean(searchResult?.paging?.next?.after),

    nextAfter: searchResult?.paging?.next?.after || null,
  };
};