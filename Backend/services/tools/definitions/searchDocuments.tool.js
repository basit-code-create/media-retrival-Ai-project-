import { buildTool } from "../utils/buildTool.js";

export const searchDocumentsTool = buildTool({
  name: "search_documents",

  description:
    "Search the authenticated user's uploaded images and documents using semantic vector/RAG search. Use this when the user asks to find, locate, search, identify, or retrieve an uploaded image or document.",

  parameters: {
    type: "object",

    properties: {
      query: {
        type: "string",
        description:
          "Natural language description of the document, image, person, object, text, or content to search for.",
      },

      limit: {
        type: "integer",
        minimum: 1,
        maximum: 100,
        description: "Maximum number of matching documents to return.",
      },
    },

    required: ["query"],

    additionalProperties: false,
  },
});