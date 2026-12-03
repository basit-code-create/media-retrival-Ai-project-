import { buildTool } from "../utils/buildTool.js";

export const getHubSpotContactTool = buildTool({
  name: "get_hubspot_contact",

  description:
    "Retrieve one HubSpot contact or admission contact record. Use this when the user asks for a specific contact, email, AI score, AI summary, or contact information stored in HubSpot.",

  parameters: {
    type: "object",

    properties: {
      contactId: {
        type: "string",
        description: "HubSpot contact ID when known.",
      },

      email: {
        type: "string",
        description:
          "Email address of the HubSpot contact when contact ID is not known.",
      },
    },

    required: [],

    additionalProperties: false,
  },
});