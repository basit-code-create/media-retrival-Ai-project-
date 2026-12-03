import { buildTool } from "../utils/buildTool.js";

export const previewApplicationTool = buildTool({
  name: "preview_admission_application",

  description:
    "Show the user a full PREVIEW of their admission application BEFORE submitting: applicant name, email, message, and all uploaded CNIC / Matric / FSc documents with thumbnails. " +
    "USE THIS FIRST whenever the user says they want to apply, submit, or preview their application. " +
    "Do NOT submit anything — this tool is read-only and safe. " +
    "Optional parameters let the user override their name, email, or message before the preview is generated. " +
    "Returns { readyToSubmit, applicant, documents, missing, message }. " +
    "Render the returned 'message' field to the user VERBATIM, then wait for them to say 'confirm' before calling apply_self.",

  parameters: {
    type: "object",

    properties: {
      name: {
        type: "string",
        description:
          "Optional. Only set if the user explicitly asks to preview with a different name than their account name.",
      },

      email: {
        type: "string",
        description:
          "Optional. Only set if the user explicitly asks to preview with a different email.",
      },

      introduction: {
        type: "string",
        description:
          "Optional. Only set if the user provides or changes a self-introduction (3-4 lines, max 500 chars).",
      },
    },

    required: [],

    additionalProperties: false,
  },
});