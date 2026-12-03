import fetch from "node-fetch";
import path from "path";

// ============================================================
// CONFIGURATION (Optimized for Speed & Fallback)
// ============================================================

// Primary model: Use fast-lite model first to avoid 503 high-demand bottlenecks
const MODEL_NAME =
  process.env.ADMISSION_AI_MODEL ||
  "gemini-3.1-flash-lite";

// Fallback model: Heavier model if needed
const FALLBACK_MODEL =
  process.env.ADMISSION_AI_FALLBACK_MODEL ||
  "gemini-3.5-flash";

// Gemini REST API
const GEMINI_API_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/models";

// Keep output controlled
const MAX_OUTPUT_TOKENS = Number(
  process.env.ADMISSION_AI_MAX_TOKENS || 1800,
);

// Keep retries at 0 so it immediately switches to the fallback model on a 503 error
const MAX_RETRIES = Number(
  process.env.ADMISSION_AI_MAX_RETRIES || 0,
);

// Retry these transient statuses (if retries > 0)
const RETRYABLE_STATUS_CODES = new Set([
  408,
  429,
  500,
  502,
  503,
  504,
]);
// ============================================================
// JSON HELPER
// ============================================================

const parseJsonResponse = (content) => {
  if (!content) {
    throw new Error(
      "Gemini returned an empty response.",
    );
  }

  const cleaned = String(content)
    .replace(
      /^```json\s*/i,
      "",
    )
    .replace(
      /^```\s*/i,
      "",
    )
    .replace(
      /\s*```$/i,
      "",
    )
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch (error) {
    console.error(
      "[Admission AI] Invalid JSON response:",
      cleaned,
    );

    throw new Error(
      "Gemini returned incomplete or invalid JSON.",
    );
  }
};

// ============================================================
// MIME TYPE FROM FILE NAME
// ============================================================

const getMimeTypeFromFilename = (filename) => {
  const extension = path
    .extname(filename || "")
    .toLowerCase();

  const mimeMap = {
    ".pdf": "application/pdf",

    ".jpg": "image/jpeg",

    ".jpeg": "image/jpeg",

    ".png": "image/png",

    ".webp": "image/webp",

    ".gif": "image/gif",
  };

  return (
    mimeMap[extension] ||
    null
  );
};

// ============================================================
// MIME TYPE FROM URL
// ============================================================

const getMimeTypeFromUrl = (fileUrl) => {
  try {
    const pathname =
      new URL(fileUrl)
        .pathname
        .toLowerCase();

    if (
      pathname.endsWith(
        ".pdf",
      )
    ) {
      return "application/pdf";
    }

    if (
      pathname.endsWith(
        ".jpg",
      ) ||
      pathname.endsWith(
        ".jpeg",
      )
    ) {
      return "image/jpeg";
    }

    if (
      pathname.endsWith(
        ".png",
      )
    ) {
      return "image/png";
    }

    if (
      pathname.endsWith(
        ".webp",
      )
    ) {
      return "image/webp";
    }

    if (
      pathname.endsWith(
        ".gif",
      )
    ) {
      return "image/gif";
    }

    return null;
  } catch {
    return null;
  }
};

// ============================================================
// FETCH CLOUDINARY FILE
// ============================================================

const fetchFileAsBase64 =
  async ({
    fileUrl,
    originalName,
  }) => {
    if (!fileUrl) {
      throw new Error(
        "Document URL is required.",
      );
    }

    const response =
      await fetch(
        fileUrl,
        {
          method:
            "GET",
        },
      );

    if (!response.ok) {
      throw new Error(
        `Unable to download document from Cloudinary. HTTP ${response.status}.`,
      );
    }

    const arrayBuffer =
      await response.arrayBuffer();

    const buffer =
      Buffer.from(
        arrayBuffer,
      );

    if (!buffer.length) {
      throw new Error(
        `Downloaded document "${originalName || "file"}" is empty.`,
      );
    }

    const mimeFromFilename =
      getMimeTypeFromFilename(
        originalName,
      );

    const responseMimeType =
      response.headers.get(
        "content-type",
      );

    const cleanResponseMimeType =
      responseMimeType
        ?.split(";")[0]
        ?.trim()
        ?.toLowerCase();

    const validResponseMime =
      cleanResponseMimeType &&
      (
        cleanResponseMimeType ===
          "application/pdf" ||
        cleanResponseMimeType.startsWith(
          "image/",
        )
      )
        ? cleanResponseMimeType
        : null;

    const mimeFromUrl =
      getMimeTypeFromUrl(
        fileUrl,
      );

    // Prefer filename -> response header -> URL.
    const detectedMimeType =
      mimeFromFilename ||
      validResponseMime ||
      mimeFromUrl;

    if (!detectedMimeType) {
      throw new Error(
        `Unable to determine document type for "${originalName || "file"}".`,
      );
    }

    return {
      base64:
        buffer.toString(
          "base64",
        ),

      mimeType:
        detectedMimeType,

      size:
        buffer.length,
    };
  };

// ============================================================
// DOCUMENT RESPONSE SCHEMA
// IMPORTANT:
// Do NOT add additionalProperties here.
// ============================================================

const documentResponseSchema = {
  type: "object",

  properties: {
    documentType: {
      type: "string",
    },

    validityStatus: {
      type: "string",

      enum: [
        "valid",
        "invalid",
      ],
    },

    confidence: {
      type: "integer",

      minimum: 0,

      maximum: 100,
    },

    personName: {
      type: "string",
    },

    fatherName: {
      type: "string",
    },

    documentNumber: {
      type: "string",
    },

    dateOfBirth: {
      type: "string",
    },

    institution: {
      type: "string",
    },

    board: {
      type: "string",
    },

    rollNumber: {
      type: "string",
    },

    exam: {
      type: "string",
    },

    year: {
      type: "string",
    },

    marksObtained: {
      type: "string",
    },

    totalMarks: {
      type: "string",
    },

    percentage: {
      type: "string",
    },

    grade: {
      type: "string",
    },

    subjects: {
      type: "array",

      maxItems: 12,

      items: {
        type: "string",
      },
    },

    keyFacts: {
      type: "array",

      maxItems: 10,

      items: {
        type: "string",
      },
    },

    summary: {
      type: "string",
    },
  },

  required: [
    "documentType",
    "validityStatus",
    "confidence",
    "personName",
    "fatherName",
    "documentNumber",
    "dateOfBirth",
    "institution",
    "board",
    "rollNumber",
    "exam",
    "year",
    "marksObtained",
    "totalMarks",
    "percentage",
    "grade",
    "subjects",
    "keyFacts",
    "summary",
  ],
};

// ============================================================
// PROFILE RESPONSE SCHEMA
// ============================================================

const profileResponseSchema = {
  type: "object",

  properties: {
    aiScore: {
      type: "integer",

      minimum: 0,

      maximum: 100,
    },

    aiSummary: {
      type: "string",
    },

    strengths: {
      type: "array",

      maxItems: 8,

      items: {
        type: "string",
      },
    },

    concerns: {
      type: "array",

      maxItems: 8,

      items: {
        type: "string",
      },
    },
  },

  required: [
    "aiScore",
    "aiSummary",
    "strengths",
    "concerns",
  ],
};

// ============================================================
// SLEEP
// ============================================================

const sleep = (
  milliseconds,
) =>
  new Promise(
    (resolve) =>
      setTimeout(
        resolve,
        milliseconds,
      ),
  );

// ============================================================
// SINGLE GEMINI REQUEST
// ============================================================

const callGeminiOnce =
  async ({
    model,
    contents,
    responseSchema,
  }) => {
    if (
      !process.env.GEMINI_API_KEY
    ) {
      throw new Error(
        "GEMINI_API_KEY is not configured.",
      );
    }

    const endpoint =
      `${GEMINI_API_BASE_URL}/` +
      `${model}:generateContent`;

    console.log(
      `[Admission AI] Sending request to ${model}...`,
    );

    const response =
      await fetch(
        endpoint,
        {
          method:
            "POST",

          headers: {
            "x-goog-api-key":
              process.env
                .GEMINI_API_KEY,

            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            contents,

            generationConfig: {
              maxOutputTokens:
                MAX_OUTPUT_TOKENS,

              responseMimeType:
                "application/json",

              responseSchema,
            },
          }),
        },
      );

    const rawText =
      await response.text();

    let data = null;

    try {
      data = rawText
        ? JSON.parse(
            rawText,
          )
        : null;
    } catch {
      data = null;
    }

    // ========================================================
    // API ERROR
    // ========================================================

    if (!response.ok) {
      const error =
        new Error(
          data?.error
            ?.message ||
            `Gemini API request failed with status ${response.status}.`,
        );

      error.status =
        response.status;

      error.response =
        data;

      throw error;
    }

    // ========================================================
    // CANDIDATE
    // ========================================================

    const candidate =
      data?.candidates?.[0];

    if (!candidate) {
      throw new Error(
        "Gemini returned no candidate response.",
      );
    }

    // ========================================================
    // FINISH REASON
    // ========================================================

    const finishReason =
      candidate?.finishReason;

    if (
      finishReason ===
      "MAX_TOKENS"
    ) {
      throw new Error(
        "Gemini response reached the output token limit.",
      );
    }

    // ========================================================
    // RESPONSE TEXT
    // ========================================================

    const parts =
      candidate?.content
        ?.parts || [];

    const content =
      parts
        .map(
          (part) =>
            part?.text ||
            "",
        )
        .join("")
        .trim();

    if (!content) {
      throw new Error(
        "Gemini returned an empty response.",
      );
    }

    return parseJsonResponse(
      content,
    );
  };

// ============================================================
// GEMINI REQUEST
// PRIMARY -> RETRY -> FALLBACK
// ============================================================

const callGemini =
  async ({
    contents,
    responseSchema,
  }) => {
    let lastError =
      null;

    // ========================================================
    // PRIMARY MODEL
    // ========================================================

    for (
      let attempt = 0;
      attempt <=
        MAX_RETRIES;
      attempt += 1
    ) {
      try {
        return await callGeminiOnce(
          {
            model:
              MODEL_NAME,

            contents,

            responseSchema,
          },
        );
      } catch (error) {
        lastError =
          error;

        const status =
          error?.status;

        const retryable =
          RETRYABLE_STATUS_CODES.has(
            status,
          );

        console.error(
          `[Admission AI] ${MODEL_NAME} failed. Status=${status || "N/A"} Message=${error.message}`,
        );

        // Non-retryable error.
        if (
          !retryable ||
          attempt ===
            MAX_RETRIES
        ) {
          break;
        }

        const delay =
          Math.min(
            1500 *
              2 ** attempt,
            5000,
          );

        console.warn(
          `[Admission AI] Retrying ${MODEL_NAME} in ${delay}ms...`,
        );

        await sleep(
          delay,
        );
      }
    }

    // ========================================================
    // FALLBACK MODEL
    // ========================================================

    if (
      FALLBACK_MODEL &&
      FALLBACK_MODEL !==
        MODEL_NAME
    ) {
      console.warn(
        `[Admission AI] Switching to fallback model: ${FALLBACK_MODEL}`,
      );

      try {
        return await callGeminiOnce(
          {
            model:
              FALLBACK_MODEL,

            contents,

            responseSchema,
          },
        );
      } catch (
        fallbackError
      ) {
        console.error(
          `[Admission AI] Fallback ${FALLBACK_MODEL} failed. Status=${fallbackError?.status || "N/A"} Message=${fallbackError.message}`,
        );

        // Preserve the fallback error because it is
        // the final model attempt.
        throw fallbackError;
      }
    }

    throw (
      lastError ||
      new Error(
        "Gemini AI request failed.",
      )
    );
  };

// ============================================================
// DOCUMENT SYSTEM PROMPT
// ============================================================

// ============================================================
// DOCUMENT SYSTEM PROMPT (Strict Industry Standards)
// ============================================================

const getDocumentSystemPrompt = (documentType) => {
  return `
You are a rigorous, enterprise-grade AI admission document compliance engine operating under strict industry standards.

Expected document category:
${documentType}

Analyze the supplied document with extreme scrutiny.

VALIDITY RULES (STRICT INDUSTRY STANDARDS):
Use "valid" ONLY if ALL of the following conditions are met:
1. The document is completely authentic-looking, sharp, fully readable, and of high resolution.
2. It matches the expected document category precisely.
3. All primary fields (Full Name, Father's Name, Roll Number/ID, Dates, Marks/Grades) are fully legible without any obscurities, alterations, or digital tampering.
4. Internal consistency: Marks obtained cannot exceed total marks; dates must be logically valid.

Use "invalid" immediately if:
- The document is blurred, cropped, heavily pixelated, or unreadable.
- It is the wrong document type.
- Crucial identification details (such as Candidate Name or Document/Roll Number) are missing or blank.
- There are signs of modifications, mismatched fonts, or structural inconsistencies.

EXTRACTION INSTRUCTIONS:
- Never invent or guess information. If a field cannot be read with 100% confidence, return an empty string ("").
- Extract exact names as printed (case-insensitive comparison will be handled downstream, but spelling must match precisely).

Return only the requested JSON matching the schema.
`.trim();
};

// ============================================================
// IMAGE ANALYSIS
// ============================================================

export const analyzeAdmissionImage =
  async ({
    imageUrl,
    documentType,
    originalName,
  }) => {
    if (!imageUrl) {
      throw new Error(
        "Image URL is required.",
      );
    }

    const file =
      await fetchFileAsBase64(
        {
          fileUrl:
            imageUrl,

          originalName,
        },
      );

    if (
      !file.mimeType.startsWith(
        "image/",
      )
    ) {
      throw new Error(
        `Expected an image but received ${file.mimeType}.`,
      );
    }

    return await callGemini(
      {
        contents: [
          {
            role:
              "user",

            parts: [
              {
                text: `
${getDocumentSystemPrompt(
  documentType,
)}

Analyze this ${documentType}.

Original file name:
${originalName || "Unknown"}

Return these fields:

documentType
validityStatus
confidence
personName
fatherName
documentNumber
dateOfBirth
institution
board
rollNumber
exam
year
marksObtained
totalMarks
percentage
grade
subjects
keyFacts
summary
                `.trim(),
              },

              {
                inlineData: {
                  mimeType:
                    file.mimeType,

                  data:
                    file.base64,
                },
              },
            ],
          },
        ],

        responseSchema:
          documentResponseSchema,
      },
    );
  };

// ============================================================
// PDF ANALYSIS
// ============================================================

export const analyzeAdmissionPdf =
  async ({
    pdfUrl,
    documentType,
    originalName,
  }) => {
    if (!pdfUrl) {
      throw new Error(
        "PDF URL is required.",
      );
    }

    const file =
      await fetchFileAsBase64(
        {
          fileUrl:
            pdfUrl,

          originalName,
        },
      );

    if (
      file.mimeType !==
      "application/pdf"
    ) {
      throw new Error(
        `Expected a PDF but received ${file.mimeType}.`,
      );
    }

    return await callGemini(
      {
        contents: [
          {
            role:
              "user",

            parts: [
              {
                text: `
${getDocumentSystemPrompt(
  documentType,
)}

Analyze this admission PDF carefully.

Expected document type:
${documentType}

Original file name:
${originalName || "Unknown"}

The PDF may contain:
- selectable text
- scanned pages
- images
- tables
- result information

Inspect the complete supplied PDF content.

Use both visual and textual information.

Do not skip useful information simply because
the PDF is scanned.

Return these fields:

documentType
validityStatus
confidence
personName
fatherName
documentNumber
dateOfBirth
institution
board
rollNumber
exam
year
marksObtained
totalMarks
percentage
grade
subjects
keyFacts
summary
                `.trim(),
              },

              {
                inlineData: {
                  mimeType:
                    "application/pdf",

                  data:
                    file.base64,
                },
              },
            ],
          },
        ],

        responseSchema:
          documentResponseSchema,
      },
    );
  };

// ============================================================
// OVERALL ADMISSION PROFILE
// ============================================================

export const generateAdmissionProfile = async ({
  name,
  email,
  message,
  documents,
}) => {
  const compactDocuments = Array.isArray(documents)
    ? documents.map((document) => ({
        documentType: document.documentType,
        originalName: document.originalName,
        validityStatus: document.validityStatus,
        confidence: document.confidence,
        personName: document.personName, // Ensure personName is passed for cross-matching
        fatherName: document.fatherName, // Ensure fatherName is passed for cross-matching
        summary: document.summary,
        details: document.details,
      }))
    : [];

  const result = await callGemini({
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `
You are a strict AI admission compliance and verification engine.

Generate a preliminary candidate profile score from 0 to 100 based on strict institutional admission standards.

Candidate Form Input:
- Name: ${name || "Not provided"}
- Email: ${email || "Not provided"}
- Message: ${message || "Not provided"}

Extracted Document Data & Cross-Verification Analysis:
${JSON.stringify(compactDocuments, null, 2)}

EVALUATION & PENALTY CRITERIA:
1. CROSS-DOCUMENT NAME MATCHING (CRITICAL):
   - Compare the 'personName' and 'fatherName' across all submitted documents (CNIC, Matric, FSC).
   - If the names do NOT match across documents (e.g., spelling errors, completely different names, or missing names), you MUST flag this heavily under 'concerns' and drastically reduce the 'aiScore' (deduct at least 40-50 points, or set aiScore to 0 if identity cannot be verified).
2. DOCUMENT VALIDITY STATUS:
   - Any document marked as "invalid" or with a low confidence score must heavily negatively impact the overall score.
3. COMPLETENESS:
   - Missing mandatory documents (CNIC, Matric, or FSC) must be treated as a severe concern.

IMPORTANT:
- This is a preliminary AI screening result, not an official verification.
- Never invent academic information or assume matching names if they differ.

Return only:
{
  "aiScore": 0,
  "aiSummary": "",
  "strengths": [],
  "concerns": []
}
            `.trim(),
          },
        ],
      },
    ],
    responseSchema: profileResponseSchema,
  });

  // Normalization logic remains the same...
  const normalizedScore = Math.max(
    0,
    Math.min(100, Number(result?.aiScore) || 0)
  );

  const strengths = Array.isArray(result?.strengths)
    ? result.strengths.filter((item) => typeof item === "string")
    : [];

  const concerns = Array.isArray(result?.concerns)
    ? result.concerns.filter((item) => typeof item === "string")
    : [];

  return {
    aiScore: normalizedScore,
    aiSummary: typeof result?.aiSummary === "string" ? result.aiSummary.trim() : "",
    strengths,
    concerns,
  };
};