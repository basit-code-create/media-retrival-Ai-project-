// import asyncHandler from "express-async-handler";

// // ============================================================
// // SERVICES
// // ============================================================

// import { uploadToCloudinary } from "../services/cloudinaryService.js";

// import {
//   analyzeAdmissionImage,
//   analyzeAdmissionPdf,
//   generateAdmissionProfile,
// } from "../services/admissionAiService.js";

// import { createHubSpotAdmissionApplication } from "../services/hubspotService.js";

// import sendEmail from "../utils/sendEmail.js";

// import { getAdmissionSubmissionTemplate } from "../utils/admissionEmailTemplates.js";

// // ============================================================
// // CONFIGURATION
// // ============================================================

// const MAX_FILE_SIZE = 10 * 1024 * 1024;

// const MAX_INTRODUCTION_LENGTH = 500;

// const ALLOWED_MIME_TYPES = new Set([
//   "application/pdf",
//   "image/jpeg",
//   "image/png",
//   "image/jpg",
// ]);

// const REQUIRED_DOCUMENT_TYPES = ["cnic", "matric", "fsc"];

// // ============================================================
// // HELPERS
// // ============================================================

// // ------------------------------------------------------------
// // Normalize uploaded files
// // ------------------------------------------------------------

// const normalizeFiles = (files = {}) => ({
//   cnic: Array.isArray(files.cnic) ? files.cnic : [],

//   matric: Array.isArray(files.matric) ? files.matric : [],

//   fsc: Array.isArray(files.fsc) ? files.fsc : [],
// });

// // ------------------------------------------------------------
// // Prepare document list
// // ------------------------------------------------------------

// const prepareDocuments = (files) => [
//   ...files.cnic.map((file) => ({
//     file,
//     documentType: "cnic",
//   })),

//   ...files.matric.map((file) => ({
//     file,
//     documentType: "matric",
//   })),

//   ...files.fsc.map((file) => ({
//     file,
//     documentType: "fsc",
//   })),
// ];

// // ------------------------------------------------------------
// // Validate email
// // ------------------------------------------------------------

// const isValidEmail = (email) => {
//   return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
// };

// // ------------------------------------------------------------
// // Validate name
// // ------------------------------------------------------------

// const validateName = (name) => {
//   const normalizedName = name.trim();

//   if (normalizedName.length < 3) {
//     return "Name must contain at least 3 characters.";
//   }

//   if (normalizedName.length > 100) {
//     return "Name must not exceed 100 characters.";
//   }

//   return null;
// };

// // ------------------------------------------------------------
// // Count non-empty introduction lines
// // ------------------------------------------------------------

// const getIntroductionLineCount = (value) => {
//   if (!value?.trim()) {
//     return 0;
//   }

//   return value
//     .split(/\r?\n/)
//     .map((line) => line.trim())
//     .filter(Boolean).length;
// };

// // ------------------------------------------------------------
// // Validate introduction
// // ------------------------------------------------------------

// const validateIntroduction = (introduction) => {
//   const normalizedIntroduction = introduction.trim();

//   if (!normalizedIntroduction) {
//     return "Please introduce yourself in 3 to 4 lines.";
//   }

//   if (normalizedIntroduction.length > MAX_INTRODUCTION_LENGTH) {
//     return `Your introduction must not exceed ${MAX_INTRODUCTION_LENGTH} characters.`;
//   }

//   const lineCount = getIntroductionLineCount(normalizedIntroduction);

//   if (lineCount < 3) {
//     return "Your introduction must contain at least 3 lines.";
//   }

//   if (lineCount > 4) {
//     return "Your introduction must not exceed 4 lines.";
//   }

//   return null;
// };

// // ------------------------------------------------------------
// // Check whether uploaded file is PDF
// // ------------------------------------------------------------

// const isPdfFile = (file) => {
//   if (!file) {
//     return false;
//   }

//   const mimeType = String(file.mimetype || "")
//     .trim()
//     .toLowerCase();

