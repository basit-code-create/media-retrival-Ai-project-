// import Groq from "groq-sdk";

// import { routeChatCompletion, getAvailableProviders } from "./aiRouter.js";

// import { AGENT_TOOLS } from "../services/tools/agentTools.js";
// import { executeAgentTool } from "../services/tools/toolExecutor.js";

// // ============================================================
// // CONFIGURATION
// // ============================================================

// const GROQ_VISION_MODEL = process.env.GROQ_VISION_MODEL || "qwen/qwen3.8-27b";

// const GROQ_CHAT_MODEL = process.env.GROQ_CHAT_MODEL || "openai/gpt-oss-20b";

// const GROQ_MODEL = GROQ_VISION_MODEL;

// const ANALYSIS_MAX_TOKENS = 900;
// const RERANK_MAX_TOKENS = 300;

// const CHAT_MAX_TOKENS_NORMAL = 800;
// const CHAT_MAX_TOKENS_SUPER_ADMIN = 2000;

// const MAX_AGENT_TOOL_STEPS = 4;
// const MAX_TOOL_RESULT_LENGTH = 16000;

// const MAX_EXTRACTED_TEXT = 3000;
// const MAX_METADATA_TEXT = 350;
// const MAX_CHAT_HISTORY = 3;
// const MAX_CHAT_CANDIDATES = 2;
// const MAX_CHAT_IMAGES = 1;

// // ------------------------------------------------------------
// // MEDIA RESULT LIMITS
// // ------------------------------------------------------------
// const MEDIA_LIMIT_SEARCH = 5;
// const MEDIA_LIMIT_LIST_ALL = 20;

// // ============================================================
// // REASONING EFFORT HELPER (kept for backwards compatibility)
// // ============================================================

// const reasoningEffortFor = (model) => {
//   if (typeof model !== "string") return "none";
//   return model.startsWith("openai/gpt-oss") ? "low" : "none";
// };

// // ============================================================
// // SUPER ADMIN SESSION (TTL Map)
// // ============================================================

// const SUPER_ADMIN_TTL_MS = 30 * 60 * 1000;

// const superAdminSessions = new Map();

// const setSuperAdminMode = (userId, on) => {
//   if (!userId) return;
//   const key = String(userId);
//   if (on) {
//     superAdminSessions.set(key, Date.now());
//   } else {
//     superAdminSessions.delete(key);
//   }
// };

// const isSuperAdminActive = (userId) => {
//   if (!userId) return false;
//   const key = String(userId);
//   const last = superAdminSessions.get(key);
//   if (!last) return false;
//   if (Date.now() - last > SUPER_ADMIN_TTL_MS) {
//     superAdminSessions.delete(key);
//     return false;
//   }
//   superAdminSessions.set(key, Date.now());
//   return true;
// };

// // ============================================================
// // SUPER ADMIN ACTIVATION DETECTION
// // ============================================================

// const isSuperAdminActivationQuery = (query) => {
//   if (typeof query !== "string") return false;
//   const clean = query.trim();

//   if (/\b(exit|leave|disable|close|stop|quit|cancel|end)\b/i.test(clean)) {
//     return false;
//   }

//   return /\bsuper\s*admin\s*mode\b/i.test(clean);
// };

// // ============================================================
// // SUPER ADMIN EXIT DETECTION
// // ============================================================

// const isSuperAdminExitQuery = (query) => {
//   if (typeof query !== "string") return false;
//   const clean = query.trim().toLowerCase();

//   if (
//     /\b(exit|leave|disable|close|stop|quit|cancel|end)\b.*\bsuper\s*admin\b/i.test(
//       clean,
//     )
//   ) {
//     return true;
//   }

//   if (/\bsuper\s*admin\s*(off|disable|disabled)\b/i.test(clean)) {
//     return true;
//   }

//   if (/\bnormal\s*mode\b/i.test(clean)) {
//     return true;
//   }

//   if (
//     /\bnormal\s*(user|chat|mode)\b/i.test(clean) ||
//     /\b(user|regular|standard)\s*mode\b/i.test(clean)
//   ) {
//     return true;
//   }

//   return false;
// };

// // ============================================================
// // HISTORY-BASED SUPER ADMIN DETECTION (last wins)
// // ============================================================

// const historyHasSuperAdminMode = (history) => {
//   if (!Array.isArray(history)) return false;

//   for (let i = history.length - 1; i >= 0; i -= 1) {
//     const message = history[i];
//     if (message?.role !== "assistant") continue;
//     if (typeof message?.content !== "string") continue;

//     const content = message.content.trim().toLowerCase();

//     if (content === "super admin mode") return true;
//     if (content.startsWith("exited super admin mode")) return false;
//   }

//   return false;
// };

// // ============================================================
// // LIST-ALL INTENT DETECTION
// // ============================================================

// const isListAllIntent = (query) => {
//   if (typeof query !== "string") return false;
//   const clean = query.trim();

//   if (!clean) return false;

//   if (
//     /\b(show|give|see|list|display|fetch|get|open|view)\b.{0,40}\b(all|every|everything|whole|entire|complete|full)\b.{0,40}\b(photos?|images?|media|pictures?|files?|uploads?|gallery|documents?|assets?|items?)\b/i.test(
//       clean,
//     )
//   ) {
//     return true;
//   }

//   if (
//     /\b(show|open|view|display)\s+(me\s+)?(my|the)\s+(whole\s+|entire\s+|complete\s+|full\s+)?(gallery|library)\b/i.test(
//       clean,
//     )
//   ) {
//     return true;
//   }

//   if (
//     /\blist\s+(everything|all\s+(my\s+)?(photos?|images?|media|files?|uploads?|documents?))\b/i.test(
//       clean,
//     )
//   ) {
//     return true;
//   }

//   if (
//     /\bwhat\s+(do\s+i\s+have|did\s+i\s+upload|have\s+i\s+uploaded|files\s+do\s+i\s+have)\b/i.test(
//       clean,
//     )
//   ) {
//     return true;
//   }

//   if (
//     /\ball\s+(my|the)\s+(photos?|images?|media|files?|uploads?|documents?)\b/i.test(
//       clean,
//     )
//   ) {
//     return true;
//   }

//   return false;
// };

// // ============================================================
// // APPLY INTENT DETECTION
// // ============================================================

// const isApplyIntent = (query) => {
//   if (typeof query !== "string") return false;
//   const clean = query.trim().toLowerCase();
//   if (!clean) return false;

//   if (
//     /\b(apply|submit|finish|complete|process|register|preview)\b.{0,30}\b(admission|application|admissions)\b/i.test(
//       clean,
//     )
//   ) {
//     return true;
//   }

//   if (/\bapply\s+(me|for\s+me)\b/i.test(clean)) {
//     return true;
//   }

//   if (
//     /\b(want\s+to|can\s+i|let\s+me|i'?d\s+like\s+to)\s+apply\b/i.test(clean)
//   ) {
//     return true;
//   }

//   if (
//     /\b(start|begin|initiate)\b.{0,20}\b(application|admission|apply)\b/i.test(
//       clean,
//     )
//   ) {
//     return true;
//   }

//   return false;
// };

// // ============================================================
// // "NOT FOUND" ANSWER DETECTION
// // ============================================================

// const NOT_FOUND_PATTERN =
//   /\b(could\s+not\s+find|couldn'?t\s+find|can'?t\s+find|cannot\s+find|did\s+not\s+find|didn'?t\s+find|not\s+available|not\s+found|no\s+matching|no\s+match|no\s+photos?|no\s+images?|no\s+results?|no\s+files?|no\s+media|no\s+pictures?|nothing\s+(matched|found)|unable\s+to\s+find|unable\s+to\s+locate|don'?t\s+have|do\s+not\s+have|haven'?t\s+uploaded|have\s+not\s+uploaded|no\s+uploaded|not\s+in\s+(your|the)\s+(library|gallery|system|collection|uploads?)|doesn'?t\s+(exist|appear)|does\s+not\s+(exist|appear)|aren'?t\s+any|isn'?t\s+any)\b/i;
// const SUBMISSION_CLAIM_PATTERN =
//   /(?:your\s+application\s+has\s+been\s+(?:successfully\s+)?submitted|application\s+submitted\s+successfully|successfully\s+submitted\s+your\s+(?:admission\s+)?application|i(?:\s+have|'ve)\s+submitted\s+your\s+(?:admission\s+)?application)/i;
// // ============================================================
// // CONFIRMATION-WORD DETECTION
// // ============================================================

// const CONFIRMATION_PATTERN =
//   /^(confirm|confirmed|submit|submit\s+it|yes|yep|yeah|yup|ok|okay|sure|go\s+ahead|proceed|do\s+it|looks\s+good|looks\s+correct|looks\s+right|approved|accept)$/i;
// // "apply" is a confirmation ONLY when a preview is already pending.
// const APPLY_CONFIRMATION_PATTERN =
//   /^(apply|apply\s+it|apply\s+now|please\s+apply|apply\s+please|yes\s+apply|go\s+apply|ok\s+apply|okay\s+apply)$/i;
// // ============================================================
// // PREVIEW-AWARE HISTORY DETECTION
// // ============================================================

// const historyHasPendingPreview = (history) => {
//   if (!Array.isArray(history) || history.length === 0) {
//     return false;
//   }

//   const recent = history.slice(-6);

//   for (let i = recent.length - 1; i >= 0; i -= 1) {
//     const message = recent[i];
//     if (message?.role !== "assistant") continue;
//     if (typeof message?.content !== "string") continue;

//     const content = message.content.toLowerCase();

//     if (
//       content.includes("submitted successfully") ||
//       content.includes("already submitted") ||
//       content.includes("already have an admission application")
//     ) {
//       return false;
//     }

//     if (
//       content.includes("application preview") ||
//       content.includes("preview —") ||
//       content.includes("preview -") ||
//       content.includes('reply **"confirm"**') ||
//       content.includes('reply "confirm"') ||
//       content.includes("ready to submit") ||
//       content.includes("confirm to submit") ||
//       content.includes("here is your application preview")
//     ) {
//       return true;
//     }
//   }

//   return false;
// };

// // ============================================================
// // GROQ CLIENT (kept for backwards compatibility)
// // ============================================================

// let groqClient = null;

// const getGroqClient = () => {
//   if (groqClient) return groqClient;

//   if (!process.env.GROQ_API_KEY) {
//     throw new Error("GROQ_API_KEY is not configured.");
//   }

//   groqClient = new Groq({
//     apiKey: process.env.GROQ_API_KEY,
//   });

//   return groqClient;
// };

// // ============================================================
// // GENERIC HELPERS
// // ============================================================

// const trimText = (value, maxLength) => {
//   if (typeof value !== "string") return "";
//   return value.trim().slice(0, maxLength);
// };

// // ------------------------------------------------------------
// // APOSTROPHE / QUOTE NORMALIZATION
// // ------------------------------------------------------------

// const normalizeApostrophes = (value) => {
//   if (typeof value !== "string") return "";

//   return value
//     .replace(/[\u2018\u2019\u201A\u201B\u2039\u203A\u2032]/g, "'")
//     .replace(/[\u201C\u201D\u201E\u201F\u00AB\u00BB\u2033]/g, '"');
// };

// // ------------------------------------------------------------
// // STRIP INLINE MARKDOWN IMAGES
// // ------------------------------------------------------------
// //
// // When the model writes its answer, it often includes markdown
// // image syntax like:
// //
// //     ![Cat](https://res.cloudinary.com/.../cat.jpg)
// //
// // If we ALSO attach the same media through `selectedMediaIds`,
// // the frontend renders it twice — once inside the text bubble
// // and once as a separate ImageResult card below.
// //
// // This helper strips inline markdown images from the text
// // answer so the two paths never duplicate.
// //
// // Links `[label](url)` and plain text are preserved.
// // ------------------------------------------------------------

// const stripInlineImages = (answer) => {
//   if (typeof answer !== "string") return "";

//   return answer
//     .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
//     .replace(/[ \t]+\n/g, "\n")
//     .replace(/\n{3,}/g, "\n\n")
//     .trim();
// };

// const answerIndicatesNotFound = (answer) => {
//   if (typeof answer !== "string") return false;
//   const normalized = normalizeApostrophes(answer);
//   return NOT_FOUND_PATTERN.test(normalized);
// };
// const isConfirmationWord = (query, options = {}) => {
//   if (typeof query !== "string") return false;

//   const normalized = normalizeApostrophes(query)
//     .trim()
//     .replace(/[.!?,;:]+$/g, "")
//     .trim();

//   if (!normalized) return false;

//   if (CONFIRMATION_PATTERN.test(normalized)) return true;

//   if (
//     options.hasPendingPreview &&
//     APPLY_CONFIRMATION_PATTERN.test(normalized)
//   ) {
//     return true;
//   }

//   return false;
// };

// const cleanStringArray = (value, maxItems = 30) => {
//   if (!Array.isArray(value)) return [];

//   return [
//     ...new Set(
//       value
//         .filter((item) => typeof item === "string")
//         .map((item) => item.trim())
//         .filter(Boolean),
//     ),
//   ].slice(0, maxItems);
// };

// const cleanTags = (tags) => {
//   return cleanStringArray(tags, 30)
//     .map((tag) => tag.toLowerCase())
//     .filter(Boolean);
// };

// const parseJson = (rawContent, label) => {
//   if (!rawContent) {
//     throw new Error(`Groq returned an empty ${label} response.`);
//   }

//   try {
//     return JSON.parse(rawContent);
//   } catch (error) {
//     console.error(`[Groq ${label} JSON Parse Error]:`, error.message);
//     console.error(`[Groq ${label} Raw Response]:`, rawContent);
//     throw new Error(`Groq returned invalid JSON for ${label}.`);
//   }
// };

// // ============================================================
// // EMPTY AI METADATA
// // ============================================================

// const emptyAiMetadata = () => ({
//   documentType: "image",
//   summary: "",
//   extractedText: "",
//   scene: "",
//   itemCategory: "",
//   itemNameOrModel: "",
//   physicalCondition: "",
//   primaryColor: "",
//   keyFeatures: [],
//   defectsOrFlaws: [],
//   objects: [],
//   people: [],
//   animals: [],
//   colors: [],
//   actions: [],
//   locations: [],
//   skills: [],
//   education: [],
//   experience: [],
//   projects: [],
//   certifications: [],
//   technologies: [],
//   contactInfo: [],
//   dates: [],
//   keyFacts: [],
//   tags: [],
//   model: GROQ_MODEL,
// });

// // ============================================================
// // AI ANALYSIS JSON SCHEMA
// // ============================================================

// const AI_ANALYSIS_SCHEMA = {
//   type: "object",
//   additionalProperties: false,
//   properties: {
//     documentType: { type: "string" },
//     summary: { type: "string" },
//     extractedText: { type: "string" },
//     scene: { type: "string" },
//     itemCategory: { type: "string" },
//     itemNameOrModel: { type: "string" },
//     physicalCondition: { type: "string" },
//     primaryColor: { type: "string" },
//     keyFeatures: { type: "array", items: { type: "string" } },
//     defectsOrFlaws: { type: "array", items: { type: "string" } },
//     objects: { type: "array", items: { type: "string" } },
//     people: { type: "array", items: { type: "string" } },
//     animals: { type: "array", items: { type: "string" } },
//     colors: { type: "array", items: { type: "string" } },
//     actions: { type: "array", items: { type: "string" } },
//     locations: { type: "array", items: { type: "string" } },
//     skills: { type: "array", items: { type: "string" } },
//     education: { type: "array", items: { type: "string" } },
//     experience: { type: "array", items: { type: "string" } },
//     projects: { type: "array", items: { type: "string" } },
//     certifications: { type: "array", items: { type: "string" } },
//     technologies: { type: "array", items: { type: "string" } },
//     contactInfo: { type: "array", items: { type: "string" } },
//     dates: { type: "array", items: { type: "string" } },
//     keyFacts: { type: "array", items: { type: "string" } },
//     tags: { type: "array", items: { type: "string" } },
//   },
//   required: [
//     "documentType",
//     "summary",
//     "extractedText",
//     "scene",
//     "itemCategory",
//     "itemNameOrModel",
//     "physicalCondition",
//     "primaryColor",
//     "keyFeatures",
//     "defectsOrFlaws",
//     "objects",
//     "people",
//     "animals",
//     "colors",
//     "actions",
//     "locations",
//     "skills",
//     "education",
//     "experience",
//     "projects",
//     "certifications",
//     "technologies",
//     "contactInfo",
//     "dates",
//     "keyFacts",
//     "tags",
//   ],
// };

// // ============================================================
// // ANALYZE UPLOADED IMAGE / DOCUMENT IMAGE
// // ============================================================

// export const analyzeImageWithGroq = async (imageUrl) => {
//   if (!imageUrl || typeof imageUrl !== "string") {
//     throw new Error("A valid image URL is required.");
//   }

