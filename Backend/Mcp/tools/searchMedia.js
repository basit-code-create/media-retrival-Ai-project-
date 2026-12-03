import { z } from "zod";

import { searchUserDocuments } from "../../services/documentSearchService.js";
import { resolveUserId } from "../config/userContext.js";
import { mediaResult } from "../utils/images.js";
import { log } from "../utils/log.js";
import { errorResult } from "../utils/responses.js";

export const registerSearchMedia = (server) => {
  server.registerTool(
    "search_media",
    {
      title: "Search Media",
      description:
        "Semantic (RAG) search over the signed-in user's uploaded media and documents. " +
        "Use this to find images, PDFs, screenshots, or documents whose visual or " +
        "textual content matches a natural-language query (e.g. 'blue car photo', " +
        "'my cnic', 'resume with Python experience'). " +
        "READ-ONLY. Returns matching media with names, summaries, tags, and " +
        "actual image previews so the user can see them directly.",
      inputSchema: z.object({
        query: z
          .string()
          .min(1)
          .max(200)
          .describe(
            "Natural-language description of what to find (1-200 characters).",
          ),
        limit: z
          .number()
          .int()
          .min(1)
          .max(20)
          .optional()
          .describe("Maximum number of results. Defaults to 5, max 20."),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
      },
    },
    async ({ query, limit }) => {
      try {
        const userId = await resolveUserId();

        const results = await searchUserDocuments({
          query,
          userId,
          limit: limit ?? 5,
        });

        const summary = {
          success: true,
          query,
          count: results.length,
          results: results.map((r) => ({
            id: r.id,
            originalName: r.originalName,
            mimeType: r.mimeType,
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
        log("search_media error:", err.message);
        return errorResult(err.message || "search_media failed.");
      }
    },
  );
};