//   const originalName = String(file.originalname || "")
//     .trim()
//     .toLowerCase();

//   return mimeType === "application/pdf" || originalName.endsWith(".pdf");
// };

// // ------------------------------------------------------------
// // Validate uploaded file
// // ------------------------------------------------------------

// const validateUploadedFile = (file) => {
//   if (!file) {
//     return "Invalid document.";
//   }

//   const mimeType = String(file.mimetype || "")
//     .trim()
//     .toLowerCase();

//   const originalName = String(file.originalname || "")
//     .trim()
//     .toLowerCase();

//   const extensionIsAllowed =
//     originalName.endsWith(".pdf") ||
//     originalName.endsWith(".jpg") ||
//     originalName.endsWith(".jpeg") ||
//     originalName.endsWith(".png");

//   const mimeTypeIsAllowed = ALLOWED_MIME_TYPES.has(mimeType);

//   if (!mimeTypeIsAllowed && !extensionIsAllowed) {
//     return `${file.originalname || "This file"} is not supported. Use PDF, JPG, JPEG or PNG.`;
//   }

//   if (!Number.isFinite(file.size) || file.size <= 0) {
//     return `${file.originalname || "This file"} is empty or invalid.`;
//   }

//   if (file.size > MAX_FILE_SIZE) {
//     return `${file.originalname || "This file"} exceeds the 10 MB limit.`;
//   }

//   if (!file.buffer?.length) {
//     return `${file.originalname || "This file"} could not be read by the server.`;
//   }

//   return null;
// };

// // ============================================================
// // SUBMIT ADMISSION APPLICATION
// // ============================================================

// export const submitAdmissionApplication = asyncHandler(async (req, res) => {
//   const { name, email, message = "" } = req.body || {};

//   if (typeof name !== "string" || !name.trim()) {
//     res.status(400);

//     throw new Error("Full name is required.");
//   }

//   const nameError = validateName(name);

//   if (nameError) {
//     res.status(400);

//     throw new Error(nameError);
//   }

//   if (typeof email !== "string" || !email.trim()) {
//     res.status(400);

//     throw new Error("Email address is required.");
//   }

//   const normalizedEmail = email.trim().toLowerCase();

//   if (!isValidEmail(normalizedEmail)) {
//     res.status(400);

//     throw new Error("Please enter a valid email address.");
//   }

//   const introduction = typeof message === "string" ? message.trim() : "";

//   const introductionError = validateIntroduction(introduction);

//   if (introductionError) {
//     res.status(400);

//     throw new Error(introductionError);
//   }

//   const files = normalizeFiles(req.files);

//   for (const documentType of REQUIRED_DOCUMENT_TYPES) {
//     if (!files[documentType]?.length) {
//       const labels = {
//         cnic: "CNIC",
//         matric: "Matric Result",
//         fsc: "FSc Result",
//       };

//       res.status(400);

//       throw new Error(`${labels[documentType]} document is required.`);
//     }
//   }

//   const documentItems = prepareDocuments(files);

//   if (!documentItems.length) {
//     res.status(400);

//     throw new Error("All required admission documents are missing.");
//   }

//   for (const { file, documentType } of documentItems) {
//     const validationError = validateUploadedFile(file);

//     if (validationError) {
//       res.status(400);

//       throw new Error(`${documentType.toUpperCase()}: ${validationError}`);
//     }
//   }

//   const processedDocuments = [];

//   for (const { file, documentType } of documentItems) {
//     const cloudinaryResult = await uploadToCloudinary(file.buffer, {
//       folder: "admission-evaluations",

//       resource_type: isPdfFile(file) ? "raw" : "image",
//     });

//     if (!cloudinaryResult?.secureUrl) {
//       throw new Error(`Cloudinary upload failed for ${file.originalname}.`);
//     }

//     let aiResult;

//     const pdf = isPdfFile(file);

