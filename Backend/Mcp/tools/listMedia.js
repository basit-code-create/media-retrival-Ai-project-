import { z } from "zod";

import { listUserMedia } from "../../services/documentSearchService.js";
import { resolveUserId } from "../config/userContext.js";
import { mediaResult } from "../utils/images.js";
import { log } from "../utils/log.js";
import { errorResult } from "../utils/responses.js";

export const registerListMedia = (server) => {
  server.registerTool(
    "list_media",
    {
      title: "List Media",
      description:
        "List the signed-in user's uploaded media in reverse-chronological order. " +
        "Use this when the user wants to browse everything, rather than search. " +
        "READ-ONLY. Returns media with actual image previews.",
      inputSchema: z.object({
        limit: z
          .number()
          .int()
          .min(1)
          .max(100)
          .optional()
          .describe("Maximum number of items. Defaults to 20, max 100."),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
      },
    },
    async ({ limit }) => {
      try {
        const userId = await resolveUserId();

        const results = await listUserMedia({
          userId,
          limit: limit ?? 20,
        });

        const summary = {
          success: true,
          count: results.length,
          results: results.map((r) => ({
            id: r.id,
            originalName: r.originalName,
            aiSummary: r.aiSummary,
            tags: r.tags,
            cloudinaryUrl: r.cloudinaryUrl,
          })),
        };

        return await mediaResult({
          text: JSON.stringify(summary, null, 2),
          mediaItems: results,
          maxImages: 3,
        });
      } catch (err) {
        log("list_media error:", err.message);
        return errorResult(err.message || "list_media failed.");
      }
    },
  );
};