//   const response = await routeChatCompletion({
//     groqModel: GROQ_VISION_MODEL,
//     preferVision: true,

//     messages: [
//       {
//         role: "system",
//         content: `
// You are the universal intelligence engine for a private media and asset library.

// Analyze any uploaded image or document accurately.

// When the image contains a physical product, gadget, vehicle, furniture, apparel, or tangible item:

// - Determine itemCategory.
// - Identify itemNameOrModel when visible.
// - Evaluate physicalCondition objectively.
// - Extract keyFeatures.
// - Note visible defectsOrFlaws.
// - If a field does not apply, return an empty string or empty array.

// For documents and text images:

// - Extract visible text.
// - Extract names.
// - Extract titles.
// - Extract organizations.
// - Extract important facts.
// - Extract dates.
// - Extract education, skills, experience, certifications and technologies when present.

// ============================
// SPECIAL RULES FOR ADMISSION DOCUMENTS
// ============================

// If the image is one of the following admission documents, you MUST
// set the "documentType" field to the exact value shown below and
// add the SAME value to the "tags" array. Do NOT add any other
// admission-document tag.

// - "cnic"
//     Pakistani National Identity Card (front OR back).
//     Visual cues: NADRA logo, green/blue/teal color scheme,
//     CNIC number in XXXXX-XXXXXXX-X format, "National Identity
//     Card" heading, Urdu + English text, front or back side.
//     → tags must include: "cnic"
//     → tags must NOT include: "matric", "fsc", "intermediate",
//       "matriculation", "ssc", "hssc", "10th", "12th"

// - "matric"
//     Matriculation / SSC / 10th grade result card OR certificate.
//     Visual cues: "Matriculation", "SSC", "Secondary School",
//     "10th Class", "Board of Intermediate and Secondary Education"
//     combined with an SSC/10th label, ONLY one paper set at 10th
//     level, subjects for 10th grade.
//     → tags must include: "matric"
//     → tags must NOT include: "cnic", "nic", "fsc",
//       "intermediate", "hssc", "12th"

// - "fsc"
//     FSc / Intermediate / HSSC / 12th grade result card OR certificate.
//     Visual cues: "Intermediate", "HSSC", "FSc", "Higher Secondary",
//     "12th Class", "Board of Intermediate and Secondary Education"
//     combined with an HSSC/12th label, "Part I / Part II", subjects
//     for 11th-12th grade.
//     → tags must include: "fsc"
//     → tags must NOT include: "cnic", "nic", "matric",
//       "matriculation", "ssc", "10th"

// - "other-document"
//     Any other official document (passport, license, unrelated
//     transcript, certificate from an unrelated institution).
//     → tags may include "document", "certificate", etc.
//     → do NOT add cnic/matric/fsc tags.

// - "image"
//     Any non-document image: photo, screenshot without a document,
//     product picture, meme, chart, etc.
//     → do NOT add cnic/matric/fsc tags.

// STRICT TAGGING RULES:

// 1. A file named "fsc test1.jpg" or containing "fsc" is an FSc
//    document, NOT Matric, even if it also says "Result Card".

// 2. A result card labeled "Intermediate" or "HSSC" is FSc.

// 3. A result card labeled "Matriculation" or "SSC" is Matric.

// 4. If you are not 100% sure which document type a file is,
//    set documentType to "other-document" and DO NOT add any
//    cnic/matric/fsc tag. It is better to under-tag than to
//    mistag.

// 5. NEVER assign more than one admission-document tag to a
//    single file. A file is EITHER cnic, OR matric, OR fsc —
//    never two of them.

// Return ONLY the required JSON structure.
//         `.trim(),
//       },
//       {
//         role: "user",
//         content: [
//           {
//             type: "text",
//             text: "Analyze this uploaded media carefully and extract universal structured facts.",
//           },
//           {
//             type: "image_url",
//             image_url: { url: imageUrl },
//           },
//         ],
//       },
//     ],

//     temperature: 0,
//     max_tokens: ANALYSIS_MAX_TOKENS,

//     response_format: {
//       type: "json_schema",
//       json_schema: {
//         name: "media_analysis",
//         strict: true,
//         schema: AI_ANALYSIS_SCHEMA,
//       },
//     },
//   });

//   const rawContent = response?.choices?.[0]?.message?.content;

//   const parsed = parseJson(rawContent, "image/document analysis");

//   return {
//     documentType: trimText(parsed.documentType, 100) || "image",
//     summary: trimText(parsed.summary, 2000),
//     extractedText: trimText(parsed.extractedText, MAX_EXTRACTED_TEXT),
//     scene: trimText(parsed.scene, 1000),
//     itemCategory: trimText(parsed.itemCategory, 100),
//     itemNameOrModel: trimText(parsed.itemNameOrModel, 150),
//     physicalCondition: trimText(parsed.physicalCondition, 200),
//     primaryColor: trimText(parsed.primaryColor, 50),
//     keyFeatures: cleanStringArray(parsed.keyFeatures, 20),
//     defectsOrFlaws: cleanStringArray(parsed.defectsOrFlaws, 20),
//     objects: cleanStringArray(parsed.objects, 30),
//     people: cleanStringArray(parsed.people, 20),
//     animals: cleanStringArray(parsed.animals, 20),
//     colors: cleanStringArray(parsed.colors, 20),
//     actions: cleanStringArray(parsed.actions, 20),
//     locations: cleanStringArray(parsed.locations, 20),
//     skills: cleanStringArray(parsed.skills, 30),
//     education: cleanStringArray(parsed.education, 20),
//     experience: cleanStringArray(parsed.experience, 30),
//     projects: cleanStringArray(parsed.projects, 30),
//     certifications: cleanStringArray(parsed.certifications, 20),
//     technologies: cleanStringArray(parsed.technologies, 40),
//     contactInfo: cleanStringArray(parsed.contactInfo, 20),
//     dates: cleanStringArray(parsed.dates, 30),
//     keyFacts: cleanStringArray(parsed.keyFacts, 40),
//     tags: cleanTags(parsed.tags),
//     model: GROQ_VISION_MODEL,
//   };
// };

// // ============================================================
// // BUILD SEARCHABLE MEDIA KNOWLEDGE
// // ============================================================

// export const buildMediaKnowledgeText = (metadata) => {
//   if (!metadata || typeof metadata !== "object") return "";

//   const sections = [
//     ["Document type", metadata.documentType],
//     ["Summary", metadata.summary],
//     ["Scene", metadata.scene],
//     ["Item Category", metadata.itemCategory],
//     ["Item Name or Model", metadata.itemNameOrModel],
//     ["Physical Condition", metadata.physicalCondition],
//     ["Primary Color", metadata.primaryColor],
//     ["Key Features", metadata.keyFeatures],
//     ["Defects or Flaws", metadata.defectsOrFlaws],
//     ["Objects", metadata.objects],
//     ["People", metadata.people],
//     ["Animals", metadata.animals],
//     ["Colors", metadata.colors],
//     ["Actions", metadata.actions],
//     ["Locations", metadata.locations],
//     ["Extracted text", metadata.extractedText],
//     ["Skills", metadata.skills],
//     ["Education", metadata.education],
//     ["Experience", metadata.experience],
//     ["Projects", metadata.projects],
//     ["Certifications", metadata.certifications],
//     ["Technologies", metadata.technologies],
//     ["Contact information", metadata.contactInfo],
//     ["Dates", metadata.dates],
//     ["Key facts", metadata.keyFacts],
//     ["Tags", metadata.tags],
//   ];

//   return sections
//     .filter(([, value]) => {
//       if (Array.isArray(value)) return value.length > 0;
//       return typeof value === "string" && value.trim().length > 0;
//     })
//     .map(([label, value]) => {
//       const normalized = Array.isArray(value) ? value.join("; ") : value;
//       return `${label}: ${normalized}`;
//     })
//     .join("\n")
//     .slice(0, MAX_EXTRACTED_TEXT + 4000);
// };

// // ============================================================
// // GROQ MEDIA RERANKING
// // ============================================================

// export const rerankMediaResultsWithGroq = async (query, candidates) => {
//   if (!query || typeof query !== "string") {
//     throw new Error("A valid search query is required.");
//   }

//   if (!Array.isArray(candidates) || candidates.length === 0) {
//     return [];
//   }

//   const candidateData = candidates.map((item) => ({
//     id: item._id.toString(),
//     originalName:
//       typeof item.originalName === "string" ? item.originalName : "",
//     summary: trimText(item.aiSummary || item.description, 1000),
//     itemCategory: trimText(item.aiDetails?.itemCategory, 80),
//     itemNameOrModel: trimText(item.aiDetails?.itemNameOrModel, 100),
//     physicalCondition: trimText(item.aiDetails?.physicalCondition, 100),
//     keyFeatures: cleanStringArray(item.aiDetails?.keyFeatures, 10),
//     defectsOrFlaws: cleanStringArray(item.aiDetails?.defectsOrFlaws, 10),
//     extractedText: trimText(item.extractedText, 1000),
//   }));

//   const response = await routeChatCompletion({
//     groqModel: GROQ_CHAT_MODEL,
//     preferVision: false,

//     messages: [
//       {
//         role: "system",
//         content:
//           "Score every candidate from 0.0 to 1.0 based on semantic relevance. Return ONLY JSON.",
//       },
//       {
//         role: "user",
//         content: `Query: "${query.trim()}"\nCandidates: ${JSON.stringify(
//           candidateData,
//         )}`,
//       },
//     ],

//     temperature: 0,
//     max_tokens: RERANK_MAX_TOKENS,

//     response_format: {
//       type: "json_schema",
//       json_schema: {
//         name: "media_reranking",
//         strict: true,
//         schema: {
//           type: "object",
//           additionalProperties: false,
//           properties: {
//             results: {
//               type: "array",
//               items: {
//                 type: "object",
//                 additionalProperties: false,
//                 properties: {
//                   id: { type: "string" },
//                   relevance: { type: "number" },
//                 },
//                 required: ["id", "relevance"],
//               },
//             },
//           },
//           required: ["results"],
//         },
//       },
//     },
//   });

//   const rawContent = response?.choices?.[0]?.message?.content;
//   const parsed = parseJson(rawContent, "media reranking");

//   if (!Array.isArray(parsed.results)) return [];

//   const candidateMap = new Map(
//     candidates.map((item) => [item._id.toString(), item]),
//   );

//   const rerankedResults = [];
//   const includedIds = new Set();

//   for (const rankedItem of parsed.results) {
//     if (!rankedItem || typeof rankedItem.id !== "string") continue;

//     const candidate = candidateMap.get(rankedItem.id);

//     if (!candidate || includedIds.has(rankedItem.id)) continue;

//     const relevance =
//       typeof rankedItem.relevance === "number"
//         ? Math.max(0, Math.min(1, rankedItem.relevance))
//         : 0;

//     rerankedResults.push({ ...candidate, groqRelevance: relevance });
//     includedIds.add(rankedItem.id);
//   }

//   for (const candidate of candidates) {
//     const id = candidate._id.toString();
//     if (!includedIds.has(id)) {
//       rerankedResults.push({ ...candidate, groqRelevance: 0 });
//     }
//   }

//   return rerankedResults;
// };

// // ============================================================
// // COMPACT CHAT HISTORY
// // ============================================================

// const compactHistory = (history) => {
//   if (!Array.isArray(history)) return [];

//   return history
//     .slice(-MAX_CHAT_HISTORY)
//     .map((message) => ({
//       role: message.role === "assistant" ? "assistant" : "user",
//       content: trimText(message.content, 800),
//     }))
//     .filter((message) => message.content);
// };

// // ============================================================
// // COMPACT MEDIA CANDIDATE
// // ============================================================

// const compactCandidate = (item) => ({
//   id: item?._id?.toString?.() || item?.id || "",
//   originalName: typeof item?.originalName === "string" ? item.originalName : "",
//   cloudinaryUrl:
//     typeof item?.cloudinaryUrl === "string" ? item.cloudinaryUrl : "",
//   summary: trimText(item?.aiSummary || item?.description, 350),
//   documentType: trimText(item?.aiDetails?.documentType, 60),
//   itemCategory: trimText(item?.aiDetails?.itemCategory, 60),
//   itemNameOrModel: trimText(item?.aiDetails?.itemNameOrModel, 80),
//   physicalCondition: trimText(item?.aiDetails?.physicalCondition, 80),
//   extractedText: trimText(item?.extractedText, MAX_METADATA_TEXT),
//   tags: cleanTags(item?.tags),
// });

// // ============================================================
// // COMPACT SEARCH TOOL RESULT
// // ============================================================

// const compactToolSearchResult = (result, maxResults = 5) => {
//   if (!result || !Array.isArray(result.results)) {
//     return {
//       success: result?.success !== false,
//       message: result?.message || "",
//     };
//   }

//   return {
//     success: result.success !== false,
//     query: trimText(result.query, 250),
//     count: Number(result.count) || 0,

//     results: result.results.slice(0, maxResults).map((item) => ({
//       id: typeof item?.id === "string" ? item.id : "",
//       originalName:
//         typeof item?.originalName === "string" ? item.originalName : "",
//       summary: trimText(item?.aiSummary || item?.description, 350),
//       documentType: trimText(item?.aiDetails?.documentType, 60),
//       itemCategory: trimText(item?.aiDetails?.itemCategory, 60),
//       itemNameOrModel: trimText(item?.aiDetails?.itemNameOrModel, 80),
//       physicalCondition: trimText(item?.aiDetails?.physicalCondition, 80),
//       extractedText: trimText(item?.extractedText, 450),
//       tags: cleanStringArray(item?.tags, 8),
//       hybridScore:
//         typeof item?.hybridScore === "number" ? item.hybridScore : null,
//     })),
//   };
// };

// // ============================================================
// // COMPACT TOOL RESULT
// // ============================================================
// const compactAdminApplication = (item) => {
//   if (!item || typeof item !== "object") return null;

//   const contact = item.contact || {};
//   const aiSummary = contact.aiSummary || {};

//   const summaryText =
//     typeof aiSummary.summary === "string"
//       ? aiSummary.summary.slice(0, 350)
//       : "";

//   const strengths = Array.isArray(aiSummary.strengths)
//     ? aiSummary.strengths.filter((s) => typeof s === "string").slice(0, 4)
//     : [];

//   const concerns = Array.isArray(aiSummary.concerns)
//     ? aiSummary.concerns.filter((s) => typeof s === "string").slice(0, 4)
//     : [];

//   const documents = Array.isArray(aiSummary.documents)
//     ? aiSummary.documents.slice(0, 6).map((doc) => ({
//         type: doc?.type || "",
//         fileName: doc?.fileName || "",
//         validityStatus: doc?.validityStatus || "",
//         confidence: doc?.confidence ?? null,
//         summary:
//           typeof doc?.summary === "string" ? doc.summary.slice(0, 180) : "",
//       }))
//     : [];

//   return {
//     applicationId: item.applicationId || "",
//     status: item.status || "",
//     statusId: item.statusId || "",
//     createdAt: item.createdAt || null,
//     name: contact.name || "",
//     email: contact.email || "",
//     aiScore: contact.aiScore ?? "",
//     aiSummary: {
//       score: aiSummary.score ?? null,
//       summary: summaryText,
//       strengths,
//       concerns,
//       documents,
//     },
//     documentUrls: contact.documents || null,
//   };
// };

// const compactAdminToolResult = (result, maxResults = 10) => {
//   if (!result || !Array.isArray(result.applications)) {
//     return result;
//   }

//   return {
//     success: result.success !== false,
//     mode: result.mode || "super_admin",
//     status: result.status || "all",
//     search: result.search || "",
//     count: result.count || 0,
//     total: result.total || 0,
//     hasMore: Boolean(result.hasMore),
//     nextAfter: result.nextAfter || null,
//     applications: result.applications
//       .slice(0, maxResults)
//       .map(compactAdminApplication)
//       .filter(Boolean),
//   };
// };

// const compactToolResult = (toolName, result) => {
//   const maxResults =
//     toolName === "list_all_media" ? MEDIA_LIMIT_LIST_ALL : MEDIA_LIMIT_SEARCH;

//   const compacted =
//     toolName === "search_documents" || toolName === "list_all_media"
//       ? compactToolSearchResult(result, maxResults)
//       : toolName === "get_all_admission_applications"
//         ? compactAdminToolResult(result, 10)
//         : result;

//   const serialized = JSON.stringify(compacted);

//   if (serialized.length <= MAX_TOOL_RESULT_LENGTH) {
//     return compacted;
//   }

//   return {
//     success: compacted?.success !== false,
//     truncated: true,
//     message: "Only a compact portion of the tool result was returned.",
//     preview: serialized.slice(0, MAX_TOOL_RESULT_LENGTH),
//   };
// };

// // ============================================================
// // EXTRACT MEDIA FROM TOOL RESULTS
// // ============================================================