//     console.log(
//       `[Admission] Processing ${documentType}: ${file.originalname} | PDF=${pdf}`,
//     );

//     if (pdf) {
//       aiResult = await analyzeAdmissionPdf({
//         pdfUrl: cloudinaryResult.secureUrl,

//         documentType,

//         originalName: file.originalname,
//       });
//     } else {
//       aiResult = await analyzeAdmissionImage({
//         imageUrl: cloudinaryResult.secureUrl,

//         documentType,

//         originalName: file.originalname,
//       });
//     }

//     if (!aiResult || typeof aiResult !== "object") {
//       throw new Error(
//         `AI did not return a valid analysis for ${file.originalname}.`,
//       );
//     }

//     const confidence = Math.max(
//       0,
//       Math.min(100, Number(aiResult.confidence) || 0),
//     );

//     const subjects = Array.isArray(aiResult.subjects)
//       ? aiResult.subjects.filter((item) => typeof item === "string")
//       : [];

//     const keyFacts = Array.isArray(aiResult.keyFacts)
//       ? aiResult.keyFacts.filter((item) => typeof item === "string")
//       : [];

//     processedDocuments.push({
//       documentType,

//       originalName: file.originalname,

//       mimeType: file.mimetype,

//       fileSize: file.size,

//       cloudinaryUrl: cloudinaryResult.secureUrl,

//       cloudinaryPublicId: cloudinaryResult.publicId,

//       validityStatus: aiResult.validityStatus === "valid" ? "valid" : "invalid",

//       confidence,

//       summary:
//         typeof aiResult.summary === "string" ? aiResult.summary.trim() : "",

//       details: {
//         documentType: aiResult.documentType || documentType,

//         personName: aiResult.personName || "",

//         fatherName: aiResult.fatherName || "",

//         documentNumber: aiResult.documentNumber || "",

//         dateOfBirth: aiResult.dateOfBirth || "",

//         institution: aiResult.institution || "",

//         board: aiResult.board || "",

//         rollNumber: aiResult.rollNumber || "",

//         exam: aiResult.exam || "",

//         year: aiResult.year || "",

//         marksObtained: aiResult.marksObtained || "",

//         totalMarks: aiResult.totalMarks || "",

//         percentage: aiResult.percentage || "",

//         grade: aiResult.grade || "",

//         subjects,

//         keyFacts,
//       },
//     });
//   }

//   const processedTypes = new Set(
//     processedDocuments.map((document) => document.documentType),
//   );

//   for (const requiredType of REQUIRED_DOCUMENT_TYPES) {
//     if (!processedTypes.has(requiredType)) {
//       throw new Error(
//         `Required ${requiredType} document was not successfully processed.`,
//       );
//     }
//   }

//   const profile = await generateAdmissionProfile({
//     name: name.trim(),

//     email: normalizedEmail,

//     message: introduction,

//     documents: processedDocuments,
//   });

//   if (!profile || typeof profile !== "object") {
//     throw new Error("Unable to generate admission profile.");
//   }

//   const hubspotResult = await createHubSpotAdmissionApplication({
//     name: name.trim(),

//     email: normalizedEmail,

//     message: introduction,

//     profile,

//     documents: processedDocuments,
//   });

//   if (!hubspotResult?.contact?.id || !hubspotResult?.deal?.id) {
//     throw new Error("Admission application could not be saved to HubSpot.");
//   }

//   try {
//     await sendEmail({
//       email: normalizedEmail,

//       subject: "Admission Application Received",

//       html: getAdmissionSubmissionTemplate({
//         name: name.trim(),
//       }),
//     });
//   } catch (emailError) {
//     console.error("[Admission Email]", emailError?.message || emailError);
//   }

//   return res.status(201).json({
//     success: true,

//     message: "Admission application submitted successfully.",

//     hubspot: {
//       contactId: hubspotResult.contact.id,

//       dealId: hubspotResult.deal.id,

//       stage: hubspotResult.stage,
//     },

