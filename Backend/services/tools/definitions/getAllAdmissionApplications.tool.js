import { buildTool } from "../utils/buildTool.js";

export const getAllAdmissionApplicationsTool = buildTool({
  name: "get_all_admission_applications",

  description:
    "SUPER ADMIN ONLY: Retrieve admission applications from HubSpot. Use this when Super Admin Mode is active and the user asks to list, retrieve, review, search, or inspect admission applications. Can filter by status and search applicant information. Can also include document URLs when specifically requested.",

  parameters: {
    type: "object",

    properties: {
      status: {
        type: "string",
        enum: [
          "all",
          "newSubmission",
          "underReview",
          "accepted",
          "rejected",
        ],
        description:
          "Admission status filter. Use all when the user asks for all applications.",
      },

      limit: {
        type: "integer",
        minimum: 1,
        maximum: 20,
        description:
          "Number of applications to retrieve in this page. Keep this small to avoid large model requests.",
      },

      search: {
        type: "string",
        description: "Optional applicant name, email, or search text.",
      },

      after: {
        type: "string",
        description: "Pagination cursor from the previous tool result.",
      },

      includeDocuments: {
        type: "boolean",
        description:
          "Set true only when the user asks to see uploaded document URLs or document information.",
      },
    },

    required: [],

    additionalProperties: false,
  },
});