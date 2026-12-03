import { buildTool } from "../utils/buildTool.js";

export const getAdmissionRequirementsTool = buildTool({
  name: "get_admission_requirements",

  description:
    "Return the required fields and documents for submitting an admission application. Use this when the user says they want to apply for admission, so you can tell them what's needed before directing them to the admission form.",

  parameters: {
    type: "object",

    properties: {},

    required: [],
  },
});