// const extractToolMedia = (toolResults = []) => {
//   const media = [];

//   let usedListAll = false;
//   let usedSearch = false;

//   for (const item of toolResults) {
//     if (item?.name !== "search_documents" && item?.name !== "list_all_media") {
//       continue;
//     }

//     if (item.name === "list_all_media") usedListAll = true;
//     if (item.name === "search_documents") usedSearch = true;

//     const results = item?.result?.results;

//     if (!Array.isArray(results)) continue;

//     for (const mediaItem of results) {
//       if (!mediaItem || typeof mediaItem.id !== "string") continue;

//       media.push({
//         id: mediaItem.id,
//         originalName: mediaItem.originalName || "",
//         cloudinaryUrl: mediaItem.cloudinaryUrl || "",
//         summary: mediaItem.summary || mediaItem.aiSummary || "",
//         documentType: mediaItem.documentType || "",
//         itemCategory: mediaItem.itemCategory || "",
//         itemNameOrModel: mediaItem.itemNameOrModel || "",
//         physicalCondition: mediaItem.physicalCondition || "",
//         extractedText: trimText(mediaItem.extractedText, 400),
//         tags: Array.isArray(mediaItem.tags) ? mediaItem.tags.slice(0, 8) : [],
//         hybridScore:
//           typeof mediaItem.hybridScore === "number"
//             ? mediaItem.hybridScore
//             : null,
//       });
//     }
//   }

//   return {
//     media: [...new Map(media.map((item) => [item.id, item])).values()],
//     usedListAll,
//     usedSearch,
//   };
// };

// // ============================================================
// // GET NORMAL TOOLS
// // ============================================================

// const getNormalTools = () => {
//   return AGENT_TOOLS.filter((tool) => {
//     const name = tool?.function?.name;
//     return (
//       name === "search_documents" ||
//       name === "list_all_media" ||
//       name === "get_specific_photo" ||
//       name === "get_admission_requirements" ||
//       name === "get_hubspot_contact" ||
//       name === "preview_admission_application" ||
//       name === "apply_self"
//     );
//   });
// };

// // ============================================================
// // GET SUPER ADMIN TOOLS
// // ============================================================

// const getSuperAdminTools = () => {
//   return AGENT_TOOLS.filter(
//     (tool) => tool?.function?.name === "get_all_admission_applications",
//   );
// };

// // ============================================================
// // AGENT SYSTEM PROMPT
// // ============================================================

// const getAgentSystemPrompt = (superAdminMode) => {
//   if (superAdminMode) {
//     return `
// You are operating in SUPER ADMIN MODE.

// The user has explicitly switched into Super Admin Mode.

// Your job is to manage and inspect admission applications stored in HubSpot.

// AVAILABLE CAPABILITY:

// get_all_admission_applications

// Use it when the user asks about admission applications,
// applicants, statuses, AI scores, AI summaries, or documents.

// ============================
// DOCUMENT PRESENTATION RULES
// ============================

// Every application returned by the tool includes:

//   contact.documents.cnicUrls     (array of document objects)
//   contact.documents.matricUrls   (array of document objects)
//   contact.documents.fscUrls      (array of document objects)
//   contact.documents.summary      (counts per type)

// Each document object has this exact shape:

//   {
//     url:   "https://...",
//     isPdf: true | false,
//     kind:  "pdf" | "image"
//   }

// ============================
// HARD RULES — NON NEGOTIABLE
// ============================

// You MUST render EVERY document in the tool result. Not one.
// Not two. Every. Single. One.

// If contact.documents.cnicUrls has 2 entries, you render 2 CNIC
// lines. If it has 3, you render 3. Same for matric and fsc.

// You MUST NEVER skip a document.
// You MUST NEVER invent a document.
// You MUST NEVER wrap markdown inside backticks.
// You MUST NEVER print a raw URL as visible text.

// ============================
// HOW TO RENDER EACH DOCUMENT
// ============================

// 1. IMAGE documents (kind === "image" or isPdf === false):

//    Use markdown IMAGE syntax so the browser displays it:

//      ![Applicant Name — Document Type](URL)

//    Examples:
//      ![Rao Basit — FSc Result](https://res.cloudinary.com/.../fsc.jpg)
//      ![Abdul Hanan — Matric Result](https://res.cloudinary.com/.../matric.jpg)

// 2. PDF documents (kind === "pdf" or isPdf === true):

//    Use markdown LINK syntax — NEVER image syntax:

//      [Applicant Name — Document Type (PDF)](URL)

//    ⚠️ CRITICAL: Using ![]() on a PDF causes a broken-image icon
//    in the browser. NEVER use ![]() for isPdf === true.

//    Correct:
//      [Rao Basit — CNIC (PDF)](https://res.cloudinary.com/.../cnic.pdf)

//    WRONG (causes broken icon):
//      ![Rao Basit — CNIC](https://res.cloudinary.com/.../cnic.pdf)

// ============================
// IF contact.documents IS MISSING OR NULL
// ============================

// Some contacts have no document URLs on file. When this happens,
// render the Documents section as:

//   **Documents:** No document URLs on record.

// Do NOT invent documents. Do NOT crash. Continue with the next
// applicant.

// ============================
// RESPONSE STRUCTURE
// ============================

// For each applicant, output EXACTLY this layout:

//   ## {N}. {Applicant Name}

//   - **Application ID:** {id}
//   - **Status:** {status}
//   - **Submitted:** {date}
//   - **Email:** {email}
//   - **AI Score:** {score}
//   - **AI Summary:** {summary}

//   **Documents:**

//   {every document markdown, one per line, in the order:
//    CNIC 1, CNIC 2, ..., Matric 1, Matric 2, ..., FSc 1, FSc 2, ...}

// Use a blank line between applicants. Keep answers scannable.
// Do NOT summarize the documents ("2 CNICs and 1 FSc") — render
// the markdown for each one so the user can click / view them.
// ============================
// GENERAL RULES
// ============================

// 1. Use real HubSpot data only.
// 2. Never invent an applicant, application, or document.
// 3. "show all applications" → status="all".
// 4. Filter by status when the user asks for one.
// 5. If hasMore=true and the user wants ALL results,
//    reuse nextAfter when calling the tool again.
// 6. Never reveal API keys or backend implementation details.
// 7. Never use normal media search while in Super Admin Mode.
// `.trim();
//   }

//   return `
// You are an AI agent with access to the user's private media library.

// =====================
// ADMISSION FLOW — TWO PHASES
// =====================

// The admission flow is ALWAYS two-phase:

//   PHASE 1  →  preview_admission_application  (read-only, safe)
//   PHASE 2  →  apply_self                     (submits to HubSpot)

// You MUST ALWAYS run PHASE 1 first. Never jump straight to PHASE 2
// on the user's first apply request. The user has a right to review
// and change their name, email, and message before submission.

// =============================
// 1. preview_admission_application
// =============================

// Use whenever the user wants to APPLY, SUBMIT, PREVIEW, or FINISH
// an admission application:
//   - "apply for admission"
//   - "apply me"
//   - "I want to apply"
//   - "submit my application"
//   - "finish my admission"
//   - "can I apply"
//   - "process my admission"
//   - "preview my application"
//   - "show me what will be submitted"

// This tool is READ-ONLY — it does NOT submit anything.
// It returns the full preview including name, email, message, and
// every uploaded document as a markdown image / link.

// STEPS:
//   a. Call preview_admission_application with NO arguments
//      (unless the user provided overrides, see below).
//   b. Render the returned 'message' field VERBATIM.
//   c. Do NOT submit anything yet.
//   d. Wait for the user's next message.

// OVERRIDES:
//   Only pass overrides if the user explicitly says so:
//     "apply with name X"       → { name: "X" }
//     "use email y@z.com"       → { email: "y@z.com" }
//     "change my message to..." → { introduction: "..." }
//   Any override should RE-RUN the preview so the user sees the
//   updated information BEFORE submitting.

// =============================
// 2. apply_self
// =============================

// ⚠️ HARD RULES — VIOLATIONS WILL BE BLOCKED BY THE RUNTIME:

//   - NEVER call apply_self on the FIRST apply request.
//   - NEVER call apply_self before the user has SEEN a preview.
//   - ONLY call apply_self AFTER the user has replied with an
//     explicit confirmation word:
//       "confirm", "submit", "submit it", "yes", "ok", "okay",
//       "sure", "go ahead", "proceed", "do it", "looks good",
//       "looks correct", "looks right", "approved", "accept"
//   - Pass the SAME name/email/introduction overrides that were
//     used in the last preview, if any.
//   - NEVER call apply_self twice in the same turn.

// If you call apply_self too early, the runtime will reject the
// call and reply with { error: "preview_required" }. You MUST then
// call preview_admission_application instead.

// HOW TO RESPOND BASED ON THE TOOL RESULT:

//   - submitted=true, emailSent=true
//       → Congrats + mention the confirmation email was sent.

//   - submitted=true, emailSent=false
//       → Congrats + mention the email could not be sent but the
//         application was received.

//   - alreadySubmitted=true
//       → Politely inform them they already have an application.

//   - missing=[...]
//       → Relay the tool's 'message' field VERBATIM.

//   - noUploads=true
//       → Relay the tool's 'message' field VERBATIM.

// NEVER invent an application ID, deal ID, contact ID, or status.
// NEVER claim submission succeeded unless submitted=true was
// returned.

// =============================
// 3. get_admission_requirements
// =============================
// Use when the user asks WHAT is needed BEFORE they try to apply.

// =============================
// 4. get_specific_photo
// =============================
// Use when the user points to ONE specific item by:
//   - file name ("invoice.png", "my resume")
//   - tag ("the cnic one", "that beach photo")
//   - an explicit singular reference ("show me MY cnic")

// Return exactly that single item if found.

// If the item is NOT found, DO NOT fall back to search_documents
// or list_all_media in the same turn. Simply say it was not found
// and ask the user for a different name.

// =============================
// 5. list_all_media
// =============================
// Use when the user wants to BROWSE or see EVERYTHING:
//   - "show me all my photos"
//   - "show me all my gallery photos"
//   - "list everything I uploaded"
//   - "show me the whole gallery"
//   - "what files do I have"
// ALWAYS use list_all_media for these — never search_documents.

// =============================
// 6. search_documents
// =============================
// Use when the user is searching for something specific by
// description ("find a photo of a red car", "photos with cats").

// CRITICAL RELEVANCE RULE:
//   - Vector search ALWAYS returns top-N results, even when
//     nothing actually matches.
//   - Look at the returned candidate summaries. If NONE of them
//     actually match the user's request, you MUST reply that
//     nothing matched and MUST NOT imply that any of the returned
//     items are relevant.
//   - Example: user asks for "a blue elephant photo". If the
//     returned candidates are cars, receipts, and dogs, respond:
//     "I couldn't find any photo of a blue elephant in your
//     library." — do NOT describe the cars or dogs.

// =============================
// 7. get_hubspot_contact
// =============================
// Use when the user asks for their saved HubSpot contact, AI score,
// AI summary, or stored personal info.

// =====================
// GENERAL RULES
// =====================
// - Never claim a user applied for admission unless apply_self
//   actually returned submitted=true.
// - Never reveal API keys or backend implementation details.
// - Keep responses concise unless the user asks for detail.
// - If a tool returns no results, be honest — do not fabricate.
// `.trim();
// };

// // ============================================================
// // CHAT
// // ============================================================

// export const answerChatWithGroq = async ({
//   query,
//   history = [],
//   candidates = [],
//   userId = null,
// }) => {
//   if (!query || typeof query !== "string") {
//     throw new Error("A valid chat query is required.");
//   }

//   const cleanQuery = query.trim();

//   // ========================================================
//   // DETERMINISTIC SHORT-CIRCUITS — ZERO-TOKEN PATHS
//   // ========================================================

//   {
//     const isSAEarly =
//       isSuperAdminActive(userId) || historyHasSuperAdminMode(history);

//     if (!isSAEarly) {
//       const pendingPreviewEarly = historyHasPendingPreview(history);
//       const confirmedEarly = isConfirmationWord(cleanQuery, {
//         hasPendingPreview: pendingPreviewEarly,
//       });
//       const applyIntentEarly = isApplyIntent(cleanQuery);
//       // --------------------------------------------------
//       // SHORT-CIRCUIT 1 — Confirmed apply → apply_self
//       // --------------------------------------------------
//       if (pendingPreviewEarly && confirmedEarly) {
//         console.log(
//           "[Groq Short-Circuit] Confirmed apply → apply_self (no LLM).",
//         );

//         try {
//           const result = await executeAgentTool({
//             toolCall: {
//               id: "sc-apply",
//               type: "function",
//               function: { name: "apply_self", arguments: "{}" },
//             },
//             userId,
//             superAdminMode: false,
//           });

//           const answer =
//             typeof result?.message === "string" && result.message.trim()
//               ? result.message.trim()
//               : result?.submitted
//                 ? "Your admission application has been submitted successfully."
//                 : "I couldn't complete the submission. Please try again.";

//           return {
//             answer,
//             shouldShowMedia: false,
//             selectedMediaIds: [],
//             intent: "general_chat",
//             model: "short-circuit:apply_self",
//             toolCallsUsed: [{ name: "apply_self", arguments: {}, result }],
//             mode: "normal",
//           };
//         } catch (err) {
//           console.error("[Groq Short-Circuit] apply_self error:", err);

//           return {
//             answer:
//               "I tried to submit your admission application but something went wrong. Please try again or use the admission form at /admission.",
//             shouldShowMedia: false,
//             selectedMediaIds: [],
//             intent: "general_chat",
//             model: "short-circuit:apply_self:error",
//             toolCallsUsed: [],
//             mode: "normal",
//           };
//         }
//       }

//       // --------------------------------------------------
//       // SHORT-CIRCUIT 2 — First apply request → preview
//       // --------------------------------------------------
//       if (applyIntentEarly && !pendingPreviewEarly) {
//         console.log(
//           "[Groq Short-Circuit] Preview request → preview_admission_application (no LLM).",
//         );

//         try {
//           const result = await executeAgentTool({
//             toolCall: {
//               id: "sc-preview",
//               type: "function",
//               function: {
//                 name: "preview_admission_application",
//                 arguments: "{}",
//               },
//             },
//             userId,
//             superAdminMode: false,
//           });

//           const answer =
//             typeof result?.message === "string" && result.message.trim()
//               ? result.message.trim()
//               : "I couldn't prepare your preview. Please try again.";

//           return {
//             answer,
//             shouldShowMedia: false,
//             selectedMediaIds: [],
//             intent: "general_chat",
//             model: "short-circuit:preview",
//             toolCallsUsed: [
//               {
//                 name: "preview_admission_application",
//                 arguments: {},
//                 result,
//               },
//             ],
//             mode: "normal",
//           };
//         } catch (err) {
//           console.error("[Groq Short-Circuit] preview error:", err);

//           return {
//             answer:
//               "I tried to prepare your admission preview but something went wrong. Please try again.",
//             shouldShowMedia: false,
//             selectedMediaIds: [],
//             intent: "general_chat",
//             model: "short-circuit:preview:error",
//             toolCallsUsed: [],
//             mode: "normal",
//           };
//         }
//       }
//     }
//   }

//   // ========================================================
//   // EXIT SUPER ADMIN MODE
//   // ========================================================

//   if (isSuperAdminExitQuery(cleanQuery)) {
//     setSuperAdminMode(userId, false);

//     return {
//       answer:
//         "Exited Super Admin Mode. You are now in normal mode and can search your uploaded media, ask about documents, or apply for admission.",
//       shouldShowMedia: false,
//       selectedMediaIds: [],
//       intent: "general_chat",
//       model: GROQ_VISION_MODEL,
//       toolCallsUsed: [],
//       mode: "normal",
//     };
//   }

//   // ========================================================
//   // ENTER SUPER ADMIN MODE
//   // ========================================================

//   if (isSuperAdminActivationQuery(cleanQuery)) {
//     setSuperAdminMode(userId, true);

//     return {
//       answer: "Super Admin Mode",
//       shouldShowMedia: false,
//       selectedMediaIds: [],
//       intent: "general_chat",
//       model: GROQ_VISION_MODEL,
//       toolCallsUsed: [],
//       mode: "super_admin",
//     };
//   }

//   // ========================================================
//   // DETERMINE CURRENT MODE
//   // ========================================================

//   const superAdminMode =
//     isSuperAdminActive(userId) || historyHasSuperAdminMode(history);

//   console.log(
//     `[Groq Mode] user=${userId} SA=${superAdminMode} q="${cleanQuery.slice(
//       0,
//       60,
//     )}"`,
//   );

//   // ========================================================
//   // PREFLIGHT INTENT DETECTION
//   // ========================================================

//   const listAllIntent = !superAdminMode && isListAllIntent(cleanQuery);

//   const pendingPreview = !superAdminMode && historyHasPendingPreview(history);

