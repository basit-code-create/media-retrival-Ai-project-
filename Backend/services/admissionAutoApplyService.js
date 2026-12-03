import Media from "../models/Media.js";
import User from "../models/User.js";
import sendEmail from "../utils/sendEmail.js";
import {
  getAdmissionSubmissionTemplate,
} from "../utils/admissionEmailTemplates.js";
import {
  findContactByEmail,
  getContactAssociatedDeals,
  createHubSpotAdmissionApplication,
  getAdmissionPipeline,
  getHubSpotDeal,
} from "./hubspotService.js";

// ============================================================
// CONFIG
// ============================================================

const REQUIRED_DOC_TYPES = ["cnic", "matric", "fsc"];

const DOC_LABELS = {
  cnic: "CNIC",
  matric: "Matric Result",
  fsc: "FSc Result",
};

// ============================================================
// DOCUMENT TYPE ALIASES (STRICT — NO OVERLAP)
// ============================================================
//
// Aliases are intentionally narrowed so "matric" does NOT
// accidentally match an FSc result card (and vice versa).
//
// IMPORTANT: short aliases like "nic" have been REMOVED from
// the CNIC list because they match common non-document words
// (botanical, organic, electronic, technique, cinematic, etc.)
// and cause mis-classification of casual photos.
// ============================================================

const DOC_ALIASES = {
  cnic: [
    "cnic",
    "national id",
    "national identity",
    "national identity card",
    "identity card",
    "id card",
    // NOTE: "nic" removed — 3 chars, matches "botanical",
    // "organic", "electronic", "technique", "cinematic", etc.
    "nadra",
    "smart card",
  ],
  matric: [
    "matric",
    "matriculation",
    "ssc",
    "10th",
    "tenth",
    "10th class",
    "matric result",
    "matriculation result",
    "secondary school certificate",
  ],
  fsc: [
    "fsc",
    "f.sc",
    "f sc",
    "intermediate",
    "hssc",
    "12th",
    "twelfth",
    "12th class",
    "fsc result",
    "intermediate result",
    "higher secondary certificate",
    "hssc result",
  ],
};

// ============================================================
// CROSS-TYPE PENALTIES
// ============================================================
//
// If a file strongly indicates a DIFFERENT document type,
// we subtract from the score so it doesn't get assigned to
// the wrong slot. These are combined with word-boundary
// matching, so short entries like "nic" only trigger on
// the standalone word, not inside "botanical".
// ============================================================

const CROSS_TYPE_PENALTY = {
  cnic: [
    "matric",
    "matriculation",
    "ssc",
    "10th",
    "tenth",
    "fsc",
    "intermediate",
    "hssc",
    "12th",
    "twelfth",
    "result card",
  ],
  matric: [
    "cnic",
    "national id",
    "national identity",
    "nadra",
    "smart card",
    "identity card",
    "fsc",
    "intermediate",
    "hssc",
    "12th",
    "twelfth",
  ],
  fsc: [
    "cnic",
    "national id",
    "national identity",
    "nadra",
    "smart card",
    "identity card",
    "matric",
    "matriculation",
    "ssc",
    "10th",
    "tenth",
  ],
};

// ============================================================
// NORMALIZE A STRING FOR ALIAS COMPARISON
// ============================================================