//     evaluation: {
//       aiScore: profile.aiScore,

//       aiSummary: profile.aiSummary,

//       strengths: profile.strengths,

//       concerns: profile.concerns,

//       documents: processedDocuments.map((document) => ({
//         documentType: document.documentType,

//         originalName: document.originalName,

//         validityStatus: document.validityStatus,

//         confidence: document.confidence,

//         summary: document.summary,
//       })),
//     },
//   });
// });
 

import asyncHandler from "express-async-handler";

// ============================================================
// SERVICES
// ============================================================

import { uploadToCloudinary } from "../services/cloudinaryService.js";

import {
  analyzeAdmissionImage,
  analyzeAdmissionPdf,
  generateAdmissionProfile,
} from "../services/admissionAiService.js";

import { createHubSpotAdmissionApplication } from "../services/hubspotService.js";

import sendEmail from "../utils/sendEmail.js";

import {
  getAdmissionSubmissionTemplate,
  getAdmissionProcessingFailedTemplate,
} from "../utils/admissionEmailTemplates.js";

// ============================================================
// CONFIGURATION
// ============================================================

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const MAX_INTRODUCTION_LENGTH = 500;

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/jpg",
]);

const REQUIRED_DOCUMENT_TYPES = ["cnic", "matric", "fsc"];

// ============================================================
// HELPERS
// ============================================================

// ------------------------------------------------------------
// Normalize uploaded files
// ------------------------------------------------------------

const normalizeFiles = (files = {}) => ({
  cnic: Array.isArray(files.cnic) ? files.cnic : [],

  matric: Array.isArray(files.matric) ? files.matric : [],

  fsc: Array.isArray(files.fsc) ? files.fsc : [],
});

// ------------------------------------------------------------
// Prepare document list
// ------------------------------------------------------------

const prepareDocuments = (files) => [
  ...files.cnic.map((file) => ({
    file,
    documentType: "cnic",
  })),

  ...files.matric.map((file) => ({
    file,
    documentType: "matric",
  })),

  ...files.fsc.map((file) => ({
    file,
    documentType: "fsc",
  })),
];

// ------------------------------------------------------------
// Validate email
// ------------------------------------------------------------

const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

// ------------------------------------------------------------
// Validate name
// ------------------------------------------------------------

const validateName = (name) => {
  const normalizedName = name.trim();

  if (normalizedName.length < 3) {
    return "Name must contain at least 3 characters.";
  }

  if (normalizedName.length > 100) {
    return "Name must not exceed 100 characters.";
  }

  return null;
};

// ------------------------------------------------------------
// Count non-empty introduction lines
// ------------------------------------------------------------

const getIntroductionLineCount = (value) => {
  if (!value?.trim()) {
    return 0;
  }

  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean).length;
};

// ------------------------------------------------------------
// Validate introduction
// ------------------------------------------------------------

const validateIntroduction = (introduction) => {
  const normalizedIntroduction = introduction.trim();

  if (!normalizedIntroduction) {
    return "Please introduce yourself in 3 to 4 lines.";
  }

  if (normalizedIntroduction.length > MAX_INTRODUCTION_LENGTH) {
    return `Your introduction must not exceed ${MAX_INTRODUCTION_LENGTH} characters.`;
  }

  const lineCount = getIntroductionLineCount(normalizedIntroduction);

  if (lineCount < 3) {
    return "Your introduction must contain at least 3 lines.";
  }

  if (lineCount > 4) {
    return "Your introduction must not exceed 4 lines.";
  }

  return null;
};

// ------------------------------------------------------------
// Check whether uploaded file is PDF
// ------------------------------------------------------------

const isPdfFile = (file) => {
  if (!file) {
    return false;
  }

  const mimeType = String(file.mimetype || "")
    .trim()
    .toLowerCase();

  const originalName = String(file.originalname || "")
    .trim()
    .toLowerCase();

  return (
    mimeType === "application/pdf" ||
    originalName.endsWith(".pdf")
  );
};