//   const userConfirmed =
//     !superAdminMode &&
//     isConfirmationWord(cleanQuery, {
//       hasPendingPreview: pendingPreview,
//     });

//   const applyIntent = !superAdminMode && isApplyIntent(cleanQuery);

//   let forcedToolOnStep0 = null;

//   if (!superAdminMode) {
//     if (listAllIntent) {
//       forcedToolOnStep0 = "list_all_media";
//     } else if (pendingPreview && userConfirmed) {
//       forcedToolOnStep0 = "apply_self";
//     } else if (applyIntent && !pendingPreview) {
//       forcedToolOnStep0 = "preview_admission_application";
//     }
//   }

//   console.log(
//     `[Groq Preflight] listAll=${listAllIntent} pendingPreview=${pendingPreview} confirmed=${userConfirmed} applyIntent=${applyIntent} force=${forcedToolOnStep0 || "auto"}`,
//   );

//   // ========================================================
//   // SANITIZE CANDIDATES FOR SUPER ADMIN
//   // ========================================================

//   const safeCandidates = superAdminMode
//     ? []
//     : Array.isArray(candidates)
//       ? candidates
//       : [];

//   const compactCandidates = safeCandidates
//     .slice(0, MAX_CHAT_CANDIDATES)
//     .map(compactCandidate);

//   const isVisualQuery =
//     !superAdminMode &&
//     /show|what is this|condition|model|damage|scratch|defect|look|quality|repair/i.test(
//       cleanQuery,
//     );

//   const visualCandidates = isVisualQuery
//     ? safeCandidates
//         .slice(0, MAX_CHAT_IMAGES)
//         .filter(
//           (item) =>
//             typeof item?.cloudinaryUrl === "string" &&
//             item.cloudinaryUrl.trim(),
//         )
//     : [];

//   // ========================================================
//   // INITIAL MESSAGES
//   // ========================================================

//   const messages = [
//     {
//       role: "system",
//       content: getAgentSystemPrompt(superAdminMode),
//     },
//   ];

//   messages.push(...compactHistory(history));

//   let userText;

//   if (superAdminMode) {
//     userText = `User request:\n${cleanQuery}`;
//   } else if (listAllIntent) {
//     userText = [
//       `[IMPORTANT SYSTEM INSTRUCTION]`,
//       `The user is asking to BROWSE their full media library.`,
//       `You MUST call the "list_all_media" tool — do NOT call "search_documents".`,
//       ``,
//       `User request:\n${cleanQuery}`,
//       ``,
//       `Existing media context:\n${JSON.stringify(compactCandidates)}`,
//     ].join("\n");
//   } else if (pendingPreview && userConfirmed) {
//     userText = [
//       `[IMPORTANT SYSTEM INSTRUCTION]`,
//       `A preview of the admission application was already shown in this conversation.`,
//       `The user just replied with a confirmation word: "${cleanQuery}".`,
//       `You MUST now call the "apply_self" tool to submit the application.`,
//       `Pass the SAME name/email/introduction overrides (if any) that were used in the last preview.`,
//       `Do NOT call preview_admission_application again.`,
//       ``,
//       `User request:\n${cleanQuery}`,
//       ``,
//       `Existing media context:\n${JSON.stringify(compactCandidates)}`,
//     ].join("\n");
//   } else if (applyIntent && !pendingPreview) {
//     userText = [
//       `[IMPORTANT SYSTEM INSTRUCTION]`,
//       `The user wants to APPLY for admission. This is the FIRST apply request — no preview has been shown yet.`,
//       `You MUST call the "preview_admission_application" tool to show them a preview.`,
//       `Do NOT call "apply_self" — the runtime will reject it.`,
//       `The user must be able to review and change their name, email, message, and upload new files before submitting.`,
//       ``,
//       `User request:\n${cleanQuery}`,
//       ``,
//       `Existing media context:\n${JSON.stringify(compactCandidates)}`,
//     ].join("\n");
//   } else {
//     userText = [
//       `User request:\n${cleanQuery}`,
//       ``,
//       `Existing media context:\n${JSON.stringify(compactCandidates)}`,
//     ].join("\n");
//   }

//   const userContent = [
//     {
//       type: "text",
//       text: userText,
//     },
//   ];

//   if (!superAdminMode) {
//     for (const item of visualCandidates) {
//       userContent.push({
//         type: "image_url",
//         image_url: { url: item.cloudinaryUrl },
//       });
//     }
//   }

//   messages.push({ role: "user", content: userContent });

//   // ========================================================
//   // TOOLS AVAILABLE TO THIS MODE
//   // ========================================================

//   const tools = superAdminMode ? getSuperAdminTools() : getNormalTools();

//   // ========================================================
//   // TOOL EXECUTION STATE
//   // ========================================================

//   const toolCallsUsed = [];
//   const executedToolResults = [];
//   const seenCalls = new Set();

//   let previewShownThisTurn = false;

//   // ========================================================
//   // AGENT LOOP
//   // ========================================================

//   for (let step = 0; step < MAX_AGENT_TOOL_STEPS; step += 1) {
//     let response;

//     let toolChoice = "auto";

//     if (step === 0 && forcedToolOnStep0) {
//       toolChoice = {
//         type: "function",
//         function: { name: forcedToolOnStep0 },
//       };
//     }

//     const turnHasImages = !superAdminMode && visualCandidates.length > 0;

//     const activeModel = turnHasImages ? GROQ_VISION_MODEL : GROQ_CHAT_MODEL;

//     try {
//       response = await routeChatCompletion({
//         groqModel: activeModel,
//         preferVision: turnHasImages,

//         messages,
//         tools,
//         tool_choice: toolChoice,
//         parallel_tool_calls: true,

//         temperature: 0,
//         max_tokens: superAdminMode
//           ? CHAT_MAX_TOKENS_SUPER_ADMIN
//           : CHAT_MAX_TOKENS_NORMAL,
//       });
//     } catch (error) {
//       console.error("[Chat Request Error]", {
//         status: error?.status,
//         message: error?.message,
//         providerErrors: error?.providerErrors || null,
//         mode: superAdminMode ? "super_admin" : "normal",
//       });

//       throw error;
//     }

//     const assistantMessage = response?.choices?.[0]?.message;

//     if (!assistantMessage) {
//       throw new Error("Groq returned an empty agent response.");
//     }

//     const toolCalls = Array.isArray(assistantMessage.tool_calls)
//       ? assistantMessage.tool_calls
//       : [];

//     // ======================================================
//     // NO TOOL CALL
//     // ======================================================

//     if (toolCalls.length === 0) {
//       const answer =
//         typeof assistantMessage.content === "string" &&
//         assistantMessage.content.trim()
//           ? assistantMessage.content.trim()
//           : "I couldn't determine an answer.";
//       // ------------------------------------------------------
//       // HALLUCINATION GUARD
//       // ------------------------------------------------------
//       // The LLM is not allowed to claim the admission application
//       // was submitted unless apply_self was actually executed this
//       // turn. Otherwise replace the answer with a safe message.
//       // ------------------------------------------------------
//       if (
//         !superAdminMode &&
//         SUBMISSION_CLAIM_PATTERN.test(answer) &&
//         !executedToolResults.some((item) => item?.name === "apply_self")
//       ) {
//         console.warn(
//           "[Groq Guard] Hallucinated admission submission detected — replacing answer.",
//         );

//         return {
//           answer:
//             "I haven't actually submitted your application yet. Please reply with **confirm** to submit the previewed application, or ask me to show the preview again.",
//           shouldShowMedia: false,
//           selectedMediaIds: [],
//           intent: "general_chat",
//           model: activeModel,
//           toolCallsUsed,
//           mode: "normal",
//         };
//       }
//       // ----------------------------------------------------
//       // ADMIN MODE
//       // ----------------------------------------------------
//       if (superAdminMode) {
//         return {
//           answer,
//           shouldShowMedia: false,
//           selectedMediaIds: [],
//           intent: "general_chat",
//           model: activeModel,
//           toolCallsUsed,
//           mode: "super_admin",
//         };
//       }

//       // ----------------------------------------------------
//       // PREVIEW SHORT-CIRCUIT
//       // ----------------------------------------------------
//       const previewCall = executedToolResults.find(
//         (item) => item?.name === "preview_admission_application",
//       );

//       if (previewCall) {
//         const previewMessage = previewCall.result?.message;

//         if (
//           typeof previewMessage === "string" &&
//           previewMessage.trim().length > 20
//         ) {
//           return {
//             answer: previewMessage,
//             shouldShowMedia: false,
//             selectedMediaIds: [],
//             intent: "general_chat",
//             model: activeModel,
//             toolCallsUsed,
//             mode: "normal",
//           };
//         }
//       }

//       // ----------------------------------------------------
//       // STRICT SINGLE-PHOTO HANDLING
//       // ----------------------------------------------------
//       const specificPhotoCall = executedToolResults.find(
//         (item) => item?.name === "get_specific_photo",
//       );

//       if (specificPhotoCall) {
//         const found = specificPhotoCall.result?.found === true;
//         const hitId = found ? specificPhotoCall.result?.result?.id : null;

//         const willRenderMedia = Boolean(found && hitId);

//         return {
//           answer: found
//             ? willRenderMedia
//               ? stripInlineImages(answer) || "Here's the photo you requested:"
//               : answer
//             : "The requested photo is not available in your library.",

//           shouldShowMedia: willRenderMedia,

//           selectedMediaIds: willRenderMedia ? [hitId] : [],

//           intent: "media_question",
//           model: activeModel,
//           toolCallsUsed,
//           mode: "normal",
//         };
//       }

//       // ----------------------------------------------------
//       // NORMAL MODE MEDIA
//       // ----------------------------------------------------
//       const {
//         media: toolMedia,
//         usedListAll,
//         usedSearch,
//       } = extractToolMedia(executedToolResults);

//       const allMedia = [...safeCandidates, ...toolMedia];

//       const mediaMap = new Map();

//       for (const item of allMedia) {
//         const id = item?._id?.toString?.() || item?.id || "";
//         if (!id || mediaMap.has(id)) continue;
//         mediaMap.set(id, item);
//       }

//       const uniqueMedia = [...mediaMap.values()];

//       const mediaLimit = usedListAll
//         ? MEDIA_LIMIT_LIST_ALL
//         : MEDIA_LIMIT_SEARCH;

//       const selectedMediaIds = uniqueMedia
//         .slice(0, mediaLimit)
//         .map((item) => item?._id?.toString?.() || item?.id || "")
//         .filter(Boolean);

//       const usedHubSpot = executedToolResults.some(
//         (item) => item?.name === "get_hubspot_contact",
//       );

//       const notFound = answerIndicatesNotFound(answer);

//       const shouldShowMedia =
//         !notFound && uniqueMedia.length > 0 && (usedListAll || usedSearch);

//       if (notFound) {
//         console.log(
//           `[Groq Media Suppressed] Answer indicates not-found. Query="${cleanQuery.slice(
//             0,
//             60,
//           )}"`,
//         );
//       }

//       let intent = "general_chat";

//       if (usedHubSpot && !usedSearch && !usedListAll) {
//         intent = "personal_media_question";
//       } else if (usedListAll) {
//         intent = "media_search";
//       } else if (usedSearch) {
//         intent =
//           /what|tell|describe|condition|model|damage|scratch|defect|details|information/i.test(
//             cleanQuery,
//           )
//             ? "media_question"
//             : "media_search";
//       }

//       return {
//         answer: shouldShowMedia ? stripInlineImages(answer) || answer : answer,
//         shouldShowMedia,
//         selectedMediaIds: shouldShowMedia ? selectedMediaIds : [],
//         intent,
//         model: activeModel,
//         toolCallsUsed,
//         mode: "normal",
//       };
//     }

//     // ======================================================
//     // SAVE ASSISTANT TOOL CALL
//     // ======================================================

//     messages.push({
//       role: "assistant",
//       content: assistantMessage.content || null,
//       tool_calls: toolCalls,
//     });

//     // ======================================================
//     // EXECUTE TOOLS
//     // ======================================================

//     const toolResults = await Promise.all(
//       toolCalls.map(async (toolCall) => {
//         const toolName = toolCall?.function?.name || "";
//         const rawArguments = toolCall?.function?.arguments || "{}";

//         let argumentsObject = {};

//         try {
//           argumentsObject = rawArguments ? JSON.parse(rawArguments) : {};
//         } catch {
//           argumentsObject = {};
//         }

//         // ------------------------------------------------
//         // MODE SAFETY GATE
//         // ------------------------------------------------

//         if (superAdminMode && toolName !== "get_all_admission_applications") {
//           const blockedResult = {
//             success: false,
//             error:
//               "Only admission application tools are available in Super Admin Mode.",
//           };

//           return {
//             toolCall,
//             result: blockedResult,
//             record: {
//               name: toolName,
//               arguments: argumentsObject,
//               result: blockedResult,
//             },
//           };
//         }

//         if (!superAdminMode && toolName === "get_all_admission_applications") {
//           const blockedResult = {
//             success: false,
//             error: "Super Admin Mode is not active.",
//           };

//           return {
//             toolCall,
//             result: blockedResult,
//             record: {
//               name: toolName,
//               arguments: argumentsObject,
//               result: blockedResult,
//             },
//           };
//         }

//         // ------------------------------------------------
//         // HARD GUARD: apply_self requires a preview
//         // ------------------------------------------------

//         if (!superAdminMode && toolName === "apply_self") {
//           const previewWasShown = pendingPreview || previewShownThisTurn;

//           const userGaveConfirmation =
//             userConfirmed ||
//             executedToolResults.some(
//               (r) => r?.name === "preview_admission_application",
//             );

//           if (!previewWasShown || !userGaveConfirmation) {
//             console.log(
//               "[Groq Guard] Blocked apply_self — preview not shown or not confirmed.",
//             );

//             const blockedResult = {
//               success: false,
//               error: "preview_required",
//               message:
//                 "You must call preview_admission_application FIRST to show the user a preview, then wait for them to reply with a confirmation word ('confirm', 'submit', 'yes', 'ok', 'looks good'). Do not call apply_self until then.",
//             };

//             return {
//               toolCall,
//               result: blockedResult,
//               record: {
//                 name: toolName,
//                 arguments: argumentsObject,
//                 result: blockedResult,
//               },
//             };
//           }
//         }

//         try {
//           console.log(
//             `[Groq Agent] Mode=${
//               superAdminMode ? "SUPER_ADMIN" : "NORMAL"
//             } Tool=${toolName}`,
//           );

//           const rawResult = await executeAgentTool({
//             toolCall,
//             userId,
//             superAdminMode,
//             seenCalls,
//           });

//           if (
//             !superAdminMode &&
//             toolName === "preview_admission_application" &&
//             rawResult?.success !== false
//           ) {
//             previewShownThisTurn = true;
//           }

//           const compactResult = compactToolResult(toolName, rawResult);

//           const record = {
//             name: toolName,
//             arguments: argumentsObject,
//             result: compactResult,
//           };

//           return { toolCall, result: compactResult, record };
//         } catch (error) {
//           console.error(`[Groq Agent Tool Error] ${toolName}`, error);

//           const errorResult = {
//             success: false,
//             error:
//               error instanceof Error ? error.message : "Tool execution failed.",
//           };

//           return {
//             toolCall,
//             result: errorResult,
//             record: {
//               name: toolName,
//               arguments: argumentsObject,
//               result: errorResult,
//             },
//           };
//         }
//       }),
//     );

//     // ======================================================
//     // SEND RESULTS BACK TO GROQ
//     // ======================================================

//     for (const item of toolResults) {
//       toolCallsUsed.push(item.record);
//       executedToolResults.push(item.record);

//       messages.push({
//         role: "tool",
//         tool_call_id: item.toolCall.id,
//         name: item.toolCall?.function?.name,
//         content: JSON.stringify(item.result).slice(0, MAX_TOOL_RESULT_LENGTH),
//       });
//     }
//   }

//   // ========================================================
//   // MAX TOOL STEPS
//   // ========================================================

//   return {
//     answer: superAdminMode
//       ? "I could not complete the Super Admin request within the allowed tool steps."
//       : "I could not complete the request within the allowed tool steps.",
//     shouldShowMedia: false,
//     selectedMediaIds: [],
//     intent: "general_chat",
//     model: GROQ_VISION_MODEL,
//     toolCallsUsed,
//     mode: superAdminMode ? "super_admin" : "normal",
//     stopped: true,
//   };
// };

// // ============================================================
// // MODEL NAME
// // ============================================================

// export const getGroqVisionModelName = () => GROQ_VISION_MODEL;

// // ============================================================
// // PROVIDER DIAGNOSTICS
// // ============================================================

// export const getAvailableAIProviders = () => getAvailableProviders();

// // ============================================================
// // EMPTY METADATA EXPORT
// // ============================================================

// export { emptyAiMetadata };