const normalizeForMatch = (value) => {
  if (typeof value !== "string") return "";

  return value
    .toLowerCase()
    .replace(/[_\-.,/\\]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

// ============================================================
// ALIAS MATCHING — WORD-BOUNDARY SAFE
// ============================================================
//
// Two variants:
//
//   hasAliasWordBoundary — the alias must appear as a
//     standalone word. "botanical" does NOT match "nic".
//     Used for tags, documentType, knowledgeText, penalties.
//
//   hasAliasSubstring — the alias may be embedded anywhere.
//     "mycnic.jpg" DOES match "cnic". Used for filenames,
//     which are short and user-controlled.
// ============================================================

const escapeRegex = (s) =>
  s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const hasAliasWordBoundary = (value, aliases) => {
  const n = normalizeForMatch(value);
  if (!n) return false;

  return aliases.some((alias) => {
    const c = normalizeForMatch(alias);
    if (!c) return false;

    // Exact match
    if (n === c) return true;

    // Word-boundary match
    const regex = new RegExp(
      `(?:^|\\s)${escapeRegex(c)}(?:\\s|$)`,
      "i",
    );

    return regex.test(n);
  });
};

const hasAliasSubstring = (value, aliases) => {
  const n = normalizeForMatch(value);
  if (!n) return false;

  return aliases.some((alias) => {
    const c = normalizeForMatch(alias);
    return c && n.includes(c);
  });
};

// ============================================================
// SCORE A FILE AGAINST A DOCUMENT TYPE
// ============================================================
//
// Positive signals:
//   aiDetails.documentType   +10  (strongest, word boundary)
//   tags array               +5   (word boundary)
//   originalName             +3   (substring, filename)
//   aiDetails.knowledgeText  +1   (weakest, word boundary)
//
// Negative signals (cross-type overlap):
//   tags                     -8   (word boundary)
//   aiDetails.documentType   -12  (word boundary)
//   originalName             -5   (substring)
// ============================================================

const scoreFileForType = (item, type) => {
  const aliases = DOC_ALIASES[type] || [];
  const penalties = CROSS_TYPE_PENALTY[type] || [];

  let score = 0;

  // ---- Positive signals ----

  if (hasAliasWordBoundary(item?.aiDetails?.knowledgeText, aliases)) {
    score += 1;
  }

  if (hasAliasSubstring(item?.originalName, aliases)) {
    score += 3;
  }

  const tags = Array.isArray(item?.tags) ? item.tags : [];

  if (tags.some((t) => hasAliasWordBoundary(t, aliases))) {
    score += 5;
  }

  if (hasAliasWordBoundary(item?.aiDetails?.documentType, aliases)) {
    score += 10;
  }

  // ---- Negative signals ----

  if (tags.some((t) => hasAliasWordBoundary(t, penalties))) {
    score -= 8;
  }

  if (hasAliasWordBoundary(item?.aiDetails?.documentType, penalties)) {
    score -= 12;
  }

  if (hasAliasSubstring(item?.originalName, penalties)) {
    score -= 5;
  }

  return score;
};

// ============================================================
// MINIMUM SCORE REQUIRED TO ASSIGN A FILE
// ============================================================
//
// A file must have at least +3 (filename match or stronger)
// to be accepted. Weak knowledgeText hints (+1) alone are
// ignored so a leaf photo doesn't get mistaken for a CNIC.
// ============================================================

const MIN_SCORE = 3;

// ============================================================
// ASSIGN DOCUMENTS WITH UNIQUENESS ENFORCEMENT
// ============================================================
//
// Each file can only fill ONE slot. When multiple files
// compete for the same slot, the highest-scoring file wins.
// ============================================================

const assignDocuments = (mediaItems = []) => {
  if (!Array.isArray(mediaItems) || mediaItems.length === 0) {
    return {};
  }

  const scored = mediaItems.map((item) => ({
    item,
    scores: {
      cnic: scoreFileForType(item, "cnic"),
      matric: scoreFileForType(item, "matric"),
      fsc: scoreFileForType(item, "fsc"),
    },
  }));

  const assigned = {};
  const usedIds = new Set();

  for (const type of REQUIRED_DOC_TYPES) {
    let best = null;

    for (const entry of scored) {
      if (usedIds.has(String(entry.item._id))) continue;

      const s = entry.scores[type];

      if (s < MIN_SCORE) continue;

      if (!best || s > best.score) {
        best = { item: entry.item, score: s };
      }
    }

    if (best) {
      assigned[type] = best.item;
      usedIds.add(String(best.item._id));
    }
  }

  return assigned;
};

// ============================================================
// ID COMPARISON
// ============================================================

const sameId = (a, b) => {
  if (a === null || a === undefined) return false;
  if (b === null || b === undefined) return false;
  return String(a) === String(b);
};

// ============================================================
// VALIDATORS
// ============================================================

const isValidEmail = (value) =>
  typeof value === "string" &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const isImageUrl = (url) => {
  if (typeof url !== "string") return false;
  const clean = url.split("?")[0].toLowerCase();
  return /\.(jpg|jpeg|png|webp|gif)$/.test(clean);
};

const isPdfUrl = (url) => {
  if (typeof url !== "string") return false;
  return url.split("?")[0].toLowerCase().endsWith(".pdf");
};

// ============================================================
// RESOLVE APPLICANT + DOCS (shared by preview & submit)
// ============================================================

const resolveApplicationData = async ({
  userId,
  name: nameOverride,
  email: emailOverride,
  introduction: introductionOverride,
}) => {
  if (!userId) {
    return {
      error: "missing_context",
      message: "Authenticated user context is missing.",
    };
  }

  const user = await User.findById(userId).lean();
  if (!user) {
    return { error: "user_not_found", message: "User account not found." };
  }

  // ---- Resolve applicant (optional overrides) ----
  const applicantName =
    typeof nameOverride === "string" && nameOverride.trim().length >= 3
      ? nameOverride.trim().slice(0, 100)
      : user.name;

  const applicantEmail = isValidEmail(emailOverride)
    ? emailOverride.trim().toLowerCase()
    : user.email;

  const introduction =
    typeof introductionOverride === "string" && introductionOverride.trim()
      ? introductionOverride.trim().slice(0, 500)
      : "Auto-submitted from uploaded documents.";

  // ---- Load media ----
  const allMedia = await Media.find({ user: userId })
    .select(
      "_id originalName cloudinaryUrl tags aiDetails processingStatus mimeType",
    )
    .lean();

  const completedMedia = allMedia.filter(
    (item) => item.processingStatus === "completed",
  );

  const processingMedia = allMedia.filter(
    (item) =>
      item.processingStatus === "pending" ||
      item.processingStatus === "processing",
  );

  // ---- Match documents (scoring + uniqueness) ----
  const foundDocs = assignDocuments(completedMedia);

  const missing = REQUIRED_DOC_TYPES.filter((type) => !foundDocs[type]);

  // For the "still being analyzed?" hint we do a softer pass on
  // the processing queue — no uniqueness required, just an
  // indication that a missing doc might be ready soon.
  const processingAssignments = assignDocuments(processingMedia);

  const processing = missing.filter((type) => processingAssignments[type]);

  // Debug output — helps you verify the matcher in the terminal.
  for (const type of REQUIRED_DOC_TYPES) {
    const doc = foundDocs[type];
    console.log(
      `[Match] ${type} → ${
        doc
          ? `${doc.originalName} (tags=${JSON.stringify(doc.tags)})`
          : "MISSING"
      }`,
    );
  }

  return {
    user,
    applicant: {
      name: applicantName,
      email: applicantEmail,
      introduction,
    },
    foundDocs,
    missing,
    processing,
    allMedia,
    completedMedia,
    processingMedia,
  };
};

// ============================================================
// PREVIEW (no submission, no HubSpot write)
// ============================================================

export const previewAdmissionApplication = async ({
  userId,
  name: nameOverride,
  email: emailOverride,
  introduction: introductionOverride,
} = {}) => {
  const data = await resolveApplicationData({
    userId,
    name: nameOverride,
    email: emailOverride,
    introduction: introductionOverride,
  });

  if (data.error) {
    return { success: false, error: data.error, message: data.message };
  }

  const { applicant, foundDocs, missing, processing, allMedia } = data;

  console.log(
    `[Preview] user=${userId} email=${applicant.email} ready=${missing.length === 0}`,
  );

  // ---- Already-submitted guard ----
  let alreadySubmitted = false;
  let existingContactId = null;

  try {
    const existingContact = await findContactByEmail(applicant.email);

    if (existingContact) {
      existingContactId = existingContact.id;

      const existingDeals = await getContactAssociatedDeals(
        existingContact.id,
      );

      if (existingDeals.length > 0) {
        const pipeline = await getAdmissionPipeline();

        const deals = await Promise.all(
          existingDeals.map((d) =>
            getHubSpotDeal(d.id).catch(() => null),
          ),
        );

        alreadySubmitted = deals.some((deal) =>
          sameId(deal?.properties?.pipeline, pipeline?.id),
        );
      }
    }
  } catch (err) {
    console.warn(
      "[Preview] HubSpot pre-check failed:",
      err?.message || err,
    );
  }

  // ---- Format documents for the AI to render ----
  const documents = REQUIRED_DOC_TYPES
    .filter((type) => foundDocs[type])
    .map((type) => {
      const doc = foundDocs[type];
      const url = doc.cloudinaryUrl;

      return {
        type,
        label: DOC_LABELS[type],
        originalName: doc.originalName,
        url,
        isImage: isImageUrl(url),
        isPdf: isPdfUrl(url),
      };
    });

  // ---- No uploads ----
  if (allMedia.length === 0) {
    return {
      success: true,
      readyToSubmit: false,
      alreadySubmitted,
      applicant,
      documents: [],
      missing: [...REQUIRED_DOC_TYPES],
      missingLabels: REQUIRED_DOC_TYPES.map((t) => DOC_LABELS[t]),
      processing: [],
      noUploads: true,
      message:
        `You haven't uploaded any documents yet, so I can't prepare your application.\n\n` +
        `Here's what to do:\n\n` +
        `1. Open the Media Gallery from the sidebar.\n` +
        `2. Upload your CNIC, Matric Result, and FSc Result.\n` +
        `3. Wait ~10–20 seconds for AI analysis.\n` +
        `4. Come back and say "apply for admission" again.\n\n` +
        `Alternatively, use the admission form at /admission.`,
    };
  }

  // ---- Missing docs ----
  if (missing.length > 0) {
    const missingLabels = missing.map((m) => DOC_LABELS[m] || m);
    const pendingLabels = processing.map((m) => DOC_LABELS[m] || m);

    let message =
      `Here is your current application preview.\n\n` +
      `**Applicant**\n` +
      `- Name: ${applicant.name}\n` +
      `- Email: ${applicant.email}\n` +
      `- Message: ${applicant.introduction}\n\n` +
      `**Documents ready**\n` +
      (documents.length
        ? documents
            .map((d) => `- ${d.label}: ${d.originalName}`)
            .join("\n")
        : "- None yet") +
      `\n\n` +
      `**Still missing:** ${missingLabels.join(", ")}`;

    if (pendingLabels.length > 0) {
      message +=
        `\n\n(${pendingLabels.join(", ")} ${
          pendingLabels.length > 1 ? "are" : "is"
        } still being analyzed — please wait a moment.)`;
    } else {
      message +=
        `\n\nUpload the missing file${
          missing.length > 1 ? "s" : ""
        } in the Media Gallery, then say "preview my application" again.`;
    }

    return {
      success: true,
      readyToSubmit: false,
      alreadySubmitted,
      applicant,
      documents,
      missing,
      missingLabels,
      processing,
      message,
    };
  }

  // ---- Ready ----
  const docLines = documents
    .map(
      (d) =>
        `- **${d.label}:** ${d.originalName}\n  ${
          d.isImage
            ? `![${applicant.name} — ${d.label}](${d.url})`
            : `[${applicant.name} — ${d.label}](${d.url})`
        }`,
    )
    .join("\n");

  const message =
    `Here is your application preview — please review before submitting.\n\n` +
    `## Applicant Details\n` +
    `- **Full Name:** ${applicant.name}\n` +
    `- **Email:** ${applicant.email}\n` +
    `- **Message / Introduction:** ${applicant.introduction}\n\n` +
    `## Documents\n` +
    `${docLines}\n\n` +
    `---\n\n` +
    `Reply **"confirm"** to submit this application.\n\n` +
    `Or, if you'd like to change something, tell me:\n` +
    `- "change my name to ..."\n` +
    `- "use email ... instead"\n` +
    `- "change my message to ..."\n` +
    `- "let me upload a new file"\n\n` +
    `You can also add an introduction if you didn't provide one.`;

  return {
    success: true,
    readyToSubmit: true,
    alreadySubmitted,
    applicant,
    documents,
    missing: [],
    missingLabels: [],
    processing: [],
    message,
  };
};

// ============================================================
// ACTUAL SUBMIT
// ============================================================

export const checkAndAutoApplyAdmission = async ({
  userId,
  name: nameOverride,
  email: emailOverride,
  introduction: introductionOverride,
} = {}) => {
  const data = await resolveApplicationData({
    userId,
    name: nameOverride,
    email: emailOverride,
    introduction: introductionOverride,
  });

  if (data.error) {
    return { success: false, error: data.error, message: data.message };
  }

  const { user, applicant, foundDocs, missing, processing, allMedia } = data;

  console.log(
    `[Apply] user=${userId} email=${applicant.email} ready=${missing.length === 0}`,
  );

  // ---- HubSpot pre-check ----
  try {
    const existingContact = await findContactByEmail(applicant.email);

    if (existingContact) {
      const existingDeals = await getContactAssociatedDeals(
        existingContact.id,
      );

      if (existingDeals.length > 0) {
        const pipeline = await getAdmissionPipeline();

        const deals = await Promise.all(
          existingDeals.map((d) =>
            getHubSpotDeal(d.id).catch(() => null),
          ),
        );

        const inPipeline = deals.some((deal) =>
          sameId(deal?.properties?.pipeline, pipeline?.id),
        );

        if (inPipeline) {
          return {
            success: true,
            submitted: false,
            alreadySubmitted: true,
            contactId: existingContact.id,
            message:
              `You have already submitted an admission application with ${applicant.email}. ` +
              `Our team will contact you regarding its status. ` +
              `If you need to submit new documents, please use the admission form at /admission.`,
          };
        }
      }
    }
  } catch (err) {
    console.warn(
      "[Apply] HubSpot pre-check failed:",
      err?.message || err,
    );
  }

  // ---- Zero uploads ----
  if (allMedia.length === 0) {
    return {
      success: true,
      submitted: false,
      noUploads: true,
      missing: [...REQUIRED_DOC_TYPES],
      message:
        `You haven't uploaded any documents yet. ` +
        `Please upload your CNIC, Matric Result, and FSc Result to the Media Gallery ` +
        `(or use the admission form at /admission) before applying.`,
    };
  }

  // ---- Missing docs ----
  if (missing.length > 0) {
    const missingLabels = missing.map((m) => DOC_LABELS[m] || m);
    const pendingLabels = processing.map((m) => DOC_LABELS[m] || m);

    if (pendingLabels.length === missing.length) {
      return {
        success: true,
        submitted: false,
        missing,
        missingLabels,
        pendingLabels,
        message:
          `Your ${pendingLabels.join(", ")} ${
            pendingLabels.length > 1 ? "are" : "is"
          } still being analyzed by AI. ` +
          `Please wait a moment and say "apply for admission" again.`,
      };
    }

    return {
      success: true,
      submitted: false,
      missing,
      missingLabels,
      pendingLabels,
      message:
        `Missing required document${missing.length > 1 ? "s" : ""}: ` +
        `${missingLabels.join(", ")}. ` +
        `Please upload them via the Media Gallery, wait for AI analysis, ` +
        `then say "apply for admission" again.`,
    };
  }

  // ---- Build document payload ----
  const documents = REQUIRED_DOC_TYPES.map((type) => {
    const doc = foundDocs[type];

    return {
      documentType: type,
      cloudinaryUrl: doc.cloudinaryUrl,
      originalName: doc.originalName,
      validityStatus:
        doc.aiDetails?.physicalCondition ||
        doc.aiDetails?.validityStatus ||
        "unverified",
      confidence:
        typeof doc.aiDetails?.confidence === "number"
          ? doc.aiDetails.confidence
          : null,
      summary:
        doc.aiDetails?.summary || doc.aiDetails?.aiSummary || "",
      details: Array.isArray(doc.aiDetails?.keyFacts)
        ? doc.aiDetails.keyFacts
        : [],
    };
  });

  // ---- Submit ----
  let result;

  try {
    console.log(`[Apply] Submitting for ${applicant.email}`);

    result = await createHubSpotAdmissionApplication({
      name: applicant.name,
      email: applicant.email,
      message: applicant.introduction,
      profile: {
        aiScore: 0,
        aiSummary: "Auto-submitted application.",
        strengths: [],
        concerns: [],
      },
      documents,
    });

    console.log(
      `[Apply] HubSpot: contactId=${result?.contact?.id} dealId=${result?.deal?.id}`,
    );
  } catch (error) {
    console.error(
      "[Apply] HubSpot submit failed:",
      error?.message || error,
    );

    return {
      success: false,
      submitted: false,
      error: "hubspot_submit_failed",
      message:
        error?.message ||
        "Admission application could not be submitted. Please try again or use the admission form at /admission.",
    };
  }

  if (!result?.contact?.id || !result?.deal?.id) {
    return {
      success: false,
      submitted: false,
      error: "hubspot_incomplete",
      message:
        "Admission application could not be fully saved. Please try again or use the admission form at /admission.",
    };
  }

  // ---- Confirmation email ----
  let emailSent = false;

  try {
    await sendEmail({
      email: applicant.email,
      subject: "Admission Application Received",
      html: getAdmissionSubmissionTemplate({ name: applicant.name }),
    });
    emailSent = true;
    console.log(`[Apply] Confirmation email sent to ${applicant.email}`);
  } catch (err) {
    console.error(
      "[Apply] Confirmation email failed:",
      err?.message || err,
    );
  }

  const emailLine = emailSent
    ? `A confirmation email has been sent to ${applicant.email}.`
    : `We could not send the confirmation email, but your application was received.`;

  return {
    success: true,
    submitted: true,
    emailSent,
    application: {
      contactId: result.contact.id,
      dealId: result.deal.id,
      stage: result.stage,
    },
    message:
      `Your admission application has been submitted successfully. ` +
      `We used your uploaded CNIC, Matric Result, and FSc Result documents. ` +
      `${emailLine} ` +
      `Our team will review your application and contact you soon.`,
  };
};