// ------------------------------------------------------------
// Validate uploaded file
// ------------------------------------------------------------

const validateUploadedFile = (file) => {
  if (!file) {
    return "Invalid document.";
  }

  const mimeType = String(file.mimetype || "")
    .trim()
    .toLowerCase();

  const originalName = String(file.originalname || "")
    .trim()
    .toLowerCase();

  const extensionIsAllowed =
    originalName.endsWith(".pdf") ||
    originalName.endsWith(".jpg") ||
    originalName.endsWith(".jpeg") ||
    originalName.endsWith(".png");

  const mimeTypeIsAllowed = ALLOWED_MIME_TYPES.has(mimeType);

  if (!mimeTypeIsAllowed && !extensionIsAllowed) {
    return `${file.originalname || "This file"} is not supported. Use PDF, JPG, JPEG or PNG.`;
  }

  if (!Number.isFinite(file.size) || file.size <= 0) {
    return `${file.originalname || "This file"} is empty or invalid.`;
  }

  if (file.size > MAX_FILE_SIZE) {
    return `${file.originalname || "This file"} exceeds the 10 MB limit.`;
  }

  if (!file.buffer?.length) {
    return `${file.originalname || "This file"} could not be read by the server.`;
  }

  return null;
};

// ============================================================
// BACKGROUND ADMISSION PROCESSING
// ============================================================