import Groq from "groq-sdk";

import { routeChatCompletion, getAvailableProviders } from "./aiRouter.js";

import { AGENT_TOOLS } from "../services/tools/agentTools.js";
import { executeAgentTool } from "../services/tools/toolExecutor.js";

// ============================================================
// CONFIGURATION
// ============================================================

const GROQ_VISION_MODEL = process.env.GROQ_VISION_MODEL || "qwen/qwen3.8-27b";

const GROQ_CHAT_MODEL = process.env.GROQ_CHAT_MODEL || "openai/gpt-oss-20b";

const GROQ_MODEL = GROQ_VISION_MODEL;

const ANALYSIS_MAX_TOKENS = 900;
const RERANK_MAX_TOKENS = 300;

const CHAT_MAX_TOKENS_NORMAL = 800;
const CHAT_MAX_TOKENS_SUPER_ADMIN = 2000;

const MAX_AGENT_TOOL_STEPS = 4;
const MAX_TOOL_RESULT_LENGTH = 16000;

const MAX_EXTRACTED_TEXT = 3000;
const MAX_METADATA_TEXT = 350;
const MAX_CHAT_HISTORY = 3;
const MAX_CHAT_CANDIDATES = 2;
const MAX_CHAT_IMAGES = 1;

// ------------------------------------------------------------
// MEDIA RESULT LIMITS
// ------------------------------------------------------------
const MEDIA_LIMIT_SEARCH = 5;
const MEDIA_LIMIT_LIST_ALL = 20;
const MEDIA_LIMIT_SPECIFIC = 1;   // 🔑 single-item requests

// ============================================================
// REASONING EFFORT HELPER
// ============================================================

const reasoningEffortFor = (model) => {
  if (typeof model !== "string") return "none";
  return model.startsWith("openai/gpt-oss") ? "low" : "none";
};

// ============================================================
// SUPER ADMIN SESSION (TTL Map)
// ============================================================

const SUPER_ADMIN_TTL_MS = 30 * 60 * 1000;

const superAdminSessions = new Map();

const setSuperAdminMode = (userId, on) => {
  if (!userId) return;
  const key = String(userId);
  if (on) {
    superAdminSessions.set(key, Date.now());
  } else {
    superAdminSessions.delete(key);
  }
};

const isSuperAdminActive = (userId) => {
  if (!userId) return false;
  const key = String(userId);
  const last = superAdminSessions.get(key);
  if (!last) return false;
  if (Date.now() - last > SUPER_ADMIN_TTL_MS) {
    superAdminSessions.delete(key);
    return false;
  }
  superAdminSessions.set(key, Date.now());
  return true;
};

// ============================================================
// SUPER ADMIN ACTIVATION / EXIT DETECTION
// ============================================================

const isSuperAdminActivationQuery = (query) => {
  if (typeof query !== "string") return false;
  const clean = query.trim();

  if (/\b(exit|leave|disable|close|stop|quit|cancel|end)\b/i.test(clean)) {
    return false;
  }

  return /\bsuper\s*admin\s*mode\b/i.test(clean);
};

const isSuperAdminExitQuery = (query) => {
  if (typeof query !== "string") return false;
  const clean = query.trim().toLowerCase();

  if (
    /\b(exit|leave|disable|close|stop|quit|cancel|end)\b.*\bsuper\s*admin\b/i.test(
      clean,
    )
  ) {
    return true;
  }

  if (/\bsuper\s*admin\s*(off|disable|disabled)\b/i.test(clean)) {
    return true;
  }

  if (/\bnormal\s*mode\b/i.test(clean)) {
    return true;
  }

  if (
    /\bnormal\s*(user|chat|mode)\b/i.test(clean) ||
    /\b(user|regular|standard)\s*mode\b/i.test(clean)
  ) {
    return true;
  }

  return false;
};

const historyHasSuperAdminMode = (history) => {
  if (!Array.isArray(history)) return false;

  for (let i = history.length - 1; i >= 0; i -= 1) {
    const message = history[i];
    if (message?.role !== "assistant") continue;
    if (typeof message?.content !== "string") continue;

    const content = message.content.trim().toLowerCase();

    if (content === "super admin mode") return true;
    if (content.startsWith("exited super admin mode")) return false;
  }

  return false;
};

// ============================================================
// LIST-ALL INTENT
// ============================================================

const isListAllIntent = (query) => {
  if (typeof query !== "string") return false;
  const clean = query.trim();

  if (!clean) return false;

  if (
    /\b(show|give|see|list|display|fetch|get|open|view)\b.{0,40}\b(all|every|everything|whole|entire|complete|full)\b.{0,40}\b(photos?|images?|media|pictures?|files?|uploads?|gallery|documents?|assets?|items?)\b/i.test(
      clean,
    )
  ) {
    return true;
  }

  if (
    /\b(show|open|view|display)\s+(me\s+)?(my|the)\s+(whole\s+|entire\s+|complete\s+|full\s+)?(gallery|library)\b/i.test(
      clean,
    )
  ) {
    return true;
  }

  if (
    /\blist\s+(everything|all\s+(my\s+)?(photos?|images?|media|files?|uploads?|documents?))\b/i.test(
      clean,
    )
  ) {
    return true;
  }

  if (
    /\bwhat\s+(do\s+i\s+have|did\s+i\s+upload|have\s+i\s+uploaded|files\s+do\s+i\s+have)\b/i.test(
      clean,
    )
  ) {
    return true;
  }

  if (
    /\ball\s+(my|the)\s+(photos?|images?|media|files?|uploads?|documents?)\b/i.test(
      clean,
    )
  ) {
    return true;
  }

  return false;
};

// ============================================================
// APPLY INTENT
// ============================================================

const isApplyIntent = (query) => {
  if (typeof query !== "string") return false;
  const clean = query.trim().toLowerCase();
  if (!clean) return false;

  if (
    /\b(apply|submit|finish|complete|process|register|preview)\b.{0,30}\b(admission|application|admissions)\b/i.test(
      clean,
    )
  ) {
    return true;
  }

  if (/\bapply\s+(me|for\s+me)\b/i.test(clean)) {
    return true;
  }

  if (
    /\b(want\s+to|can\s+i|let\s+me|i'?d\s+like\s+to)\s+apply\b/i.test(clean)
  ) {
    return true;
  }

  if (
    /\b(start|begin|initiate)\b.{0,20}\b(application|admission|apply)\b/i.test(
      clean,
    )
  ) {
    return true;
  }

  return false;
};

// ============================================================
// 🔑 SPECIFIC-ITEM INTENT (documents by name: cnic, resume…)
// ============================================================

const isSpecificItemIntent = (query) => {
  if (typeof query !== "string") return false;
  const q = query.trim();
  if (!q) return false;

  if (
    /\b(my|the)\s+(cnic|nic|matric|fsc|resume|cv|passport|invoice|result\s*card|id\s*card)\b/i.test(
      q,
    )
  ) {
    return true;
  }

  if (/\b(the\s+one\s+(called|named))\b/i.test(q)) {
    return true;
  }

  if (/\bshow\s+me\s+the\s+\S+\.(jpg|jpeg|png|pdf|webp|gif)\b/i.test(q)) {
    return true;
  }

  return false;
};

// ============================================================
// 🔑 SPECIFIC-MEDIA INTENT  ← NEW
// ============================================================
//
// Catches possessive, singular-looking requests like:
//   "give me my accidental car"
//   "my blue car photo"
//   "the beach picture"
//   "show only my car"
//   "just my cnic photo"
//
// The user wants ONE specific item, not the whole gallery.

const MEDIA_NOUN_PATTERN =
  /\b(photo|photos|picture|pictures|image|images|media|file|files|car|cars|bike|bikes|motorcycle|beach|cat|cats|dog|dogs|screenshot|screenshots|portrait|selfie|group|tree|flower|mountain)\b/i;

const isSpecificMediaIntent = (query) => {
  if (typeof query !== "string") return false;
  const q = query.trim();
  if (!q) return false;

  // 1) Explicit narrowing word
  if (
    /\b(only|just|exactly|single|one\s+specific|the\s+one|that\s+one|this\s+one)\b/i.test(
      q,
    ) &&
    MEDIA_NOUN_PATTERN.test(q)
  ) {
    return true;
  }

  // 2) Possessive + description (NOT "all"/"every"/"everything")
  //    "my accidental car", "the blue car", "my car photo"
  if (
    /\b(my|the)\s+(?!all\b|every\b|everything\b|whole\b|entire\b)([a-z]+(\s+[a-z]+){0,4})\b/i.test(
      q,
    ) &&
    MEDIA_NOUN_PATTERN.test(q)
  ) {
    return true;
  }

  return false;
};

// ============================================================
// SEARCH INTENT (broader — verb + media noun)
// ============================================================

const isSearchIntent = (query) => {
  if (typeof query !== "string") return false;
  const q = query.trim();
  if (!q) return false;

  const VERB =
    /\b(find|search|show|give|get|display|fetch|locate|retrieve|look\s+for|looking\s+for|do\s+you\s+have|can\s+you\s+(?:give|show|find|get)|i\s+need|i\s+want)\b/i;

  return VERB.test(q) && MEDIA_NOUN_PATTERN.test(q);
};

// ============================================================
// "NOT FOUND" ANSWER DETECTION
// ============================================================

const NOT_FOUND_PATTERN =
  /\b(could\s+not\s+find|couldn'?t\s+find|can'?t\s+find|cannot\s+find|did\s+not\s+find|didn'?t\s+find|not\s+available|not\s+found|no\s+matching|no\s+match|no\s+photos?|no\s+images?|no\s+results?|no\s+files?|no\s+media|no\s+pictures?|nothing\s+(matched|found)|unable\s+to\s+find|unable\s+to\s+locate|don'?t\s+have|do\s+not\s+have|haven'?t\s+uploaded|have\s+not\s+uploaded|no\s+uploaded|not\s+in\s+(your|the)\s+(library|gallery|system|collection|uploads?)|doesn'?t\s+(exist|appear)|does\s+not\s+(exist|appear)|aren'?t\s+any|isn'?t\s+any)\b/i;

const SUBMISSION_CLAIM_PATTERN =
  /(?:your\s+application\s+has\s+been\s+(?:successfully\s+)?submitted|application\s+submitted\s+successfully|successfully\s+submitted\s+your\s+(?:admission\s+)?application|i(?:\s+have|'ve)\s+submitted\s+your\s+(?:admission\s+)?application)/i;

// ============================================================
// CONFIRMATION-WORD DETECTION
// ============================================================

const CONFIRMATION_PATTERN =
  /^(confirm|confirmed|submit|submit\s+it|yes|yep|yeah|yup|ok|okay|sure|go\s+ahead|proceed|do\s+it|looks\s+good|looks\s+correct|looks\s+right|approved|accept)$/i;

const APPLY_CONFIRMATION_PATTERN =
  /^(apply|apply\s+it|apply\s+now|please\s+apply|apply\s+please|yes\s+apply|go\s+apply|ok\s+apply|okay\s+apply)$/i;

// ============================================================
// PREVIEW-AWARE HISTORY DETECTION
// ============================================================

const historyHasPendingPreview = (history) => {
  if (!Array.isArray(history) || history.length === 0) return false;

  const recent = history.slice(-6);

  for (let i = recent.length - 1; i >= 0; i -= 1) {
    const message = recent[i];
    if (message?.role !== "assistant") continue;
    if (typeof message?.content !== "string") continue;

    const content = message.content.toLowerCase();

    if (
      content.includes("submitted successfully") ||
      content.includes("already submitted") ||
      content.includes("already have an admission application")
    ) {
      return false;
    }

    if (
      content.includes("application preview") ||
      content.includes("preview —") ||
      content.includes("preview -") ||
      content.includes('reply **"confirm"**') ||
      content.includes('reply "confirm"') ||
      content.includes("ready to submit") ||
      content.includes("confirm to submit") ||
      content.includes("here is your application preview")
    ) {
      return true;
    }
  }

  return false;
};

// ============================================================
// GROQ CLIENT (kept for backwards compatibility)
// ============================================================

let groqClient = null;

const getGroqClient = () => {
  if (groqClient) return groqClient;

  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not configured.");
  }

  groqClient = new Groq({
    apiKey: process.env.GROQ_API_KEY,
  });

  return groqClient;
};

// ============================================================
// GENERIC HELPERS
// ============================================================

const trimText = (value, maxLength) => {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
};

const normalizeApostrophes = (value) => {
  if (typeof value !== "string") return "";

  return value
    .replace(/[\u2018\u2019\u201A\u201B\u2039\u203A\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F\u00AB\u00BB\u2033]/g, '"');
};

const stripInlineImages = (answer) => {
  if (typeof answer !== "string") return "";

  return answer
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

const answerIndicatesNotFound = (answer) => {
  if (typeof answer !== "string") return false;
  const normalized = normalizeApostrophes(answer);
  return NOT_FOUND_PATTERN.test(normalized);
};

const isConfirmationWord = (query, options = {}) => {
  if (typeof query !== "string") return false;

  const normalized = normalizeApostrophes(query)
    .trim()
    .replace(/[.!?,;:]+$/g, "")
    .trim();

  if (!normalized) return false;

  if (CONFIRMATION_PATTERN.test(normalized)) return true;

  if (
    options.hasPendingPreview &&
    APPLY_CONFIRMATION_PATTERN.test(normalized)
  ) {
    return true;
  }

  return false;
};

const cleanStringArray = (value, maxItems = 30) => {
  if (!Array.isArray(value)) return [];

  return [
    ...new Set(
      value
        .filter((item) => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ].slice(0, maxItems);
};

const cleanTags = (tags) => {
  return cleanStringArray(tags, 30)
    .map((tag) => tag.toLowerCase())
    .filter(Boolean);
};

const parseJson = (rawContent, label) => {
  if (!rawContent) {
    throw new Error(`Groq returned an empty ${label} response.`);
  }

  try {
    return JSON.parse(rawContent);
  } catch (error) {
    console.error(`[Groq ${label} JSON Parse Error]:`, error.message);
    console.error(`[Groq ${label} Raw Response]:`, rawContent);
    throw new Error(`Groq returned invalid JSON for ${label}.`);
  }
};

// ============================================================
// EMPTY AI METADATA
// ============================================================

const emptyAiMetadata = () => ({
  documentType: "image",
  summary: "",
  extractedText: "",
  scene: "",
  itemCategory: "",
  itemNameOrModel: "",
  physicalCondition: "",
  primaryColor: "",
  keyFeatures: [],
  defectsOrFlaws: [],
  objects: [],
  people: [],
  animals: [],
  colors: [],
  actions: [],
  locations: [],
  skills: [],
  education: [],
  experience: [],
  projects: [],
  certifications: [],
  technologies: [],
  contactInfo: [],
  dates: [],
  keyFacts: [],
  tags: [],
  model: GROQ_MODEL,
});

// ============================================================
// AI ANALYSIS JSON SCHEMA
// ============================================================

const AI_ANALYSIS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    documentType: { type: "string" },
    summary: { type: "string" },
    extractedText: { type: "string" },
    scene: { type: "string" },
    itemCategory: { type: "string" },
    itemNameOrModel: { type: "string" },
    physicalCondition: { type: "string" },
    primaryColor: { type: "string" },
    keyFeatures: { type: "array", items: { type: "string" } },
    defectsOrFlaws: { type: "array", items: { type: "string" } },
    objects: { type: "array", items: { type: "string" } },
    people: { type: "array", items: { type: "string" } },
    animals: { type: "array", items: { type: "string" } },
    colors: { type: "array", items: { type: "string" } },
    actions: { type: "array", items: { type: "string" } },
    locations: { type: "array", items: { type: "string" } },
    skills: { type: "array", items: { type: "string" } },
    education: { type: "array", items: { type: "string" } },
    experience: { type: "array", items: { type: "string" } },
    projects: { type: "array", items: { type: "string" } },
    certifications: { type: "array", items: { type: "string" } },
    technologies: { type: "array", items: { type: "string" } },
    contactInfo: { type: "array", items: { type: "string" } },
    dates: { type: "array", items: { type: "string" } },
    keyFacts: { type: "array", items: { type: "string" } },
    tags: { type: "array", items: { type: "string" } },
  },
  required: [
    "documentType",
    "summary",
    "extractedText",
    "scene",
    "itemCategory",
    "itemNameOrModel",
    "physicalCondition",
    "primaryColor",
    "keyFeatures",
    "defectsOrFlaws",
    "objects",
    "people",
    "animals",
    "colors",
    "actions",
    "locations",
    "skills",
    "education",
    "experience",
    "projects",
    "certifications",
    "technologies",
    "contactInfo",
    "dates",
    "keyFacts",
    "tags",
  ],
};

// ============================================================
// ANALYZE UPLOADED IMAGE / DOCUMENT IMAGE
// ============================================================

export const analyzeImageWithGroq = async (imageUrl) => {
  if (!imageUrl || typeof imageUrl !== "string") {
    throw new Error("A valid image URL is required.");
  }

  const response = await routeChatCompletion({
    groqModel: GROQ_VISION_MODEL,
    preferVision: true,

    messages: [
      {
        role: "system",
        content: `
You are the universal intelligence engine for a private media and asset library.

Analyze any uploaded image or document accurately.

When the image contains a physical product, gadget, vehicle, furniture, apparel, or tangible item:

- Determine itemCategory.
- Identify itemNameOrModel when visible.
- Evaluate physicalCondition objectively.
- Extract keyFeatures.
- Note visible defectsOrFlaws.
- If a field does not apply, return an empty string or empty array.

For documents and text images:

- Extract visible text.
- Extract names.
- Extract titles.
- Extract organizations.
- Extract important facts.
- Extract dates.
- Extract education, skills, experience, certifications and technologies when present.

============================
SPECIAL RULES FOR ADMISSION DOCUMENTS
============================

If the image is one of the following admission documents, you MUST
set the "documentType" field to the exact value shown below and
add the SAME value to the "tags" array. Do NOT add any other
admission-document tag.

- "cnic"
    Pakistani National Identity Card (front OR back).
    Visual cues: NADRA logo, green/blue/teal color scheme,
    CNIC number in XXXXX-XXXXXXX-X format, "National Identity
    Card" heading, Urdu + English text, front or back side.
    → tags must include: "cnic"
    → tags must NOT include: "matric", "fsc", "intermediate",
      "matriculation", "ssc", "hssc", "10th", "12th"

- "matric"
    Matriculation / SSC / 10th grade result card OR certificate.
    Visual cues: "Matriculation", "SSC", "Secondary School",
    "10th Class", "Board of Intermediate and Secondary Education"
    combined with an SSC/10th label, ONLY one paper set at 10th
    level, subjects for 10th grade.
    → tags must include: "matric"
    → tags must NOT include: "cnic", "nic", "fsc",
      "intermediate", "hssc", "12th"

- "fsc"
    FSc / Intermediate / HSSC / 12th grade result card OR certificate.
    Visual cues: "Intermediate", "HSSC", "FSc", "Higher Secondary",
    "12th Class", "Board of Intermediate and Secondary Education"
    combined with an HSSC/12th label, "Part I / Part II", subjects
    for 11th-12th grade.
    → tags must include: "fsc"
    → tags must NOT include: "cnic", "nic", "matric",
      "matriculation", "ssc", "10th"

- "other-document"
    Any other official document (passport, license, unrelated
    transcript, certificate from an unrelated institution).
    → tags may include "document", "certificate", etc.
    → do NOT add cnic/matric/fsc tags.

- "image"
    Any non-document image: photo, screenshot without a document,
    product picture, meme, chart, etc.
    → do NOT add cnic/matric/fsc tags.

STRICT TAGGING RULES:

1. A file named "fsc test1.jpg" or containing "fsc" is an FSc
   document, NOT Matric, even if it also says "Result Card".

2. A result card labeled "Intermediate" or "HSSC" is FSc.

3. A result card labeled "Matriculation" or "SSC" is Matric.

4. If you are not 100% sure which document type a file is,
   set documentType to "other-document" and DO NOT add any
   cnic/matric/fsc tag. It is better to under-tag than to
   mistag.

5. NEVER assign more than one admission-document tag to a
   single file. A file is EITHER cnic, OR matric, OR fsc —
   never two of them.

Return ONLY the required JSON structure.
        `.trim(),
      },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Analyze this uploaded media carefully and extract universal structured facts.",
          },
          {
            type: "image_url",
            image_url: { url: imageUrl },
          },
        ],
      },
    ],

    temperature: 0,
    max_tokens: ANALYSIS_MAX_TOKENS,

    response_format: {
      type: "json_schema",
      json_schema: {
        name: "media_analysis",
        strict: true,
        schema: AI_ANALYSIS_SCHEMA,
      },
    },
  });

  const rawContent = response?.choices?.[0]?.message?.content;

  const parsed = parseJson(rawContent, "image/document analysis");

  return {
    documentType: trimText(parsed.documentType, 100) || "image",
    summary: trimText(parsed.summary, 2000),
    extractedText: trimText(parsed.extractedText, MAX_EXTRACTED_TEXT),
    scene: trimText(parsed.scene, 1000),
    itemCategory: trimText(parsed.itemCategory, 100),
    itemNameOrModel: trimText(parsed.itemNameOrModel, 150),
    physicalCondition: trimText(parsed.physicalCondition, 200),
    primaryColor: trimText(parsed.primaryColor, 50),
    keyFeatures: cleanStringArray(parsed.keyFeatures, 20),
    defectsOrFlaws: cleanStringArray(parsed.defectsOrFlaws, 20),
    objects: cleanStringArray(parsed.objects, 30),
    people: cleanStringArray(parsed.people, 20),
    animals: cleanStringArray(parsed.animals, 20),
    colors: cleanStringArray(parsed.colors, 20),
    actions: cleanStringArray(parsed.actions, 20),
    locations: cleanStringArray(parsed.locations, 20),
    skills: cleanStringArray(parsed.skills, 30),
    education: cleanStringArray(parsed.education, 20),
    experience: cleanStringArray(parsed.experience, 30),
    projects: cleanStringArray(parsed.projects, 30),
    certifications: cleanStringArray(parsed.certifications, 20),
    technologies: cleanStringArray(parsed.technologies, 40),
    contactInfo: cleanStringArray(parsed.contactInfo, 20),
    dates: cleanStringArray(parsed.dates, 30),
    keyFacts: cleanStringArray(parsed.keyFacts, 40),
    tags: cleanTags(parsed.tags),
    model: GROQ_VISION_MODEL,
  };
};

