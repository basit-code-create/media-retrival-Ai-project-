import { buildTool } from "../utils/buildTool.js";

export const applySelfTool = buildTool({
  name: "apply_self",

  description:
    "SUBMIT the user's admission application to HubSpot. " +
    "⚠️ HARD RULE: This tool MUST ONLY be called AFTER the user has SEEN a preview via preview_admission_application in this same conversation AND has replied with an explicit confirmation word ('confirm', 'submit', 'submit it', 'yes', 'ok', 'go ahead', 'proceed', 'do it', 'looks good', 'looks correct'). " +
    "❌ NEVER call this on the first request to apply. The user must always see the preview and be able to change their name, email, message, or upload new files BEFORE the submission happens. " +
    "If you call this too early, the runtime will reject it. " +
    "Pass the same name/email/introduction overrides that were used in the last preview, if any. " +
    "Returns: submitted (with emailSent), alreadySubmitted, missing, or noUploads.",

  parameters: {
    type: "object",

    properties: {
      name: {
        type: "string",
        description:
          "Optional. Same override used in the preview (only set if user requested a name change).",
      },

      email: {
        type: "string",
        description:
          "Optional. Same override used in the preview (only set if user requested an email change).",
      },

      introduction: {
        type: "string",
        description:
          "Optional. Same introduction used in the preview (only set if the user provided one).",
      },
    },

    required: [],

    additionalProperties: false,
  },
});