const processAdmissionApplication = async ({
  name,
  normalizedEmail,
  introduction,
  files,
}) => {
  console.log(
    `[Admission Background] Started processing for ${normalizedEmail}`,
  );

  // ----------------------------------------------------------
  // PREPARE DOCUMENTS
  // ----------------------------------------------------------

  const documentItems = prepareDocuments(files);

  if (!documentItems.length) {
    throw new Error(
      "All required admission documents are missing.",
    );
  }

  // ----------------------------------------------------------
  // PROCESS EACH DOCUMENT
  // ----------------------------------------------------------

  const processedDocuments = [];

  for (const { file, documentType } of documentItems) {
    const validationError = validateUploadedFile(file);

    if (validationError) {
      throw new Error(
        `${documentType.toUpperCase()}: ${validationError}`,
      );
    }

    // --------------------------------------------------------
    // CLOUDINARY
    // --------------------------------------------------------

    const cloudinaryResult = await uploadToCloudinary(
      file.buffer,
      {
        folder: "admission-evaluations",

        resource_type: isPdfFile(file)
          ? "raw"
          : "image",
      },
    );

    if (!cloudinaryResult?.secureUrl) {
      throw new Error(
        `Cloudinary upload failed for ${file.originalname}.`,
      );
    }

    // --------------------------------------------------------
    // AI ANALYSIS
    // --------------------------------------------------------

    let aiResult;

    const pdf = isPdfFile(file);

    console.log(
      `[Admission Background] Processing ${documentType}: ${file.originalname} | PDF=${pdf}`,
    );

    if (pdf) {
      aiResult = await analyzeAdmissionPdf({
        pdfUrl: cloudinaryResult.secureUrl,

        documentType,

        originalName: file.originalname,
      });
    } else {
      aiResult = await analyzeAdmissionImage({
        imageUrl: cloudinaryResult.secureUrl,

        documentType,

        originalName: file.originalname,
      });
    }

    if (!aiResult || typeof aiResult !== "object") {
      throw new Error(
        `AI did not return a valid analysis for ${file.originalname}.`,
      );
    }

    // --------------------------------------------------------
    // AI RESULT NORMALIZATION
    // --------------------------------------------------------

    const confidence = Math.max(
      0,
      Math.min(
        100,
        Number(aiResult.confidence) || 0,
      ),
    );

    const subjects = Array.isArray(aiResult.subjects)
      ? aiResult.subjects.filter(
          (item) => typeof item === "string",
        )
      : [];

    const keyFacts = Array.isArray(aiResult.keyFacts)
      ? aiResult.keyFacts.filter(
          (item) => typeof item === "string",
        )
      : [];

    // --------------------------------------------------------
    // SAVE PROCESSED DOCUMENT IN MEMORY
    // --------------------------------------------------------

    processedDocuments.push({
      documentType,

      originalName: file.originalname,

      mimeType: file.mimetype,

      fileSize: file.size,

      cloudinaryUrl: cloudinaryResult.secureUrl,

      cloudinaryPublicId: cloudinaryResult.publicId,

      validityStatus:
        aiResult.validityStatus === "valid"
          ? "valid"
          : "invalid",

      confidence,

      summary:
        typeof aiResult.summary === "string"
          ? aiResult.summary.trim()
          : "",

      details: {
        documentType:
          aiResult.documentType || documentType,

        personName:
          aiResult.personName || "",

        fatherName:
          aiResult.fatherName || "",

        documentNumber:
          aiResult.documentNumber || "",

        dateOfBirth:
          aiResult.dateOfBirth || "",

        institution:
          aiResult.institution || "",

        board:
          aiResult.board || "",

        rollNumber:
          aiResult.rollNumber || "",

        exam:
          aiResult.exam || "",

        year:
          aiResult.year || "",

        marksObtained:
          aiResult.marksObtained || "",

        totalMarks:
          aiResult.totalMarks || "",

        percentage:
          aiResult.percentage || "",

        grade:
          aiResult.grade || "",

        subjects,

        keyFacts,
      },
    });
  }

  // ----------------------------------------------------------
  // VERIFY ALL REQUIRED DOCUMENT TYPES WERE PROCESSED
  // ----------------------------------------------------------

  const processedTypes = new Set(
    processedDocuments.map(
      (document) => document.documentType,
    ),
  );

  for (const requiredType of REQUIRED_DOCUMENT_TYPES) {
    if (!processedTypes.has(requiredType)) {
      throw new Error(
        `Required ${requiredType} document was not successfully processed.`,
      );
    }
  }

  // ----------------------------------------------------------
  // GENERATE ADMISSION PROFILE
  // ----------------------------------------------------------

  const profile = await generateAdmissionProfile({
    name: name.trim(),

    email: normalizedEmail,

    message: introduction,

    documents: processedDocuments,
  });

  if (!profile || typeof profile !== "object") {
    throw new Error(
      "Unable to generate admission profile.",
    );
  }

  // ----------------------------------------------------------
  // CREATE HUBSPOT APPLICATION
  // ----------------------------------------------------------

  const hubspotResult =
    await createHubSpotAdmissionApplication({
      name: name.trim(),

      email: normalizedEmail,

      message: introduction,

      profile,

      documents: processedDocuments,
    });

  // ----------------------------------------------------------
  // IMPORTANT:
  // If HubSpot save fails, consider the processing failed.
  // ----------------------------------------------------------

  if (
    !hubspotResult?.contact?.id ||
    !hubspotResult?.deal?.id
  ) {
    throw new Error(
      "Admission application could not be saved to HubSpot.",
    );
  }

  console.log(
    `[Admission Background] HubSpot application created successfully for ${normalizedEmail}`,
  );

  // ----------------------------------------------------------
  // SUCCESS EMAIL
  // ----------------------------------------------------------

  try {
    await sendEmail({
      email: normalizedEmail,

      subject: "Admission Application Received",

      html: getAdmissionSubmissionTemplate({
        name: name.trim(),
      }),
    });

    console.log(
      `[Admission Background] Success email sent to ${normalizedEmail}`,
    );
  } catch (emailError) {
    // Keep the existing behavior:
    // email failure does NOT invalidate the application
    console.error(
      "[Admission Success Email Error]",
      emailError?.message || emailError,
    );
  }

  console.log(
    `[Admission Background] Completed successfully for ${normalizedEmail}`,
  );
};

// ============================================================
// SUBMIT ADMISSION APPLICATION
// ============================================================