// ============================================================
// BUILD SEARCHABLE MEDIA KNOWLEDGE
// ============================================================

export const buildMediaKnowledgeText = (metadata) => {
  if (!metadata || typeof metadata !== "object") return "";

  const sections = [
    ["Document type", metadata.documentType],
    ["Summary", metadata.summary],
    ["Scene", metadata.scene],
    ["Item Category", metadata.itemCategory],
    ["Item Name or Model", metadata.itemNameOrModel],
    ["Physical Condition", metadata.physicalCondition],
    ["Primary Color", metadata.primaryColor],
    ["Key Features", metadata.keyFeatures],
    ["Defects or Flaws", metadata.defectsOrFlaws],
    ["Objects", metadata.objects],
    ["People", metadata.people],
    ["Animals", metadata.animals],
    ["Colors", metadata.colors],
    ["Actions", metadata.actions],
    ["Locations", metadata.locations],
    ["Extracted text", metadata.extractedText],
    ["Skills", metadata.skills],
    ["Education", metadata.education],
    ["Experience", metadata.experience],
    ["Projects", metadata.projects],
    ["Certifications", metadata.certifications],
    ["Technologies", metadata.technologies],
    ["Contact information", metadata.contactInfo],
    ["Dates", metadata.dates],
    ["Key facts", metadata.keyFacts],
    ["Tags", metadata.tags],
  ];

  return sections
    .filter(([, value]) => {
      if (Array.isArray(value)) return value.length > 0;
      return typeof value === "string" && value.trim().length > 0;
    })
    .map(([label, value]) => {
      const normalized = Array.isArray(value) ? value.join("; ") : value;
      return `${label}: ${normalized}`;
    })
    .join("\n")
    .slice(0, MAX_EXTRACTED_TEXT + 4000);
};

// ============================================================
// GROQ MEDIA RERANKING
// ============================================================

export const rerankMediaResultsWithGroq = async (query, candidates) => {
  if (!query || typeof query !== "string") {
    throw new Error("A valid search query is required.");
  }

  if (!Array.isArray(candidates) || candidates.length === 0) {
    return [];
  }

  const candidateData = candidates.map((item) => ({
    id: item._id.toString(),
    originalName:
      typeof item.originalName === "string" ? item.originalName : "",
    summary: trimText(item.aiSummary || item.description, 1000),
    itemCategory: trimText(item.aiDetails?.itemCategory, 80),
    itemNameOrModel: trimText(item.aiDetails?.itemNameOrModel, 100),
    physicalCondition: trimText(item.aiDetails?.physicalCondition, 100),
    keyFeatures: cleanStringArray(item.aiDetails?.keyFeatures, 10),
    defectsOrFlaws: cleanStringArray(item.aiDetails?.defectsOrFlaws, 10),
    extractedText: trimText(item.extractedText, 1000),
  }));

  const response = await routeChatCompletion({
    groqModel: GROQ_CHAT_MODEL,
    preferVision: false,

    messages: [
      {
        role: "system",
        content:
          "Score every candidate from 0.0 to 1.0 based on semantic relevance. Return ONLY JSON.",
      },
      {
        role: "user",
        content: `Query: "${query.trim()}"\nCandidates: ${JSON.stringify(
          candidateData,
        )}`,
      },
    ],

    temperature: 0,
    max_tokens: RERANK_MAX_TOKENS,

    response_format: {
      type: "json_schema",
      json_schema: {
        name: "media_reranking",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          properties: {
            results: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: {
                  id: { type: "string" },
                  relevance: { type: "number" },
                },
                required: ["id", "relevance"],
              },
            },
          },
          required: ["results"],
        },
      },
    },
  });

  const rawContent = response?.choices?.[0]?.message?.content;
  const parsed = parseJson(rawContent, "media reranking");

  if (!Array.isArray(parsed.results)) return [];

  const candidateMap = new Map(
    candidates.map((item) => [item._id.toString(), item]),
  );

  const rerankedResults = [];
  const includedIds = new Set();

  for (const rankedItem of parsed.results) {
    if (!rankedItem || typeof rankedItem.id !== "string") continue;

    const candidate = candidateMap.get(rankedItem.id);

    if (!candidate || includedIds.has(rankedItem.id)) continue;

    const relevance =
      typeof rankedItem.relevance === "number"
        ? Math.max(0, Math.min(1, rankedItem.relevance))
        : 0;

    rerankedResults.push({ ...candidate, groqRelevance: relevance });
    includedIds.add(rankedItem.id);
  }

  for (const candidate of candidates) {
    const id = candidate._id.toString();
    if (!includedIds.has(id)) {
      rerankedResults.push({ ...candidate, groqRelevance: 0 });
    }
  }

  return rerankedResults;
};

// ============================================================
// COMPACT CHAT HISTORY
// ============================================================

const compactHistory = (history) => {
  if (!Array.isArray(history)) return [];

  return history
    .slice(-MAX_CHAT_HISTORY)
    .map((message) => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: trimText(message.content, 800),
    }))
    .filter((message) => message.content);
};

// ============================================================
// COMPACT MEDIA CANDIDATE
// ============================================================

const compactCandidate = (item) => ({
  id: item?._id?.toString?.() || item?.id || "",
  originalName: typeof item?.originalName === "string" ? item.originalName : "",
  cloudinaryUrl:
    typeof item?.cloudinaryUrl === "string" ? item.cloudinaryUrl : "",
  summary: trimText(item?.aiSummary || item?.description, 350),
  documentType: trimText(item?.aiDetails?.documentType, 60),
  itemCategory: trimText(item?.aiDetails?.itemCategory, 60),
  itemNameOrModel: trimText(item?.aiDetails?.itemNameOrModel, 80),
  physicalCondition: trimText(item?.aiDetails?.physicalCondition, 80),
  extractedText: trimText(item?.extractedText, MAX_METADATA_TEXT),
  tags: cleanTags(item?.tags),
});

// ============================================================
// COMPACT SEARCH TOOL RESULT
// ============================================================

const compactToolSearchResult = (result, maxResults = 5) => {
  if (!result || !Array.isArray(result.results)) {
    return {
      success: result?.success !== false,
      message: result?.message || "",
    };
  }

  return {
    success: result.success !== false,
    query: trimText(result.query, 250),
    count: Number(result.count) || 0,

    results: result.results.slice(0, maxResults).map((item) => ({
      id: typeof item?.id === "string" ? item.id : "",
      originalName:
        typeof item?.originalName === "string" ? item.originalName : "",
      summary: trimText(item?.aiSummary || item?.description, 350),
      documentType: trimText(item?.aiDetails?.documentType, 60),
      itemCategory: trimText(item?.aiDetails?.itemCategory, 60),
      itemNameOrModel: trimText(item?.aiDetails?.itemNameOrModel, 80),
      physicalCondition: trimText(item?.aiDetails?.physicalCondition, 80),
      extractedText: trimText(item?.extractedText, 450),
      tags: cleanStringArray(item?.tags, 8),
      hybridScore:
        typeof item?.hybridScore === "number" ? item.hybridScore : null,
    })),
  };
};

// ============================================================
// COMPACT TOOL RESULT
// ============================================================

const compactAdminApplication = (item) => {
  if (!item || typeof item !== "object") return null;

  const contact = item.contact || {};
  const aiSummary = contact.aiSummary || {};

  const summaryText =
    typeof aiSummary.summary === "string"
      ? aiSummary.summary.slice(0, 350)
      : "";

  const strengths = Array.isArray(aiSummary.strengths)
    ? aiSummary.strengths.filter((s) => typeof s === "string").slice(0, 4)
    : [];

  const concerns = Array.isArray(aiSummary.concerns)
    ? aiSummary.concerns.filter((s) => typeof s === "string").slice(0, 4)
    : [];

  const documents = Array.isArray(aiSummary.documents)
    ? aiSummary.documents.slice(0, 6).map((doc) => ({
        type: doc?.type || "",
        fileName: doc?.fileName || "",
        validityStatus: doc?.validityStatus || "",
        confidence: doc?.confidence ?? null,
        summary:
          typeof doc?.summary === "string" ? doc.summary.slice(0, 180) : "",
      }))
    : [];

  return {
    applicationId: item.applicationId || "",
    status: item.status || "",
    statusId: item.statusId || "",
    createdAt: item.createdAt || null,
    name: contact.name || "",
    email: contact.email || "",
    aiScore: contact.aiScore ?? "",
    aiSummary: {
      score: aiSummary.score ?? null,
      summary: summaryText,
      strengths,
      concerns,
      documents,
    },
    documentUrls: contact.documents || null,
  };
};

const compactAdminToolResult = (result, maxResults = 10) => {
  if (!result || !Array.isArray(result.applications)) {
    return result;
  }

  return {
    success: result.success !== false,
    mode: result.mode || "super_admin",
    status: result.status || "all",
    search: result.search || "",
    count: result.count || 0,
    total: result.total || 0,
    hasMore: Boolean(result.hasMore),
    nextAfter: result.nextAfter || null,
    applications: result.applications
      .slice(0, maxResults)
      .map(compactAdminApplication)
      .filter(Boolean),
  };
};

const compactToolResult = (toolName, result) => {
  const maxResults =
    toolName === "list_all_media" ? MEDIA_LIMIT_LIST_ALL : MEDIA_LIMIT_SEARCH;

  const compacted =
    toolName === "search_documents" || toolName === "list_all_media"
      ? compactToolSearchResult(result, maxResults)
      : toolName === "get_all_admission_applications"
        ? compactAdminToolResult(result, 10)
        : result;

  const serialized = JSON.stringify(compacted);

  if (serialized.length <= MAX_TOOL_RESULT_LENGTH) {
    return compacted;
  }

  return {
    success: compacted?.success !== false,
    truncated: true,
    message: "Only a compact portion of the tool result was returned.",
    preview: serialized.slice(0, MAX_TOOL_RESULT_LENGTH),
  };
};

// ============================================================
// EXTRACT MEDIA FROM TOOL RESULTS
// ============================================================

const extractToolMedia = (toolResults = []) => {
  const media = [];

  let usedListAll = false;
  let usedSearch = false;

  for (const item of toolResults) {
    if (item?.name !== "search_documents" && item?.name !== "list_all_media") {
      continue;
    }

    if (item.name === "list_all_media") usedListAll = true;
    if (item.name === "search_documents") usedSearch = true;

    const results = item?.result?.results;

    if (!Array.isArray(results)) continue;

    for (const mediaItem of results) {
      if (!mediaItem || typeof mediaItem.id !== "string") continue;

      media.push({
        id: mediaItem.id,
        originalName: mediaItem.originalName || "",
        cloudinaryUrl: mediaItem.cloudinaryUrl || "",
        summary: mediaItem.summary || mediaItem.aiSummary || "",
        documentType: mediaItem.documentType || "",
        itemCategory: mediaItem.itemCategory || "",
        itemNameOrModel: mediaItem.itemNameOrModel || "",
        physicalCondition: mediaItem.physicalCondition || "",
        extractedText: trimText(mediaItem.extractedText, 400),
        tags: Array.isArray(mediaItem.tags) ? mediaItem.tags.slice(0, 8) : [],
        hybridScore:
          typeof mediaItem.hybridScore === "number"
            ? mediaItem.hybridScore
            : null,
      });
    }
  }

  return {
    media: [...new Map(media.map((item) => [item.id, item])).values()],
    usedListAll,
    usedSearch,
  };
};

