import { buildTool } from "../utils/buildTool.js";

export const getSpecificPhotoTool = buildTool({
  name: "get_specific_photo",

  description:
    "Retrieve exactly ONE specific photo/document by its file name, tag, or ID. Use this instead of search_documents whenever the user names or points to a single, specific item (e.g. 'my CNIC photo', 'the one called invoice.png') rather than describing something generally. Never use for browsing or vague queries.",

  parameters: {
    type: "object",

    properties: {
      name: {
        type: "string",
        description: "Exact or near-exact file name.",
      },

      tag: {
        type: "string",
        description: "Exact tag to match.",
      },

      id: {
        type: "string",
        description: "Media document ID, if known.",
      },
    },

    required: [],

    additionalProperties: false,
  },
});