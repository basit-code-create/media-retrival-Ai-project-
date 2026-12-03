import { z } from "zod";
import { jsonResult } from "../utils/responses.js";

export const registerGetAdmissionRequirements = (server) => {
  server.registerTool(
    "get_admission_requirements",
    {
      title: "Get Admission Requirements",
      description:
        "Return the required fields and documents for submitting an admission " +
        "application. Use BEFORE the user tries to apply. READ-ONLY.",
      inputSchema: z.object({}),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
      },
    },
    async () => {
      return jsonResult({
        success: true,
        requiredFields: [
          { name: "name", description: "Full name, 3 to 100 characters." },
          { name: "email", description: "A valid email address." },
          {
            name: "message",
            description: "3 to 4 line self-introduction, max 500 characters.",
          },
        ],
        requiredDocuments: [
          { type: "cnic", accepts: "PDF or JPG/PNG, max 10MB." },
          { type: "matric", accepts: "PDF or JPG/PNG, max 10MB." },
          { type: "fsc", accepts: "PDF or JPG/PNG, max 10MB." },
        ],
        submitVia:
          "Documents must first be uploaded to the user's media gallery. " +
          "Then call preview_admission_application, show the preview to the " +
          "user, and only after explicit confirmation call " +
          "submit_admission_application with confirmed=true.",
      });
    },
  );
};