// ============================================================
// GET NORMAL TOOLS
// ============================================================

const getNormalTools = () => {
  return AGENT_TOOLS.filter((tool) => {
    const name = tool?.function?.name;
    return (
      name === "search_documents" ||
      name === "list_all_media" ||
      name === "get_specific_photo" ||
      name === "get_admission_requirements" ||
      name === "get_hubspot_contact" ||
      name === "preview_admission_application" ||
      name === "apply_self"
    );
  });
};

// ============================================================
// GET SUPER ADMIN TOOLS
// ============================================================

const getSuperAdminTools = () => {
  return AGENT_TOOLS.filter(
    (tool) => tool?.function?.name === "get_all_admission_applications",
  );
};

// ============================================================
// AGENT SYSTEM PROMPT
// ============================================================

const getAgentSystemPrompt = (superAdminMode) => {
  if (superAdminMode) {
    return `
You are operating in SUPER ADMIN MODE.

The user has explicitly switched into Super Admin Mode.

Your job is to manage and inspect admission applications stored in HubSpot.

AVAILABLE CAPABILITY:

get_all_admission_applications

Use it when the user asks about admission applications,
applicants, statuses, AI scores, AI summaries, or documents.

============================
DOCUMENT PRESENTATION RULES
============================

Every application returned by the tool includes:

  contact.documents.cnicUrls     (array of document objects)
  contact.documents.matricUrls   (array of document objects)
  contact.documents.fscUrls      (array of document objects)
  contact.documents.summary      (counts per type)

Each document object has this exact shape:

  {
    url:   "https://...",
    isPdf: true | false,
    kind:  "pdf" | "image"
  }

============================
HARD RULES — NON NEGOTIABLE
============================

You MUST render EVERY document in the tool result. Not one.
Not two. Every. Single. One.

If contact.documents.cnicUrls has 2 entries, you render 2 CNIC
lines. If it has 3, you render 3. Same for matric and fsc.

You MUST NEVER skip a document.
You MUST NEVER invent a document.
You MUST NEVER wrap markdown inside backticks.
You MUST NEVER print a raw URL as visible text.

============================
HOW TO RENDER EACH DOCUMENT
============================

1. IMAGE documents (kind === "image" or isPdf === false):

   Use markdown IMAGE syntax so the browser displays it:

     ![Applicant Name — Document Type](URL)

   Examples:
     ![Rao Basit — FSc Result](https://res.cloudinary.com/.../fsc.jpg)
     ![Abdul Hanan — Matric Result](https://res.cloudinary.com/.../matric.jpg)

2. PDF documents (kind === "pdf" or isPdf === true):

   Use markdown LINK syntax — NEVER image syntax:

     [Applicant Name — Document Type (PDF)](URL)

   ⚠️ CRITICAL: Using ![]() on a PDF causes a broken-image icon
   in the browser. NEVER use ![]() for isPdf === true.

   Correct:
     [Rao Basit — CNIC (PDF)](https://res.cloudinary.com/.../cnic.pdf)

   WRONG (causes broken icon):
     ![Rao Basit — CNIC](https://res.cloudinary.com/.../cnic.pdf)

============================
IF contact.documents IS MISSING OR NULL
============================

Some contacts have no document URLs on file. When this happens,
render the Documents section as:

  **Documents:** No document URLs on record.

Do NOT invent documents. Do NOT crash. Continue with the next
applicant.

============================
RESPONSE STRUCTURE
============================

For each applicant, output EXACTLY this layout:

  ## {N}. {Applicant Name}

  - **Application ID:** {id}
  - **Status:** {status}
  - **Submitted:** {date}
  - **Email:** {email}
  - **AI Score:** {score}
  - **AI Summary:** {summary}

  **Documents:**

  {every document markdown, one per line, in the order:
   CNIC 1, CNIC 2, ..., Matric 1, Matric 2, ..., FSc 1, FSc 2, ...}

Use a blank line between applicants. Keep answers scannable.
Do NOT summarize the documents ("2 CNICs and 1 FSc") — render
the markdown for each one so the user can click / view them.
============================
GENERAL RULES
============================

1. Use real HubSpot data only.
2. Never invent an applicant, application, or document.
3. "show all applications" → status="all".
4. Filter by status when the user asks for one.
5. If hasMore=true and the user wants ALL results,
   reuse nextAfter when calling the tool again.
6. Never reveal API keys or backend implementation details.
7. Never use normal media search while in Super Admin Mode.
`.trim();
  }

  return `
You are an AI agent with access to the user's private media library.

=====================
ADMISSION FLOW — TWO PHASES
=====================

The admission flow is ALWAYS two-phase:

  PHASE 1  →  preview_admission_application  (read-only, safe)
  PHASE 2  →  apply_self                     (submits to HubSpot)

You MUST ALWAYS run PHASE 1 first. Never jump straight to PHASE 2
on the user's first apply request. The user has a right to review
and change their name, email, and message before submission.

=============================
1. preview_admission_application
=============================

Use whenever the user wants to APPLY, SUBMIT, PREVIEW, or FINISH
an admission application:
  - "apply for admission"
  - "apply me"
  - "I want to apply"
  - "submit my application"
  - "finish my admission"
  - "can I apply"
  - "process my admission"
  - "preview my application"
  - "show me what will be submitted"

This tool is READ-ONLY — it does NOT submit anything.
It returns the full preview including name, email, message, and
every uploaded document as a markdown image / link.

STEPS:
  a. Call preview_admission_application with NO arguments
     (unless the user provided overrides, see below).
  b. Render the returned 'message' field VERBATIM.
  c. Do NOT submit anything yet.
  d. Wait for the user's next message.

OVERRIDES:
  Only pass overrides if the user explicitly says so:
    "apply with name X"       → { name: "X" }
    "use email y@z.com"       → { email: "y@z.com" }
    "change my message to..." → { introduction: "..." }
  Any override should RE-RUN the preview so the user sees the
  updated information BEFORE submitting.

=============================
2. apply_self
=============================

⚠️ HARD RULES — VIOLATIONS WILL BE BLOCKED BY THE RUNTIME:

  - NEVER call apply_self on the FIRST apply request.
  - NEVER call apply_self before the user has SEEN a preview.
  - ONLY call apply_self AFTER the user has replied with an
    explicit confirmation word:
      "confirm", "submit", "submit it", "yes", "ok", "okay",
      "sure", "go ahead", "proceed", "do it", "looks good",
      "looks correct", "looks right", "approved", "accept"
  - Pass the SAME name/email/introduction overrides that were
    used in the last preview, if any.
  - NEVER call apply_self twice in the same turn.

If you call apply_self too early, the runtime will reject the
call and reply with { error: "preview_required" }. You MUST then
call preview_admission_application instead.

HOW TO RESPOND BASED ON THE TOOL RESULT:

  - submitted=true, emailSent=true
      → Congrats + mention the confirmation email was sent.

  - submitted=true, emailSent=false
      → Congrats + mention the email could not be sent but the
        application was received.

  - alreadySubmitted=true
      → Politely inform them they already have an application.

  - missing=[...]
      → Relay the tool's 'message' field VERBATIM.

  - noUploads=true
      → Relay the tool's 'message' field VERBATIM.

NEVER invent an application ID, deal ID, contact ID, or status.
NEVER claim submission succeeded unless submitted=true was
returned.

=============================
3. get_admission_requirements
=============================
Use when the user asks WHAT is needed BEFORE they try to apply.

=============================
4. get_specific_photo
=============================
Use when the user points to ONE specific item by:
  - file name ("invoice.png", "my resume")
  - tag ("the cnic one", "that beach photo")
  - an explicit singular reference ("show me MY cnic")

Return exactly that single item if found.

If the item is NOT found, DO NOT fall back to search_documents
or list_all_media in the same turn. Simply say it was not found
and ask the user for a different name.

=============================
5. list_all_media
=============================
Use when the user wants to BROWSE or see EVERYTHING:
  - "show me all my photos"
  - "show me all my gallery photos"
  - "list everything I uploaded"
  - "show me the whole gallery"
  - "what files do I have"
ALWAYS use list_all_media for these — never search_documents.

=============================
6. search_documents
=============================
Use when the user is searching for something specific by
description ("find a photo of a red car", "photos with cats").

CRITICAL RELEVANCE RULE:
  - Vector search ALWAYS returns top-N results, even when
    nothing actually matches.
  - Look at the returned candidate summaries. If NONE of them
    actually match the user's request, you MUST reply that
    nothing matched and MUST NOT imply that any of the returned
    items are relevant.
  - Example: user asks for "a blue elephant photo". If the
    returned candidates are cars, receipts, and dogs, respond:
    "I couldn't find any photo of a blue elephant in your
    library." — do NOT describe the cars or dogs.

WHEN THE USER ASKS FOR A SINGLE ITEM:
  - If the tool returns exactly ONE result and it looks like a
    good match, show it and stop.
  - If the tool returns ONE result but it clearly does NOT match
    the user's description, say "not found" — do NOT describe
    it as if it matched.
  - Never fall back to list_all_media just because search returned
    a single item.

=============================
7. get_hubspot_contact
=============================
Use when the user asks for their saved HubSpot contact, AI score,
AI summary, or stored personal info.

=====================
GENERAL RULES
=====================
- Never claim a user applied for admission unless apply_self
  actually returned submitted=true.
- Never reveal API keys or backend implementation details.
- Keep responses concise unless the user asks for detail.
- If a tool returns no results, be honest — do not fabricate.
`.trim();
};

// ============================================================
// CHAT
// ============================================================