export const submitAdmissionApplication = asyncHandler(
  async (req, res) => {
    const {
      name,
      email,
      message = "",
    } = req.body || {};

    // ========================================================
    // VALIDATE NAME
    // ========================================================

    if (
      typeof name !== "string" ||
      !name.trim()
    ) {
      res.status(400);

      throw new Error(
        "Full name is required.",
      );
    }

    const nameError = validateName(name);

    if (nameError) {
      res.status(400);

      throw new Error(nameError);
    }

    // ========================================================
    // VALIDATE EMAIL
    // ========================================================

    if (
      typeof email !== "string" ||
      !email.trim()
    ) {
      res.status(400);

      throw new Error(
        "Email address is required.",
      );
    }

    const normalizedEmail =
      email.trim().toLowerCase();

    if (!isValidEmail(normalizedEmail)) {
      res.status(400);

      throw new Error(
        "Please enter a valid email address.",
      );
    }

    // ========================================================
    // VALIDATE INTRODUCTION
    // ========================================================

    const introduction =
      typeof message === "string"
        ? message.trim()
        : "";

    const introductionError =
      validateIntroduction(
        introduction,
      );

    if (introductionError) {
      res.status(400);

      throw new Error(
        introductionError,
      );
    }

    // ========================================================
    // GET FILES
    // ========================================================

    const files = normalizeFiles(req.files);

    // ========================================================
    // REQUIRED DOCUMENT VALIDATION
    // ========================================================

    for (
      const documentType of REQUIRED_DOCUMENT_TYPES
    ) {
      if (
        !files[documentType]?.length
      ) {
        const labels = {
          cnic: "CNIC",
          matric: "Matric Result",
          fsc: "FSc Result",
        };

        res.status(400);

        throw new Error(
          `${labels[documentType]} document is required.`,
        );
      }
    }

    // ========================================================
    // FINAL FILE VALIDATION
    // ========================================================

    const documentItems =
      prepareDocuments(files);

    if (!documentItems.length) {
      res.status(400);

      throw new Error(
        "All required admission documents are missing.",
      );
    }

    for (
      const {
        file,
        documentType,
      } of documentItems
    ) {
      const validationError =
        validateUploadedFile(file);

      if (validationError) {
        res.status(400);

        throw new Error(
          `${documentType.toUpperCase()}: ${validationError}`,
        );
      }
    }

    // ========================================================
    // IMMEDIATE USER RESPONSE
    // ========================================================
    //
    // IMPORTANT:
    // We return BEFORE Cloudinary / AI / HubSpot processing.
    //
    // Frontend can now instantly show:
    //
    // "Your information has been received."
    //
    // ========================================================

    res.status(202).json({
      success: true,

      processing: true,

      message:
        "Your information has been received and is now being processed.",

      email: normalizedEmail,
    });

    // ========================================================
    // BACKGROUND PROCESS
    // ========================================================
    //
    // setImmediate allows the response to be sent first.
    //
    // Any failure in Cloudinary, AI, profile generation,
    // or HubSpot will be handled by the catch block below.
    //
    // ========================================================

    setImmediate(() => {
      processAdmissionApplication({
        name: name.trim(),

        normalizedEmail,

        introduction,

        files,
      }).catch(async (processingError) => {
        console.error(
          "[Admission Background Processing Failed]",
          processingError?.message ||
            processingError,
        );

        // ====================================================
        // FAILURE EMAIL
        // ====================================================

        try {
          await sendEmail({
            email: normalizedEmail,

            subject:
              "Admission Application Processing Update",

            html:
              getAdmissionProcessingFailedTemplate({
                name: name.trim(),
              }),
          });

          console.log(
            `[Admission Background] Failure email sent to ${normalizedEmail}`,
          );
        } catch (emailError) {
          console.error(
            "[Admission Failure Email Error]",
            emailError?.message ||
              emailError,
          );
        }
      });
    });
  },
);