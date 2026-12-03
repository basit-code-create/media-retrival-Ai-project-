import { z } from "zod";

import { getAllAdmissionApplications } from "../../services/tools/admissionAdminTool.js";
import { log } from "../utils/log.js";
import { errorResult, jsonResult } from "../utils/responses.js";

export const registerListAdmissionApplications = (server) => {
  server.registerTool(
    "list_admission_applications",
    {
      title: "List Admission Applications",
      description:
        "List admission applications stored in HubSpot. READ-ONLY admin view — " +
        "use for reviewing/auditing applications. Supports status filter, " +
        "pagination, and full-text search.",
      inputSchema: z.object({
        status: z
          .enum(["all", "newSubmission", "underReview", "accepted", "rejected"])
          .optional()
          .describe("Status filter. Defaults to 'all'."),
        limit: z
          .number()
          .int()
          .min(1)
          .max(20)
          .optional()
          .describe("Page size. Defaults to 10, max 20."),
        search: z
          .string()
          .max(100)
          .optional()
          .describe("Name / email / text search."),
        after: z
          .string()
          .optional()
          .describe("Pagination cursor from the previous response."),
        includeDocuments: z
          .boolean()
          .optional()
          .describe("Include document URLs. Defaults to false."),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ status, limit, search, after, includeDocuments }) => {
      try {
        const result = await getAllAdmissionApplications({
          status: status ?? "all",
          limit: limit ?? 10,
          search: search ?? "",
          after: after ?? "",
          includeDocuments: includeDocuments ?? false,
        });

        return jsonResult(result);
      } catch (err) {
        log("list_admission_applications error:", err.message);
        return errorResult(
          err.message || "list_admission_applications failed.",
        );
      }
    },
  );
};