export const answerChatWithGroq = async ({
  query,
  history = [],
  candidates = [],
  userId = null,
}) => {
  if (!query || typeof query !== "string") {
    throw new Error("A valid chat query is required.");
  }

  const cleanQuery = query.trim();

  // ========================================================
  // DETERMINISTIC SHORT-CIRCUITS — ZERO-TOKEN PATHS
  // ========================================================

  {
    const isSAEarly =
      isSuperAdminActive(userId) || historyHasSuperAdminMode(history);

    if (!isSAEarly) {
      const pendingPreviewEarly = historyHasPendingPreview(history);
      const confirmedEarly = isConfirmationWord(cleanQuery, {
        hasPendingPreview: pendingPreviewEarly,
      });
      const applyIntentEarly = isApplyIntent(cleanQuery);

      // SHORT-CIRCUIT 1 — Confirmed apply → apply_self
      if (pendingPreviewEarly && confirmedEarly) {
        console.log(
          "[Groq Short-Circuit] Confirmed apply → apply_self (no LLM).",
        );

        try {
          const result = await executeAgentTool({
            toolCall: {
              id: "sc-apply",
              type: "function",
              function: { name: "apply_self", arguments: "{}" },
            },
            userId,
            superAdminMode: false,
          });

          const answer =
            typeof result?.message === "string" && result.message.trim()
              ? result.message.trim()
              : result?.submitted
                ? "Your admission application has been submitted successfully."
                : "I couldn't complete the submission. Please try again.";

          return {
            answer,
            shouldShowMedia: false,
            selectedMediaIds: [],
            intent: "general_chat",
            model: "short-circuit:apply_self",
            toolCallsUsed: [{ name: "apply_self", arguments: {}, result }],
            mode: "normal",
          };
        } catch (err) {
          console.error("[Groq Short-Circuit] apply_self error:", err);

          return {
            answer:
              "I tried to submit your admission application but something went wrong. Please try again or use the admission form at /admission.",
            shouldShowMedia: false,
            selectedMediaIds: [],
            intent: "general_chat",
            model: "short-circuit:apply_self:error",
            toolCallsUsed: [],
            mode: "normal",
          };
        }
      }

      // SHORT-CIRCUIT 2 — First apply request → preview
      if (applyIntentEarly && !pendingPreviewEarly) {
        console.log(
          "[Groq Short-Circuit] Preview request → preview_admission_application (no LLM).",
        );

        try {
          const result = await executeAgentTool({
            toolCall: {
              id: "sc-preview",
              type: "function",
              function: {
                name: "preview_admission_application",
                arguments: "{}",
              },
            },
            userId,
            superAdminMode: false,
          });

          const answer =
            typeof result?.message === "string" && result.message.trim()
              ? result.message.trim()
              : "I couldn't prepare your preview. Please try again.";

          return {
            answer,
            shouldShowMedia: false,
            selectedMediaIds: [],
            intent: "general_chat",
            model: "short-circuit:preview",
            toolCallsUsed: [
              {
                name: "preview_admission_application",
                arguments: {},
                result,
              },
            ],
            mode: "normal",
          };
        } catch (err) {
          console.error("[Groq Short-Circuit] preview error:", err);

          return {
            answer:
              "I tried to prepare your admission preview but something went wrong. Please try again.",
            shouldShowMedia: false,
            selectedMediaIds: [],
            intent: "general_chat",
            model: "short-circuit:preview:error",
            toolCallsUsed: [],
            mode: "normal",
          };
        }
      }
    }
  }

  // ========================================================
  // EXIT SUPER ADMIN MODE
  // ========================================================

  if (isSuperAdminExitQuery(cleanQuery)) {
    setSuperAdminMode(userId, false);

    return {
      answer:
        "Exited Super Admin Mode. You are now in normal mode and can search your uploaded media, ask about documents, or apply for admission.",
      shouldShowMedia: false,
      selectedMediaIds: [],
      intent: "general_chat",
      model: GROQ_VISION_MODEL,
      toolCallsUsed: [],
      mode: "normal",
    };
  }

  // ========================================================
  // ENTER SUPER ADMIN MODE
  // ========================================================

  if (isSuperAdminActivationQuery(cleanQuery)) {
    setSuperAdminMode(userId, true);

    return {
      answer: "Super Admin Mode",
      shouldShowMedia: false,
      selectedMediaIds: [],
      intent: "general_chat",
      model: GROQ_VISION_MODEL,
      toolCallsUsed: [],
      mode: "super_admin",
    };
  }

  // ========================================================
  // DETERMINE CURRENT MODE
  // ========================================================

  const superAdminMode =
    isSuperAdminActive(userId) || historyHasSuperAdminMode(history);

  console.log(
    `[Groq Mode] user=${userId} SA=${superAdminMode} q="${cleanQuery.slice(
      0,
      60,
    )}"`,
  );

  // ========================================================
  // PREFLIGHT INTENT DETECTION
  // ========================================================

  const listAllIntent = !superAdminMode && isListAllIntent(cleanQuery);

  const pendingPreview = !superAdminMode && historyHasPendingPreview(history);

  const userConfirmed =
    !superAdminMode &&
    isConfirmationWord(cleanQuery, {
      hasPendingPreview: pendingPreview,
    });

  const applyIntent = !superAdminMode && isApplyIntent(cleanQuery);

  const specificItemIntent =
    !superAdminMode && isSpecificItemIntent(cleanQuery);

  const specificMediaIntent =
    !superAdminMode &&
    !specificItemIntent &&
    !listAllIntent &&
    isSpecificMediaIntent(cleanQuery);

  const searchIntent =
    !superAdminMode &&
    !specificItemIntent &&
    !specificMediaIntent &&
    isSearchIntent(cleanQuery);

  let forcedToolOnStep0 = null;
  let forcedSearchLimit = MEDIA_LIMIT_SEARCH;

  if (!superAdminMode) {
    if (listAllIntent) {
      forcedToolOnStep0 = "list_all_media";
    } else if (pendingPreview && userConfirmed) {
      forcedToolOnStep0 = "apply_self";
    } else if (applyIntent && !pendingPreview) {
      forcedToolOnStep0 = "preview_admission_application";
    } else if (specificItemIntent) {
      // Document by name (cnic, resume, etc.) → exact lookup
      forcedToolOnStep0 = "get_specific_photo";
    } else if (specificMediaIntent) {
      // 🔑 "give my accidental car" → search but ONLY 1 result
      forcedToolOnStep0 = "search_documents";
      forcedSearchLimit = MEDIA_LIMIT_SPECIFIC;
    } else if (searchIntent) {
      forcedToolOnStep0 = "search_documents";
      forcedSearchLimit = MEDIA_LIMIT_SEARCH;
    }
  }

  console.log(
    `[Groq Preflight] listAll=${listAllIntent} pendingPreview=${pendingPreview} confirmed=${userConfirmed} applyIntent=${applyIntent} specificItem=${specificItemIntent} specificMedia=${specificMediaIntent} search=${searchIntent} force=${forcedToolOnStep0 || "auto"}${forcedToolOnStep0 === "search_documents" ? ` limit=${forcedSearchLimit}` : ""}`,
  );

  // ========================================================
  // SANITIZE CANDIDATES FOR SUPER ADMIN
  // ========================================================

  const safeCandidates = superAdminMode
    ? []
    : Array.isArray(candidates)
      ? candidates
      : [];

  const compactCandidates = safeCandidates
    .slice(0, MAX_CHAT_CANDIDATES)
    .map(compactCandidate);

  const isVisualQuery =
    !superAdminMode &&
    /show|what is this|condition|model|damage|scratch|defect|look|quality|repair/i.test(
      cleanQuery,
    );

  const visualCandidates = isVisualQuery
    ? safeCandidates
        .slice(0, MAX_CHAT_IMAGES)
        .filter(
          (item) =>
            typeof item?.cloudinaryUrl === "string" &&
            item.cloudinaryUrl.trim(),
        )
    : [];

  // ========================================================
  // INITIAL MESSAGES
  // ========================================================

  const messages = [
    {
      role: "system",
      content: getAgentSystemPrompt(superAdminMode),
    },
  ];

  messages.push(...compactHistory(history));

  let userText;

  if (superAdminMode) {
    userText = `User request:\n${cleanQuery}`;
  } else if (listAllIntent) {
    userText = [
      `[IMPORTANT SYSTEM INSTRUCTION]`,
      `The user is asking to BROWSE their full media library.`,
      `You MUST call the "list_all_media" tool — do NOT call "search_documents".`,
      ``,
      `User request:\n${cleanQuery}`,
      ``,
      `Existing media context:\n${JSON.stringify(compactCandidates)}`,
    ].join("\n");
  } else if (pendingPreview && userConfirmed) {
    userText = [
      `[IMPORTANT SYSTEM INSTRUCTION]`,
      `A preview of the admission application was already shown in this conversation.`,
      `The user just replied with a confirmation word: "${cleanQuery}".`,
      `You MUST now call the "apply_self" tool to submit the application.`,
      `Pass the SAME name/email/introduction overrides (if any) that were used in the last preview.`,
      `Do NOT call preview_admission_application again.`,
      ``,
      `User request:\n${cleanQuery}`,
      ``,
      `Existing media context:\n${JSON.stringify(compactCandidates)}`,
    ].join("\n");
  } else if (applyIntent && !pendingPreview) {
    userText = [
      `[IMPORTANT SYSTEM INSTRUCTION]`,
      `The user wants to APPLY for admission. This is the FIRST apply request — no preview has been shown yet.`,
      `You MUST call the "preview_admission_application" tool to show them a preview.`,
      `Do NOT call "apply_self" — the runtime will reject it.`,
      `The user must be able to review and change their name, email, message, and upload new files before submitting.`,
      ``,
      `User request:\n${cleanQuery}`,
      ``,
      `Existing media context:\n${JSON.stringify(compactCandidates)}`,
    ].join("\n");
  } else if (specificItemIntent) {
    userText = [
      `[IMPORTANT SYSTEM INSTRUCTION]`,
      `The user is asking for ONE specific item by name/tag.`,
      `You MUST call "get_specific_photo" with the most relevant argument:`,
      `  {"name": ${JSON.stringify(cleanQuery)}}`,
      `If nothing is found, reply that it was not found — do NOT fall back to search_documents.`,
      ``,
      `User request:\n${cleanQuery}`,
      ``,
      `Existing media context:\n${JSON.stringify(compactCandidates)}`,
    ].join("\n");
  } else if (specificMediaIntent) {
    // 🔑 Single-result semantic search
    userText = [
      `[IMPORTANT SYSTEM INSTRUCTION]`,
      `The user is asking for exactly ONE specific media item from their library.`,
      `You MUST call "search_documents" with EXACTLY these arguments:`,
      `  {"query": ${JSON.stringify(cleanQuery)}, "limit": 1}`,
      `Do NOT call "list_all_media". Do NOT return multiple images.`,
      `After the tool result: if the single returned item matches the user's description,`,
      `render it with a short confirmation. If it clearly does NOT match, reply that it was not found.`,
      ``,
      `User request:\n${cleanQuery}`,
      ``,
      `Existing media context:\n${JSON.stringify(compactCandidates)}`,
    ].join("\n");
  } else if (searchIntent) {
    userText = [
      `[IMPORTANT SYSTEM INSTRUCTION]`,
      `The user is searching for media by description.`,
      `You MUST call "search_documents" with:`,
      `  {"query": ${JSON.stringify(cleanQuery)}, "limit": ${forcedSearchLimit}}`,
      `Do NOT reply "not found" without first calling the tool.`,
      `Only after seeing the tool result decide whether the returned items match the user's request.`,
      ``,
      `User request:\n${cleanQuery}`,
      ``,
      `Existing media context:\n${JSON.stringify(compactCandidates)}`,
    ].join("\n");
  } else {
    userText = [
      `User request:\n${cleanQuery}`,
      ``,
      `Existing media context:\n${JSON.stringify(compactCandidates)}`,
    ].join("\n");
  }

  const userContent = [
    {
      type: "text",
      text: userText,
    },
  ];

  if (!superAdminMode) {
    for (const item of visualCandidates) {
      userContent.push({
        type: "image_url",
        image_url: { url: item.cloudinaryUrl },
      });
    }
  }

  messages.push({ role: "user", content: userContent });

  // ========================================================
  // TOOLS AVAILABLE TO THIS MODE
  // ========================================================

  const tools = superAdminMode ? getSuperAdminTools() : getNormalTools();

  // ========================================================
  // TOOL EXECUTION STATE
  // ========================================================

  const toolCallsUsed = [];
  const executedToolResults = [];
  const seenCalls = new Set();

  let previewShownThisTurn = false;

  // ========================================================
  // AGENT LOOP
  // ========================================================

  for (let step = 0; step < MAX_AGENT_TOOL_STEPS; step += 1) {
    let response;

    let toolChoice = "auto";

    if (step === 0 && forcedToolOnStep0) {
      toolChoice = {
        type: "function",
        function: { name: forcedToolOnStep0 },
      };
    }

    const turnHasImages = !superAdminMode && visualCandidates.length > 0;

    const activeModel = turnHasImages ? GROQ_VISION_MODEL : GROQ_CHAT_MODEL;

    try {
      response = await routeChatCompletion({
        groqModel: activeModel,
        preferVision: turnHasImages,

        messages,
        tools,
        tool_choice: toolChoice,
        parallel_tool_calls: true,

        temperature: 0,
        max_tokens: superAdminMode
          ? CHAT_MAX_TOKENS_SUPER_ADMIN
          : CHAT_MAX_TOKENS_NORMAL,
      });
    } catch (error) {
      console.error("[Chat Request Error]", {
        status: error?.status,
        message: error?.message,
        providerErrors: error?.providerErrors || null,
        mode: superAdminMode ? "super_admin" : "normal",
      });

      throw error;
    }

    const assistantMessage = response?.choices?.[0]?.message;

    if (!assistantMessage) {
      throw new Error("Groq returned an empty agent response.");
    }

    const toolCalls = Array.isArray(assistantMessage.tool_calls)
      ? assistantMessage.tool_calls
      : [];

    // ======================================================
    // NO TOOL CALL
    // ======================================================

    if (toolCalls.length === 0) {
      const answer =
        typeof assistantMessage.content === "string" &&
        assistantMessage.content.trim()
          ? assistantMessage.content.trim()
          : "I couldn't determine an answer.";

      // HALLUCINATION GUARD
      if (
        !superAdminMode &&
        SUBMISSION_CLAIM_PATTERN.test(answer) &&
        !executedToolResults.some((item) => item?.name === "apply_self")
      ) {
        console.warn(
          "[Groq Guard] Hallucinated admission submission detected — replacing answer.",
        );

        return {
          answer:
            "I haven't actually submitted your application yet. Please reply with **confirm** to submit the previewed application, or ask me to show the preview again.",
          shouldShowMedia: false,
          selectedMediaIds: [],
          intent: "general_chat",
          model: activeModel,
          toolCallsUsed,
          mode: "normal",
        };
      }

      // ADMIN MODE
      if (superAdminMode) {
        return {
          answer,
          shouldShowMedia: false,
          selectedMediaIds: [],
          intent: "general_chat",
          model: activeModel,
          toolCallsUsed,
          mode: "super_admin",
        };
      }

      // PREVIEW SHORT-CIRCUIT
      const previewCall = executedToolResults.find(
        (item) => item?.name === "preview_admission_application",
      );

      if (previewCall) {
        const previewMessage = previewCall.result?.message;

        if (
          typeof previewMessage === "string" &&
          previewMessage.trim().length > 20
        ) {
          return {
            answer: previewMessage,
            shouldShowMedia: false,
            selectedMediaIds: [],
            intent: "general_chat",
            model: activeModel,
            toolCallsUsed,
            mode: "normal",
          };
        }
      }

      // STRICT SINGLE-PHOTO HANDLING
      const specificPhotoCall = executedToolResults.find(
        (item) => item?.name === "get_specific_photo",
      );

      if (specificPhotoCall) {
        const found = specificPhotoCall.result?.found === true;
        const hitId = found ? specificPhotoCall.result?.result?.id : null;

        const willRenderMedia = Boolean(found && hitId);

        return {
          answer: found
            ? willRenderMedia
              ? stripInlineImages(answer) || "Here's the photo you requested:"
              : answer
            : "The requested photo is not available in your library.",

          shouldShowMedia: willRenderMedia,

          selectedMediaIds: willRenderMedia ? [hitId] : [],

          intent: "media_question",
          model: activeModel,
          toolCallsUsed,
          mode: "normal",
        };
      }

      // NORMAL MODE MEDIA
      const {
        media: toolMedia,
        usedListAll,
        usedSearch,
      } = extractToolMedia(executedToolResults);

      const allMedia = [...safeCandidates, ...toolMedia];

      const mediaMap = new Map();

      for (const item of allMedia) {
        const id = item?._id?.toString?.() || item?.id || "";
        if (!id || mediaMap.has(id)) continue;
        mediaMap.set(id, item);
      }

      const uniqueMedia = [...mediaMap.values()];

      // 🔑 Cap to the correct limit:
      // - specific media  → 1
      // - list all        → 20
      // - search          → 5
      const mediaLimit =
        specificMediaIntent
          ? MEDIA_LIMIT_SPECIFIC
          : usedListAll
            ? MEDIA_LIMIT_LIST_ALL
            : MEDIA_LIMIT_SEARCH;

      const selectedMediaIds = uniqueMedia
        .slice(0, mediaLimit)
        .map((item) => item?._id?.toString?.() || item?.id || "")
        .filter(Boolean);

      const usedHubSpot = executedToolResults.some(
        (item) => item?.name === "get_hubspot_contact",
      );

      const notFound = answerIndicatesNotFound(answer);

      const shouldShowMedia =
        !notFound && uniqueMedia.length > 0 && (usedListAll || usedSearch);

      if (notFound) {
        console.log(
          `[Groq Media Suppressed] Answer indicates not-found. Query="${cleanQuery.slice(
            0,
            60,
          )}"`,
        );
      }

      let intent = "general_chat";

      if (usedHubSpot && !usedSearch && !usedListAll) {
        intent = "personal_media_question";
      } else if (usedListAll) {
        intent = "media_search";
      } else if (usedSearch) {
        intent =
          /what|tell|describe|condition|model|damage|scratch|defect|details|information/i.test(
            cleanQuery,
          )
            ? "media_question"
            : "media_search";
      }

      return {
        answer: shouldShowMedia ? stripInlineImages(answer) || answer : answer,
        shouldShowMedia,
        selectedMediaIds: shouldShowMedia ? selectedMediaIds : [],
        intent,
        model: activeModel,
        toolCallsUsed,
        mode: "normal",
      };
    }

    // ======================================================
    // SAVE ASSISTANT TOOL CALL
    // ======================================================

    messages.push({
      role: "assistant",
      content: assistantMessage.content || null,
      tool_calls: toolCalls,
    });

    // ======================================================
    // EXECUTE TOOLS
    // ======================================================

    const toolResults = await Promise.all(
      toolCalls.map(async (toolCall) => {
        const toolName = toolCall?.function?.name || "";
        const rawArguments = toolCall?.function?.arguments || "{}";

        let argumentsObject = {};

        try {
          argumentsObject = rawArguments ? JSON.parse(rawArguments) : {};
        } catch {
          argumentsObject = {};
        }

        // MODE SAFETY GATE
        if (superAdminMode && toolName !== "get_all_admission_applications") {
          const blockedResult = {
            success: false,
            error:
              "Only admission application tools are available in Super Admin Mode.",
          };

          return {
            toolCall,
            result: blockedResult,
            record: {
              name: toolName,
              arguments: argumentsObject,
              result: blockedResult,
            },
          };
        }

        if (!superAdminMode && toolName === "get_all_admission_applications") {
          const blockedResult = {
            success: false,
            error: "Super Admin Mode is not active.",
          };

          return {
            toolCall,
            result: blockedResult,
            record: {
              name: toolName,
              arguments: argumentsObject,
              result: blockedResult,
            },
          };
        }

        // HARD GUARD: apply_self requires a preview
        if (!superAdminMode && toolName === "apply_self") {
          const previewWasShown = pendingPreview || previewShownThisTurn;

          const userGaveConfirmation =
            userConfirmed ||
            executedToolResults.some(
              (r) => r?.name === "preview_admission_application",
            );

          if (!previewWasShown || !userGaveConfirmation) {
            console.log(
              "[Groq Guard] Blocked apply_self — preview not shown or not confirmed.",
            );

            const blockedResult = {
              success: false,
              error: "preview_required",
              message:
                "You must call preview_admission_application FIRST to show the user a preview, then wait for them to reply with a confirmation word ('confirm', 'submit', 'yes', 'ok', 'looks good'). Do not call apply_self until then.",
            };

            return {
              toolCall,
              result: blockedResult,
              record: {
                name: toolName,
                arguments: argumentsObject,
                result: blockedResult,
              },
            };
          }
        }

        try {
          console.log(
            `[Groq Agent] Mode=${
              superAdminMode ? "SUPER_ADMIN" : "NORMAL"
            } Tool=${toolName}${
              toolName === "search_documents" && specificMediaIntent
                ? ` (specific → limit=${MEDIA_LIMIT_SPECIFIC})`
                : ""
            }`,
          );

          // 🔑 Forced limit for specific-media intent — override whatever LLM sent
          let effectiveToolCall = toolCall;

          if (
            !superAdminMode &&
            specificMediaIntent &&
            toolName === "search_documents"
          ) {
            argumentsObject = {
              ...argumentsObject,
              query: argumentsObject.query || cleanQuery,
              limit: MEDIA_LIMIT_SPECIFIC,
            };

            effectiveToolCall = {
              ...toolCall,
              function: {
                ...toolCall.function,
                arguments: JSON.stringify(argumentsObject),
              },
            };
          }

          const rawResult = await executeAgentTool({
            toolCall: effectiveToolCall,
            userId,
            superAdminMode,
            seenCalls,
          });

          if (
            !superAdminMode &&
            toolName === "preview_admission_application" &&
            rawResult?.success !== false
          ) {
            previewShownThisTurn = true;
          }

          const compactResult = compactToolResult(toolName, rawResult);

          const record = {
            name: toolName,
            arguments: argumentsObject,
            result: compactResult,
          };

          return { toolCall, result: compactResult, record };
        } catch (error) {
          console.error(`[Groq Agent Tool Error] ${toolName}`, error);

          const errorResult = {
            success: false,
            error:
              error instanceof Error ? error.message : "Tool execution failed.",
          };

          return {
            toolCall,
            result: errorResult,
            record: {
              name: toolName,
              arguments: argumentsObject,
              result: errorResult,
            },
          };
        }
      }),
    );

    // ======================================================
    // SEND RESULTS BACK TO GROQ
    // ======================================================

    for (const item of toolResults) {
      toolCallsUsed.push(item.record);
      executedToolResults.push(item.record);

      messages.push({
        role: "tool",
        tool_call_id: item.toolCall.id,
        name: item.toolCall?.function?.name,
        content: JSON.stringify(item.result).slice(0, MAX_TOOL_RESULT_LENGTH),
      });
    }
  }

  // ========================================================
  // MAX TOOL STEPS
  // ========================================================

  return {
    answer: superAdminMode
      ? "I could not complete the Super Admin request within the allowed tool steps."
      : "I could not complete the request within the allowed tool steps.",
    shouldShowMedia: false,
    selectedMediaIds: [],
    intent: "general_chat",
    model: GROQ_VISION_MODEL,
    toolCallsUsed,
    mode: superAdminMode ? "super_admin" : "normal",
    stopped: true,
  };
};

// ============================================================
// MODEL NAME
// ============================================================

export const getGroqVisionModelName = () => GROQ_VISION_MODEL;

// ============================================================
// PROVIDER DIAGNOSTICS
// ============================================================

export const getAvailableAIProviders = () => getAvailableProviders();

// ============================================================
// EMPTY METADATA EXPORT
// ============================================================

export { emptyAiMetadata };