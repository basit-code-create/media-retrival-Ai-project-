import { buildTool } from "../utils/buildTool.js";

export const listAllMediaTool = buildTool({
  name: "list_all_media",

  description:
    "List the authenticated user's uploaded media without a specific search query. Use this when the user asks to see 'all my images', 'everything I uploaded', or browse their gallery — as opposed to searching for something specific with search_documents.",

  parameters: {
    type: "object",

    properties: {
      limit: {
        type: "integer",
        minimum: 1,
        maximum: 20,
        description: "Maximum number of items to return.",
      },
    },

    required: [],

    additionalProperties: false,
  },
});